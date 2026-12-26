import mqtt from "mqtt";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { iotRepository } from "./iot.repository";

/**
 * MQTT Broker Service
 * Handles IoT device communication via MQTT protocol
 */

/**
 * MQTT Client instance
 */
let mqttClient: mqtt.MqttClient | null = null;

/**
 * Initialize MQTT client
 */
function getMQTTClient(): mqtt.MqttClient {
  if (mqttClient && !mqttClient.disconnected) {
    return mqttClient;
  }

  const mqttBrokerUrl = process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";
  const mqttUsername = process.env.MQTT_USERNAME;
  const mqttPassword = process.env.MQTT_PASSWORD;

  const options: mqtt.IClientOptions = {
    clientId: `cropnest-server-${Date.now()}`,
    clean: true,
    connectTimeout: 4000,
    reconnectPeriod: 1000,
  };

  if (mqttUsername && mqttPassword) {
    options.username = mqttUsername;
    options.password = mqttPassword;
  }

  mqttClient = mqtt.connect(mqttBrokerUrl, options);

  mqttClient.on("connect", () => {
    console.log("MQTT client connected to broker");
  });

  mqttClient.on("error", (error) => {
    console.error("MQTT client error:", error);
  });

  mqttClient.on("reconnect", () => {
    console.log("MQTT client reconnecting...");
  });

  mqttClient.on("disconnect", () => {
    console.log("MQTT client disconnected");
  });

  return mqttClient;
}

/**
 * Subscribe to device topic
 */
