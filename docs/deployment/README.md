# Deployment Runbook

Target environments: **local**, **staging**, **production**.

## Overview

This document provides step-by-step deployment procedures for the CropNest platform. The deployment process is designed to be reproducible, safe, and auditable.

## Architecture

### Components

| Component      | Technology                       | Suggested Hosting                              |
| -------------- | -------------------------------- | ---------------------------------------------- |
| API (Node.js)  | Express + Prisma                 | AWS ECS / GCP Cloud Run / Azure Container Apps |
| Web Admin      | Static SPA build (Vite)          | S3 + CDN / Vercel / Netlify                    |
| Mobile App     | Expo OTA updates + native builds | Expo EAS (Android Play, iOS App Store)         |
| PostgreSQL     | Prisma migrations                | AWS RDS / Cloud SQL / Supabase / self-hosted   |
| Redis          | Cache, pub/sub                   | AWS ElastiCache / Upstash                      |
| MQTT Broker    | Mosquitto / EMQX                 | Self-hosted / HiveMQ Cloud                     |
| Object Storage | Produce photos, docs             | S3 / GCS / DigitalOcean Spaces                 |
| Payment        | Razorpay / Stripe                | Direct provider integration                    |

### System Boundaries

- **API**: Monolithic Express server with modular architecture
- **Web Admin**: React SPA consuming API via REST
- **Mobile**: React Native app consuming API via REST
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis for session and rate limiting

## Required Environment Variables

### API Environment Variables

See `docs/deployment/ENVIRONMENT.md` for complete environment variable reference.

Required for all environments:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - 32+ character secret for access tokens
- `JWT_REFRESH_SECRET` - 32+ character secret for refresh tokens
- `JWT_ACCESS_EXPIRES_IN` - Access token lifetime (e.g., `15m`)
- `JWT_REFRESH_EXPIRES_IN` - Refresh token lifetime (e.g., `7d`)
- `REDIS_URL` - Redis connection string
- `PORT` - Server port (default: `3000`)
- `NODE_ENV` - Environment mode (`development`, `staging`, `production`)

Production-specific:

- `CORS_ORIGIN` - Comma-separated list of allowed HTTPS origins (required in production)
- `TRUST_PROXY` - Number of reverse proxy hops (optional, set to `1` if behind load balancer)

### Web Admin Environment Variables

- `VITE_API_URL` - API base URL (e.g., `https://api.example.com/api/v1`)

### Mobile App Environment Variables

- `EXPO_PUBLIC_API_BASE_URL` - API base URL (e.g., `https://api.example.com/api/v1`)

## Secret Injection

### Never Commit Secrets

The following patterns are ignored by `.gitignore`:

- `.env`
- `.env.local`
- `.env.*.local`
- Workspace-specific `.env` files

### Secret Management

Production secrets must be:

- Stored in a secure secret manager (AWS Secrets Manager, Google Secret Manager, Azure Key Vault)
- Never committed to version control
- Rotated regularly (at least quarterly)
- Access logged and audited
- Encrypted at rest and in transit
- Injected at runtime via deployment platform

### Secret Generation

Generate strong secrets using secure methods:

```bash
# Generate JWT secrets (32+ characters)
openssl rand -base64 32

# Or use node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Database Migration Release Flow

### Migration System

The project uses Prisma migrations with the following command structure:

- **Development**: `npm run prisma:migrate --workspace=@scs/api` (runs `prisma migrate dev`)
- **Production**: `npm run prisma:migrate:deploy --workspace=@scs/api` (runs `prisma migrate deploy`)

### Migration Files

Migrations are located in `apps/api/prisma/migrations/`:

- `20260823092448_deep/` - Initial schema
- `20260903000000_add_refresh_sessions/` - Refresh session tables
- `20260906000000_add_order_offer_link/` - Order-offer relationship
- `20260906010000_add_unique_payment_order/` - Payment order uniqueness
- `20260906020000_add_unique_transport_order/` - Transport order uniqueness

### Production Migration Command

**IMPORTANT**: Always use `prisma migrate deploy` for production deployments. Never use `prisma db push` in production.

```bash
# Production migration command
npm run prisma:migrate:deploy --workspace=@scs/api
```

This command:

- Applies only pending migrations
- Does not modify the schema directly
- Is idempotent (safe to run multiple times)
- Creates a migration lock to prevent concurrent migrations

### Migration Rollback

**IMPORTANT**: Prisma does not support automatic migration rollbacks. Rollback requires manual intervention:

1. Identify the problematic migration from `prisma/migrations/`
2. Create a new migration that reverts the changes
3. Apply the new migration using `prisma migrate deploy`

### Migration Verification

After applying migrations:

```bash
# Check migration status
cd apps/api
npx prisma migrate status
```

## API Build and Deployment

### Build Commands

```bash
# Install dependencies
npm ci

