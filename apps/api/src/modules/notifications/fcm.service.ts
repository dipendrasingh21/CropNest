import admin from "firebase-admin";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import type { UserRole } from "@scs/shared-types";

/**
 * Firebase Cloud Messaging (FCM) Service
 * Handles push notifications for Android and iOS
 */

/**
 * Initialize Firebase Admin
 */
function getFirebaseAdmin(): admin.app.App {
  if (admin.apps.length > 0) {
    return admin.apps[0]!;
  }

  const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  if (!serviceAccountKey) {
    throw new AppError("Firebase service account key not configured", {
      code: "FIREBASE_NOT_CONFIGURED",
      statusCode: 500,
    });
  }

  try {
    const serviceAccount = JSON.parse(serviceAccountKey);

    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
    });
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    throw new AppError("Failed to initialize Firebase", {
      code: "FIREBASE_INIT_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Send push notification to a specific device
 */
export async function sendPushNotification(
  deviceToken: string,
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const firebase = getFirebaseAdmin();

    const message: admin.messaging.Message = {
      token: deviceToken,
      notification: {
        title,
        body,
      },
      data: data || {},
    };

    const response = await firebase.messaging().send(message);

    return {
      success: true,
      messageId: response,
    };
  } catch (error: any) {
    console.error("Push notification failed:", error);

    // Handle invalid token
    if (error.code === "messaging/registration-token-not-registered") {
      // Mark token as invalid in database
      await prisma.deviceToken.updateMany({
        where: { token: deviceToken },
        data: { isActive: false },
      });
    }

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send push notification to multiple devices
 */
export async function sendMulticastPushNotification(
  deviceTokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<{ successCount: number; failureCount: number; results: any[] }> {
  try {
    const firebase = getFirebaseAdmin();

    const message: admin.messaging.MulticastMessage = {
      tokens: deviceTokens,
      notification: {
        title,
        body,
      },
      data: data || {},
    };

    const response = await firebase.messaging().sendMulticast(message);

    // Handle failed tokens
    const failedTokens: string[] = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        if (resp.error?.code === "messaging/registration-token-not-registered") {
          const token = deviceTokens[idx];
          if (token) {
            failedTokens.push(token);
          }
        }
      }
    });

    // Mark failed tokens as inactive
    if (failedTokens.length > 0) {
      await prisma.deviceToken.updateMany({
        where: { token: { in: failedTokens } },
        data: { isActive: false },
      });
    }

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      results: response.responses,
    };
  } catch (error: any) {
    console.error("Multicast push notification failed:", error);
    return {
      successCount: 0,
      failureCount: deviceTokens.length,
      results: [],
    };
  }
}

/**
 * Send push notification to a user (all their devices)
 */
export async function sendPushNotificationToUser(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<{ successCount: number; failureCount: number }> {
  const deviceTokens = await prisma.deviceToken.findMany({
    where: {
      userId,
      isActive: true,
    },
    select: { token: true },
  });

  if (deviceTokens.length === 0) {
    return { successCount: 0, failureCount: 0 };
  }

  const tokens = deviceTokens.map((dt) => dt.token);
  const result = await sendMulticastPushNotification(tokens, title, body, data);

  return {
    successCount: result.successCount,
    failureCount: result.failureCount,
  };
}

/**
 * Send push notification to users with a specific role
 */
export async function sendPushNotificationToRole(
  role: UserRole,
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<{ successCount: number; failureCount: number }> {
  const deviceTokens = await prisma.deviceToken.findMany({
    where: {
      user: { role },
      isActive: true,
    },
    select: { token: true },
  });

  if (deviceTokens.length === 0) {
    return { successCount: 0, failureCount: 0 };
  }

  const tokens = deviceTokens.map((dt) => dt.token);
  const result = await sendMulticastPushNotification(tokens, title, body, data);

  return {
    successCount: result.successCount,
    failureCount: result.failureCount,
  };
}

/**
 * Subscribe to a topic
 */
export async function subscribeToTopic(
  deviceToken: string,
  topic: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const firebase = getFirebaseAdmin();
    await firebase.messaging().subscribeToTopic(deviceToken, topic);

    return { success: true };
  } catch (error: any) {
    console.error("Topic subscription failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Unsubscribe from a topic
 */
export async function unsubscribeFromTopic(
  deviceToken: string,
  topic: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const firebase = getFirebaseAdmin();
    await firebase.messaging().unsubscribeFromTopic(deviceToken, topic);

    return { success: true };
  } catch (error: any) {
    console.error("Topic unsubscription failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send push notification to a topic
 */
export async function sendPushNotificationToTopic(
  topic: string,
  title: string,
  body: string,
  data?: Record<string, string>,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const firebase = getFirebaseAdmin();

    const message: admin.messaging.Message = {
      topic,
      notification: {
        title,
        body,
      },
      data: data || {},
    };

    const response = await firebase.messaging().send(message);

    return {
      success: true,
      messageId: response,
    };
  } catch (error: any) {
    console.error("Topic push notification failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export const fcmService = {
  sendPushNotification,
  sendMulticastPushNotification,
  sendPushNotificationToUser,
  sendPushNotificationToRole,
  subscribeToTopic,
  unsubscribeFromTopic,
  sendPushNotificationToTopic,
};