export async function subscribeToDeviceTopic(deviceId: string): Promise<void> {
  try {
    const client = getMQTTClient();
    const topic = `devices/${deviceId}/telemetry`;

    await new Promise<void>((resolve, reject) => {
      client.subscribe(topic, (error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`Subscribed to topic: ${topic}`);
          resolve();
        }
      });
    });
  } catch (error) {
    console.error("Failed to subscribe to device topic:", error);
    throw new AppError("Failed to subscribe to device topic", {
      code: "MQTT_SUBSCRIBE_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Unsubscribe from device topic
 */
export async function unsubscribeFromDeviceTopic(deviceId: string): Promise<void> {
  try {
    const client = getMQTTClient();
    const topic = `devices/${deviceId}/telemetry`;

    await new Promise<void>((resolve, reject) => {
      client.unsubscribe(topic, (error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`Unsubscribed from topic: ${topic}`);
          resolve();
        }
      });
    });
  } catch (error) {
    console.error("Failed to unsubscribe from device topic:", error);
    throw new AppError("Failed to unsubscribe from device topic", {
      code: "MQTT_UNSUBSCRIBE_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Publish command to device
 */
export async function publishCommandToDevice(
  deviceId: string,
  command: string,
  payload: Record<string, any>,
): Promise<void> {
  try {
    const client = getMQTTClient();
    const topic = `devices/${deviceId}/commands`;

    const message = JSON.stringify({
      command,
      payload,
      timestamp: new Date().toISOString(),
    });

    await new Promise<void>((resolve, reject) => {
      client.publish(topic, message, { qos: 1 }, (error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`Published command to topic: ${topic}`);
          resolve();
        }
      });
    });
  } catch (error) {
    console.error("Failed to publish command to device:", error);
    throw new AppError("Failed to publish command to device", {
      code: "MQTT_PUBLISH_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Subscribe to device alerts
 */
export async function subscribeToDeviceAlerts(deviceId: string): Promise<void> {
  try {
    const client = getMQTTClient();
    const topic = `devices/${deviceId}/alerts`;

    await new Promise<void>((resolve, reject) => {
      client.subscribe(topic, (error) => {
        if (error) {
          reject(error);
        } else {
          console.log(`Subscribed to alerts topic: ${topic}`);
          resolve();
        }
      });
    });

    // Handle incoming alerts
    client.on("message", async (topic, message) => {
      if (topic === `devices/${deviceId}/alerts`) {
        try {
          const alertData = JSON.parse(message.toString());
          await processDeviceAlert(deviceId, alertData);
        } catch (error) {
          console.error("Failed to process device alert:", error);
        }
      }
    });
  } catch (error) {
    console.error("Failed to subscribe to device alerts:", error);
    throw new AppError("Failed to subscribe to device alerts", {
      code: "MQTT_SUBSCRIBE_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Process device alert
 */
async function processDeviceAlert(
  deviceId: string,
  alertData: any,
): Promise<void> {
  try {
    const device = await iotRepository.findDeviceById(deviceId);
    if (!device) {
      throw new AppError("Device not found for incoming alert", {
        code: "DEVICE_NOT_FOUND",
        statusCode: 404,
      });
    }
    const severity = ["INFO", "WARNING", "CRITICAL"].includes(alertData.severity)
      ? alertData.severity
      : "WARNING";
    const message = typeof alertData.message === "string" ? alertData.message.slice(0, 2000) : "Device alert";
    await prisma.storageAlert.create({
      data: {
        deviceId,
        severity,
        status: "OPEN",
        title: `IoT Alert: ${device.name}`,
        message,
      },
    });

    if (device?.facilityId) {
      const facility = await prisma.storageFacility.findUnique({
        where: { id: device.facilityId },
        include: { owner: true },
      });

      if (facility?.ownerId) {
        await prisma.notification.create({
          data: {
            userId: facility.ownerId,
            type: "IOT",
            title: `IoT Alert: ${device.name}`,
            message,
            data: {
              deviceId,
              facilityId: device.facilityId,
              severity: alertData.severity,
            },
          },
        });
      }
    }
  } catch (error) {
    console.error("Failed to process device alert:", error);
  }
}

/**
 * Get device status via MQTT
 */
export async function getDeviceStatus(deviceId: string): Promise<{
  connected: boolean;
  lastSeen: Date | null;
}> {
  try {
    const device = await iotRepository.findDeviceById(deviceId);

    if (!device) {
      throw new AppError("Device not found", { code: "DEVICE_NOT_FOUND", statusCode: 404 });
    }

    // Check if device is considered online (last seen within 5 minutes)
    const isOnline = device.lastSeenAt
      ? new Date().getTime() - device.lastSeenAt.getTime() < 5 * 60 * 1000
      : false;

    return {
      connected: isOnline,
      lastSeen: device.lastSeenAt,
    };
  } catch (error) {
    console.error("Failed to get device status:", error);
    throw new AppError("Failed to get device status", {
      code: "DEVICE_STATUS_FAILED",
      statusCode: 500,
    });
  }
}

/**
 * Send device configuration
 */
export async function sendDeviceConfiguration(
  deviceId: string,
  config: Record<string, any>,
): Promise<void> {
  try {
    await publishCommandToDevice(deviceId, "CONFIG", config);
  } catch (error) {
    console.error("Failed to send device configuration:", error);
    throw error;
  }
}

/**
 * Request device firmware update
 */
export async function requestFirmwareUpdate(
  deviceId: string,
  firmwareVersion: string,
): Promise<void> {
  try {
    await publishCommandToDevice(deviceId, "FIRMWARE_UPDATE", {
      version: firmwareVersion,
    });
  } catch (error) {
    console.error("Failed to request firmware update:", error);
    throw error;
  }
}

/**
 * Disconnect MQTT client
 */
export function disconnectMQTTClient(): void {
  if (mqttClient && !mqttClient.disconnected) {
    mqttClient.end();
    mqttClient = null;
    console.log("MQTT client disconnected");
  }
}

export const mqttBrokerService = {
  subscribeToDeviceTopic,
  unsubscribeFromDeviceTopic,
  publishCommandToDevice,
  subscribeToDeviceAlerts,
  getDeviceStatus,
  sendDeviceConfiguration,
  requestFirmwareUpdate,
  disconnectMQTTClient,
};
