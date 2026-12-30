# Environment Configuration Guide

This document describes the required environment variables and configuration for each deployment environment: development, staging, and production.

Transport distance estimation requires `GEOAPIFY_API_KEY` in the API process environment. It is read directly by the Geoapify service for both geocoding and road-routing requests. Keep it in the deployment secret manager; do not commit a real key. Without it, transport estimates return unavailable and manual booking behavior remains available.

Market-price sync supports `AGMARKNET` and `ENAM` sources. Configure the provider's official HTTPS endpoint in Admin Settings; Agmarknet responses are normalized from the data.gov.in records format, while e-NAM endpoints must return normalized records. Agmarknet requires `AGMARKNET_API_KEY`; configured e-NAM endpoints may use `ENAM_API_KEY`. Optional OneSignal push delivery for user blocks and appeal decisions requires `ONESIGNAL_APP_ID` and `ONESIGNAL_REST_API_KEY`.

## Table of Contents

- [Development](#development)
- [Staging](#staging)
- [Production](#production)
- [Security Requirements](#security-requirements)
- [Environment Variable Reference](#environment-variable-reference)

## Development

### Required Variables

Development requires the following environment variables for the API:

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/smart_cold_storage?schema=public

# JWT Secrets (development values only - never use in production)
JWT_SECRET=dev-jwt-secret-change-before-production
JWT_REFRESH_SECRET=dev-jwt-refresh-secret-change-before-production
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis
REDIS_URL=redis://localhost:6379

# Server
PORT=3000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
AUTH_RATE_LIMIT_MAX_REQUESTS=20
```

### Web Admin Configuration

```bash
# API Base URL (required)
VITE_API_URL=http://localhost:3000/api/v1
```

Create `apps/web-admin/.env.local` with the above content.

### Mobile App Configuration

```bash
# API Base URL (required)
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api/v1
```

Create `apps/mobile/.env` with the above content.

### Local PostgreSQL Setup

1. Install PostgreSQL locally or use Docker:

   ```bash
   docker run --name cropnest-db \
     -e POSTGRES_PASSWORD=postgres \
     -e POSTGRES_DB=smart_cold_storage \
     -p 5432:5432 \
     -d postgres:15
   ```

2. Run database migrations:

   ```bash
   npm run prisma:migrate --workspace=@scs/api
   ```

3. Optionally seed the database:
   ```bash
   npm run prisma:seed --workspace=@scs/api
   ```

### Local Redis Setup

1. Install Redis locally or use Docker:
   ```bash
   docker run --name cropnest-redis \
     -p 6379:6379 \
     -d redis:7-alpine
   ```

## Staging

### Required Variables

Staging requires production-grade configuration with staging-specific values:

```bash
# Database (staging instance)
DATABASE_URL=postgresql://STAGING_USER:STAGING_PASSWORD@staging-db.example.com:5432/smart_cold_storage_staging?schema=public

# JWT Secrets (generate strong, unique secrets for staging)
JWT_SECRET=<generate-32+-character-random-secret>
JWT_REFRESH_SECRET=<generate-32+-character-random-secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis (staging instance)
REDIS_URL=redis://staging-redis.example.com:6379

# Server
PORT=3000
NODE_ENV=staging

# CORS (staging frontend URLs)
CORS_ORIGIN=https://staging-admin.example.com,https://staging-app.example.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
AUTH_RATE_LIMIT_MAX_REQUESTS=20

# Proxy Configuration (if behind load balancer)
TRUST_PROXY=1
```

### Web Admin Configuration

```bash
# API Base URL (required - staging API endpoint)
VITE_API_URL=https://staging-api.example.com/api/v1
```

### Mobile App Configuration

```bash
# API Base URL (required - staging API endpoint)
EXPO_PUBLIC_API_BASE_URL=https://staging-api.example.com/api/v1
```

### Secret Injection

Staging secrets should be injected via:

- Environment variables in deployment platform (ECS, Cloud Run, etc.)
- Secret management system (AWS Secrets Manager, Google Secret Manager, etc.)
- CI/CD pipeline secrets

## Production

### Required Variables

Production requires secure, production-grade configuration:

```bash
# Database (production instance with SSL)
DATABASE_URL=postgresql://PROD_USER:PROD_PASSWORD@prod-db.example.com:5432/smart_cold_storage?schema=public&sslmode=require

# JWT Secrets (generate strong, unique secrets for production)
JWT_SECRET=<generate-32+-character-random-secret>
JWT_REFRESH_SECRET=<generate-32+-character-random-secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Redis (production instance with authentication)
REDIS_URL=redis://:PROD_REDIS_PASSWORD@prod-redis.example.com:6379

# Server
PORT=3000
NODE_ENV=production

# CORS (production frontend URLs - HTTPS only)
CORS_ORIGIN=https://admin.example.com,https://app.example.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=1000
AUTH_RATE_LIMIT_MAX_REQUESTS=20

# Proxy Configuration (if behind load balancer)
TRUST_PROXY=1
```

### Web Admin Configuration

```bash
# API Base URL (required - production API endpoint)
VITE_API_URL=https://api.example.com/api/v1
```

**IMPORTANT:** Never use `http://localhost:3000` or any localhost URL in production builds.

### Mobile App Configuration

```bash
# API Base URL (required - production API endpoint)
EXPO_PUBLIC_API_BASE_URL=https://api.example.com/api/v1
```

**IMPORTANT:** Never use `http://localhost:3000` or any localhost URL in production builds.

### Allowed Origins

Production CORS must specify exact HTTPS origins:

```bash
# Single origin
CORS_ORIGIN=https://admin.example.com

# Multiple origins (comma-separated)
CORS_ORIGIN=https://admin.example.com,https://app.example.com
```

**Never use `*` (wildcard) in production CORS configuration.**

### Database Configuration

Production database requirements:

- Use PostgreSQL 14+ with SSL/TLS
- Configure connection pooling (PgBouncer or built-in)
- Enable automated backups
- Configure read replicas for high availability
- Use strong database passwords
- Restrict database access by IP whitelist

### API URL Configuration

Production API URL requirements:

- Use HTTPS with valid SSL certificate
- Use a dedicated domain or subdomain
- Configure CDN if applicable
- Ensure API URL is accessible from frontend origins
- Never use localhost or IP addresses in production

### Mobile API Configuration

Production mobile app requirements:

- Use HTTPS API endpoint
- Configure via Expo EAS build environment variables
- Test API connectivity in production builds
- Handle API endpoint changes via app updates
- Consider API versioning for future compatibility

### Secret Management

Production secrets must be:

- Stored in a secure secret manager (AWS Secrets Manager, Google Secret Manager, Azure Key Vault)
- Never committed to version control
- Rotated regularly (at least quarterly)
- Access logged and audited
- Encrypted at rest and in transit
- Injected at runtime via deployment platform

## Security Requirements

### Secret Generation

Generate strong secrets using secure methods:

```bash
# Generate JWT secrets (32+ characters)
openssl rand -base64 32

# Or use node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Configuration Validation

The API enforces the following security rules:

- `JWT_SECRET` must be at least 32 characters
- `JWT_REFRESH_SECRET` must be at least 32 characters
- `CORS_ORIGIN` cannot contain `*` wildcard
- `CORS_ORIGIN` is required in production
- `DATABASE_URL` must be a valid PostgreSQL connection string

### Never Commit Secrets

The following patterns are ignored by `.gitignore`:

- `.env`
- `.env.local`
- `.env.*.local`
- Workspace-specific `.env` files

### Rotation Requirements

If secrets are accidentally committed to version control:

1. Immediately rotate all exposed secrets
2. Revoke any potentially compromised credentials
3. Update documentation to reflect rotation
4. Investigate access logs for suspicious activity
5. Implement additional security controls

## Environment Variable Reference

### API Variables

| Variable                       | Required         | Description                     | Example                                   |
| ------------------------------ | ---------------- | ------------------------------- | ----------------------------------------- |
| `DATABASE_URL`                 | Yes              | PostgreSQL connection string    | `postgresql://user:pass@host:5432/db`     |
| `JWT_SECRET`                   | Yes              | JWT access token secret         | 32+ character random string               |
| `JWT_REFRESH_SECRET`           | Yes              | JWT refresh token secret        | 32+ character random string               |
| `JWT_ACCESS_EXPIRES_IN`        | Yes              | Access token lifetime           | `15m`                                     |
| `JWT_REFRESH_EXPIRES_IN`       | Yes              | Refresh token lifetime          | `7d`                                      |
| `REDIS_URL`                    | Yes              | Redis connection string         | `redis://host:6379`                       |
| `PORT`                         | Yes              | Server port                     | `3000`                                    |
| `NODE_ENV`                     | Yes              | Environment mode                | `development`, `staging`, `production`    |
| `CORS_ORIGIN`                  | Yes (production) | Allowed CORS origins            | `https://admin.example.com`               |
| `RATE_LIMIT_WINDOW_MS`         | No               | Rate limit window               | `900000` (15 minutes)                     |
| `RATE_LIMIT_MAX_REQUESTS`      | No               | General rate limit              | `1000`                                    |
| `AUTH_RATE_LIMIT_MAX_REQUESTS` | No               | Auth rate limit                 | `20`                                      |
| `TRUST_PROXY`                  | No               | Trust proxy hops                | `1`                                       |
| `AGMARKNET_API_KEY`            | No               | data.gov.in Agmarknet API key   | Secret value; required for Agmarknet sync |
| `ENAM_API_KEY`                 | No               | Configured e-NAM API credential | Store in deployment secrets               |
| `ONESIGNAL_APP_ID`             | No               | OneSignal application ID        | OneSignal app identifier                  |
| `ONESIGNAL_REST_API_KEY`       | No               | OneSignal REST API key          | Store in deployment secrets               |

### Web Admin Variables

| Variable       | Required | Description  | Example                          |
| -------------- | -------- | ------------ | -------------------------------- |
| `VITE_API_URL` | Yes      | API base URL | `https://api.example.com/api/v1` |

### Mobile App Variables

| Variable                   | Required | Description  | Example                          |
| -------------------------- | -------- | ------------ | -------------------------------- |
| `EXPO_PUBLIC_API_BASE_URL` | Yes      | API base URL | `https://api.example.com/api/v1` |

## Configuration Files

### Example Files

- `apps/api/.env.example` - API environment template
- `apps/web-admin/.env.example` - Web admin environment template
- `apps/mobile/.env.example` - Mobile app environment template
- `.env.example` - Root environment template

### Local Development Files

- `apps/api/.env` - API local development (gitignored)
- `apps/web-admin/.env.local` - Web admin local development (gitignored)
- `apps/mobile/.env` - Mobile app local development (gitignored)

## Troubleshooting

### API Configuration Errors

**Error:** `Environment validation failed: CORS_ORIGIN must be provided in production`

**Solution:** Set `CORS_ORIGIN` environment variable with production frontend URLs.

**Error:** `Environment validation failed: CORS_ORIGIN must not contain '*'`

**Solution:** Remove wildcard `*` from `CORS_ORIGIN` and use specific origins.

**Error:** `Environment validation failed: JWT_SECRET must be at least 32 characters long`

**Solution:** Generate a longer JWT secret using the methods above.

### Web Admin Configuration Errors

**Error:** `VITE_API_URL is not configured`

**Solution:** Create `apps/web-admin/.env.local` with `VITE_API_URL` set to your API endpoint.

### Mobile App Configuration Errors

**Error:** `EXPO_PUBLIC_API_BASE_URL is not configured`

**Solution:** Create `apps/mobile/.env` with `EXPO_PUBLIC_API_BASE_URL` set to your API endpoint.

### Database Connection Errors

**Error:** Connection refused or timeout

**Solution:** Verify `DATABASE_URL` is correct and database is accessible from your network.

## Best Practices

1. **Never commit secrets** - Use `.env.example` files with placeholders
2. **Use different secrets per environment** - Development, staging, and production secrets must differ
3. **Rotate secrets regularly** - Implement a secret rotation schedule
4. **Monitor configuration changes** - Log and audit environment variable changes
5. **Use secret managers** - Store production secrets in dedicated secret management systems
6. **Document configuration** - Keep this document updated with any changes
7. **Test configuration** - Validate configuration in staging before production deployment
8. **Use environment-specific values** - Never use production values in development
