# Multi-stage build for production API
# Build context should be the monorepo root: docker build -f apps/api/Dockerfile .
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy monorepo package files
COPY package*.json ./
COPY package-lock.json ./

# Copy API package files
COPY apps/api/package*.json ./apps/api/

# Copy shared packages
COPY packages/shared-types/package*.json ./packages/shared-types/
COPY packages/validation/package*.json ./packages/validation/
COPY packages/config/package*.json ./packages/config/
COPY packages/ui/package*.json ./packages/ui/

# Install all dependencies (including dev dependencies for build)
RUN npm ci

# Copy source code
COPY apps/api ./apps/api
COPY packages ./packages

# Change to API directory for build
WORKDIR /app/apps/api

# Generate Prisma client
RUN npx prisma generate

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Set working directory
WORKDIR /app

# Copy monorepo package files
COPY package*.json ./
COPY package-lock.json ./

# Copy API package files
COPY apps/api/package*.json ./apps/api/

# Copy shared packages
COPY packages/shared-types/package*.json ./packages/shared-types/
COPY packages/validation/package*.json ./packages/validation/
COPY packages/config/package*.json ./packages/config/
COPY packages/ui/package*.json ./packages/ui/

# Install only production dependencies
RUN npm ci --only=production

# Copy built application and Prisma client from builder
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/apps/api/prisma ./prisma

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the application
CMD ["node", "dist/apps/api/src/server.js"]