# Generate Prisma client
npm run prisma:generate --workspace=@scs/api

# Build TypeScript
npm run build --workspace=@scs/api
```

### Build Output

The build process outputs to `apps/api/dist/`:

- `dist/apps/api/src/` - Compiled JavaScript
- `dist/apps/api/prisma/` - Prisma schema (copied)
- Source maps for debugging

### Production Start Command

```bash
# Start the API server
npm run start --workspace=@scs/api
```

This runs: `node dist/server.js`

### Docker Deployment

#### Build Docker Image

```bash
# Build from monorepo root
docker build -f apps/api/Dockerfile -t cropnest-api:latest .
```

#### Run Docker Container

```bash
docker run -d \
  --name cropnest-api \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/db" \
  -e JWT_SECRET="your-secret" \
  -e JWT_REFRESH_SECRET="your-refresh-secret" \
  -e REDIS_URL="redis://host:6379" \
  -e NODE_ENV="production" \
  -e CORS_ORIGIN="https://admin.example.com,https://app.example.com" \
  cropnest-api:latest
```

#### Docker Health Check

The Dockerfile includes a health check that queries `/health` endpoint every 30 seconds.

### Health Check Endpoint

The API provides a health check endpoint at `/health`:

```bash
curl http://localhost:3000/health
```

Response:

```json
{
  "status": "ok",
  "database": "up"
}
```

Or if degraded:

```json
{
  "status": "degraded",
  "database": "down"
}
```

The health check:

- Verifies database connectivity
- Returns HTTP 200 if healthy, 503 if degraded
- Does not expose sensitive information
- Does not require authentication

## Web Admin Build and Deployment

### Build Commands

```bash
# Install dependencies
npm ci

# Typecheck
npm run typecheck --workspace=@scs/web-admin

