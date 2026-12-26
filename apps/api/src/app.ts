import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { AppError } from "./common/errors";
import { checkDatabaseHealth } from "./config/database";
import { env } from "./config/env";
import { errorMiddleware, notFoundMiddleware } from "./middleware/error.middleware";
import { mandatoryReconsentMiddleware } from "./middleware/mandatory-reconsent.middleware";
import { authRouter } from "./modules/auth/auth.routes";
import { farmerRouter } from "./modules/farmers/farmer.routes";
import { storageOwnerRouter, storageRouter } from "./modules/storage/storage.routes";
import {
  farmerMarketplaceRouter,
  marketplaceRouter,
} from "./modules/marketplace/marketplace.routes";
import { buyerMarketplaceRouter } from "./modules/marketplace/marketplace.routes";
import { buyerOrderRouter, farmerOrderRouter } from "./modules/orders/order.routes";
import { buyerPaymentRouter, farmerPaymentRouter } from "./modules/payments/payment.routes";
import { paymentWebhookRouter } from "./modules/payments/payment-webhook.routes";
import {
  buyerTransportRouter,
  farmerTransportRouter,
  transporterRouter,
} from "./modules/transport/transport.routes";
import { buyerLocationRouter, transporterLocationRouter } from "./modules/transport/location.routes";
import { notificationRouter } from "./modules/notifications/notification.routes";
import { deviceTokenRouter } from "./modules/notifications/device-token.routes";
import { disputeRouter } from "./modules/disputes/dispute.routes";
import { reviewRouter } from "./modules/reviews/review.routes";
import { iotRouter } from "./modules/iot/iot.routes";
import { mqttRouter } from "./modules/iot/mqtt.routes";
import { marketPriceRouter } from "./modules/market-prices/market-price.routes";
import { analyticsRouter } from "./modules/analytics/analytics.routes";
import { userRouter } from "./modules/users/user.routes";
import { cartRouter } from "./modules/cart/cart.routes";
import { adminRouter } from "./modules/admin/admin.routes";
import { transportRateCardAdminRouter } from "./modules/transport/rate-card.routes";
import { smartRateAnalysisRouter } from "./modules/smart-rate/smart-rate.routes";
import { adminFpoPayoutRouter, fpoRouter } from "./modules/fpo/fpo.routes";
import { privacyAdminRouter, privacyRouter } from "./modules/privacy/privacy.routes";

export const app = express();

if (env.trustProxy !== undefined) {
  app.set("trust proxy", env.trustProxy);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
      },
    },
    hsts:
      env.nodeEnv === "production"
        ? {
            maxAge: 31536000,
            includeSubDomains: true,
            preload: true,
          }
        : false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(
        new AppError("Origin is not allowed", {
          code: "CORS_ORIGIN_NOT_ALLOWED",
          statusCode: 403,
        }),
      );
    },
    credentials: true,
  }),
);

const generalRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMaxRequests,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const authRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.authRateLimitMaxRequests,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts. Please try again later.",
    },
  },
});

if (env.nodeEnv !== "development") {
  app.use(generalRateLimiter);
}
app.use(
  "/api/v1/webhooks/payments",
  express.raw({ type: "application/json", limit: "1mb" }),
);
app.use(express.json());
app.use(mandatoryReconsentMiddleware);

app.get("/health", async (_request, response) => {
  const databaseHealthy = await checkDatabaseHealth();

  response.status(databaseHealthy ? 200 : 503).json({
    status: databaseHealthy ? "ok" : "degraded",
    database: databaseHealthy ? "up" : "down",
  });
});

if (env.nodeEnv === "development") {
  app.use("/api/v1/auth", authRouter);
} else {
  app.use("/api/v1/auth", authRateLimiter, authRouter);
}
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/privacy", privacyRouter);
app.use("/api/v1/admin/privacy", privacyAdminRouter);
app.use("/api/v1/notifications", deviceTokenRouter);
app.use("/api/v1/disputes", disputeRouter);
app.use("/api/v1/reviews", reviewRouter);
app.use("/api/v1/iot", iotRouter);
app.use("/api/v1/iot/mqtt", mqttRouter);
app.use("/api/v1/market-prices", marketPriceRouter);
app.use("/api/v1/analytics", analyticsRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/cart", cartRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/admin/fpo", adminFpoPayoutRouter);
app.use("/api/v1/fpo", fpoRouter);
app.use("/api/admin/transport-rates", transportRateCardAdminRouter);
app.use("/api/v1/farmer/smart-rate", smartRateAnalysisRouter);
app.use("/api/v1/farmer", farmerRouter);
app.use("/api/v1/storage", storageRouter);
app.use("/api/v1/storage-owner", storageOwnerRouter);
app.use("/api/v1/marketplace", marketplaceRouter);
app.use("/api/v1/farmer", farmerMarketplaceRouter);
app.use("/api/v1/buyer", buyerMarketplaceRouter);
app.use("/api/v1/buyer", buyerOrderRouter);
app.use("/api/v1/farmer", farmerOrderRouter);
app.use("/api/v1/buyer", buyerPaymentRouter);
app.use("/api/v1/farmer", farmerPaymentRouter);
app.use("/api/v1/buyer", buyerTransportRouter);
app.use("/api/v1/farmer", farmerTransportRouter);
app.use("/api/v1/transporter", transporterRouter);
app.use("/api/v1/buyer", buyerLocationRouter);
app.use("/api/v1/transporter", transporterLocationRouter);
app.use("/api/v1/webhooks/payments", paymentWebhookRouter);
app.use(notFoundMiddleware);
app.use(errorMiddleware);