# Build for production
npm run build --workspace=@scs/web-admin
```

### Build Output

The build process outputs to `apps/web-admin/dist/`:

- `dist/index.html` - Entry HTML file
- `dist/assets/` - JavaScript and CSS bundles
- Static assets are hashed for cache busting

### Deployment Requirements

The web admin is a Single Page Application (SPA) that requires:

1. **Static File Hosting**: Serve the `dist/` directory
2. **SPA Routing**: Configure server to return `index.html` for all routes
3. **Environment Variable**: Set `VITE_API_URL` to production API endpoint

### Nginx Configuration Example

```nginx
server {
    listen 80;
    server_name admin.example.com;

    root /var/www/web-admin/dist;
    index index.html;

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Static assets with caching
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### AWS S3 + CloudFront Deployment

```bash
# Upload to S3
aws s3 sync apps/web-admin/dist s3://your-bucket --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

## Mobile App Release Configuration

### Build Configuration

The mobile app uses Expo for building and deployment.

### Environment Variables

Set `EXPO_PUBLIC_API_BASE_URL` in:

- **Development**: `apps/mobile/.env`
- **Production**: Expo EAS build environment variables

### API URL Validation

The app validates the API URL configuration:

- In development: Warns if using localhost
- In production: Throws error if API URL is not configured or uses localhost

### Production Build

Production builds are handled via Expo EAS:

```bash
# Build for Android
eas build --platform android --profile production

# Build for iOS
eas build --platform ios --profile production
```

### Manual Steps for Store Release

The following steps remain manual:

1. **Code Signing**: Configure signing credentials for iOS and Android
2. **Store Submission**: Submit builds to Google Play Store and Apple App Store
3. **Review Process**: Pass platform review processes
4. **OTA Updates**: Configure and deploy over-the-air updates via EAS

### API Endpoint Changes

If the API endpoint changes:

1. Update `EXPO_PUBLIC_API_BASE_URL` environment variable
2. Create a new app build with the updated configuration
3. Submit the new build to app stores
4. Users must update the app to use the new endpoint

## Staging Deployment Flow

### Prerequisites

- Staging database provisioned
- Staging Redis instance provisioned
- Staging environment variables configured
- CI/CD pipeline passing

### Deployment Steps

1. **Prepare Environment**

   ```bash
   # Ensure all secrets are configured
   # Verify staging database is accessible
   # Verify staging Redis is accessible
   ```

2. **Run Database Migrations**

   ```bash
   npm run prisma:migrate:deploy --workspace=@scs/api
   ```

3. **Build and Deploy API**

   ```bash
   # Build Docker image
   docker build -f apps/api/Dockerfile -t cropnest-api:staging .

   # Push to registry
   docker push cropnest-api:staging

   # Deploy to staging environment
   ```

4. **Build and Deploy Web Admin**

   ```bash
   npm run build --workspace=@scs/web-admin

   # Deploy to staging static hosting
   ```

5. **Smoke Tests**

   ```bash
   # Test health endpoint
   curl https://staging-api.example.com/health

   # Test authentication
   curl -X POST https://staging-api.example.com/api/v1/auth/login

   # Test business endpoint
   curl https://staging-api.example.com/api/v1/storage
   ```

6. **Verify Mobile App**
   - Test with staging API URL
   - Verify authentication flow
   - Verify core features

## Production Deployment Flow

### Prerequisites

- Staging deployment successful
- All smoke tests passing
- Staging environment approved
- Production database provisioned
- Production Redis instance provisioned
- Production secrets configured
- Rollback plan documented

### Deployment Steps

1. **Pre-Deployment Checklist**
   - [ ] Database backups verified
   - [ ] Migration rollback plan documented
   - [ ] API health check configured
   - [ ] Monitoring and alerting configured
   - [ ] Rollback procedure tested

2. **Database Migration**

   ```bash
   # Apply migrations to production database
   npm run prisma:migrate:deploy --workspace=@scs/api

   # Verify migration status
   cd apps/api
   npx prisma migrate status
   ```

3. **API Deployment**

   ```bash
   # Build production Docker image
   docker build -f apps/api/Dockerfile -t cropnest-api:production .

   # Tag with version
   docker tag cropnest-api:production cropnest-api:v1.0.0

   # Push to registry
   docker push cropnest-api:production
   docker push cropnest-api:v1.0.0

   # Deploy to production environment
   ```

4. **Web Admin Deployment**

   ```bash
   npm run build --workspace=@scs/web-admin

   # Deploy to production static hosting
   # Configure CDN
   # Invalidate cache
   ```

5. **Post-Deployment Smoke Tests**

   ```bash
   # Test health endpoint
   curl https://api.example.com/health

   # Test authentication
   curl -X POST https://api.example.com/api/v1/auth/login

   # Test business endpoint
   curl https://api.example.com/api/v1/storage
   ```

6. **Monitor**
   - Check application logs
   - Monitor error rates
   - Monitor response times
   - Verify database connections
   - Verify Redis connections

## Rollback Strategy

### API Rollback

1. **Immediate Rollback**

   ```bash
   # Revert to previous Docker image
   docker run -d cropnest-api:v0.9.0
   ```

2. **Database Rollback**
   - Create a new migration that reverts the problematic changes
   - Apply the new migration using `prisma migrate deploy`
   - Note: Prisma does not support automatic migration rollbacks

### Web Admin Rollback

1. **Static Files**

   ```bash
   # Restore previous static files from backup
   # Invalidate CDN cache
   ```

2. **Environment Variables**
   - Revert `VITE_API_URL` if changed
   - Rebuild and redeploy

### Mobile App Rollback

Mobile app rollbacks are not automatic:

1. **OTA Updates**: Push a previous version via EAS if available
2. **Store Updates**: Submit previous version to app stores (requires review)
3. **Server-Side**: Maintain API compatibility with previous app versions

## Post-Deployment Smoke Test Checklist

### API Smoke Tests

- [ ] Health endpoint returns 200
- [ ] Database connectivity verified
- [ ] Authentication flow works
- [ ] User registration works
- [ ] Storage listing works
- [ ] Booking creation works
- [ ] Marketplace listing works

### Web Admin Smoke Tests

- [ ] Application loads without errors
- [ ] Login page renders
- [ ] Authentication flow works
- [ ] Dashboard loads
- [ ] Navigation works
- [ ] API calls succeed

### Mobile App Smoke Tests

- [ ] Application launches
- [ ] API connectivity verified
- [ ] Authentication flow works
- [ ] Core features accessible
- [ ] Push notifications work

## Logging Expectations

### API Logging

The API uses Winston for logging with the following levels:

- `error`: Errors that require attention
- `warn`: Warning messages
- `info`: Informational messages
- `debug`: Debug messages (development only)

Logs should include:

- Request/response data (sanitized)
- Error stack traces
- Database query performance
- Authentication events
- Rate limiting events

### Log Aggregation

Configure log aggregation in production:

- Send logs to centralized logging service
- Set up log retention policies
- Configure log-based alerting
- Enable log rotation

## Monitoring

### Key Metrics

Monitor the following metrics:

- API response times
- Error rates
- Database connection pool usage
- Redis connection pool usage
- Memory usage
- CPU usage
- Request rates
- Rate limit violations

### Alerting

Configure alerts for:

- API health check failures
- High error rates (> 5%)
- Slow response times (> 1s p95)
- Database connection failures
- Redis connection failures
- High memory usage (> 80%)
- High CPU usage (> 80%)

## Troubleshooting

### Common Issues

#### Database Connection Failures

**Symptoms**: Health check returns degraded, database connection errors

**Solutions**:

1. Verify `DATABASE_URL` is correct
2. Check database is accessible from API server
3. Verify database credentials
4. Check database is not in maintenance mode

#### Redis Connection Failures

**Symptoms**: Session errors, rate limiting errors

**Solutions**:

1. Verify `REDIS_URL` is correct
2. Check Redis is accessible from API server
3. Verify Redis credentials
4. Check Redis is not in maintenance mode

#### CORS Errors

**Symptoms**: Browser CORS errors, API calls blocked

**Solutions**:

1. Verify `CORS_ORIGIN` includes frontend domain
2. Check origin is HTTPS in production
3. Verify no wildcard `*` in CORS_ORIGIN
4. Check proxy configuration

#### Migration Failures

**Symptoms**: Migration deploy fails, schema out of sync

**Solutions**:

1. Check migration lock file
2. Verify database connectivity
3. Check for conflicting migrations
4. Verify migration files are not corrupted

## Security Considerations

### Secrets Management

- Never commit secrets to version control
- Use secret managers for production
- Rotate secrets regularly
- Audit secret access
- Use different secrets per environment

### Network Security

- Use HTTPS in production
- Configure firewall rules
- Use VPN for database access
- Restrict API access by IP
- Enable rate limiting

### Application Security

- Keep dependencies updated
- Enable security headers
- Configure CORS properly
- Validate all inputs
- Sanitize all outputs
- Implement authentication
- Implement authorization

## Environment Promotion Checklist

- [ ] Secrets injected via env-vault (never commit `.env`)
- [ ] Database migrations run via one-off job _before_ API rollout
- [ ] Smoke tests against `/health` and 2 business endpoints
- [ ] Rollback strategy tagged (Docker image + migration revert plan)
- [ ] Mobile OTA compatibility verified against previous 2 app versions
- [ ] Monitoring and alerting configured
- [ ] Log aggregation configured
- [ ] Database backups verified
- [ ] Security headers configured
- [ ] Rate limiting configured
- [ ] CORS configured correctly
- [ ] SSL/TLS certificates valid

See Phase 1 architecture docs for service boundaries.
