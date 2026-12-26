import { prisma } from "../../lib/prisma";
import type {
  NotificationCategory as SharedNotificationCategory,
  NotificationChannel,
  NotificationPreferenceDto,
} from "@scs/shared-types";

function toDto(row: {
  id: string;
  userId: string;
  category: string;
  channel: NotificationChannel;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}): NotificationPreferenceDto {
  return {
    userId: row.userId,
    category: row.category as SharedNotificationCategory,
    channel: row.channel as NotificationPreferenceDto["channel"],
    enabled: row.enabled,
    configured: row.channel === "EMAIL",
  };
}

export const notificationPreferenceRepository = {
  async getForUser(userId: string): Promise<NotificationPreferenceDto[]> {
    const rows = await prisma.notificationPreference.findMany({
      where: { userId },
      orderBy: [{ category: "asc" }, { channel: "asc" }],
    });
    return rows.map(toDto);
  },

  async upsert(
    userId: string,
    input: {
      category: string;
      channel: NotificationChannel;
      enabled: boolean;
    },
  ): Promise<NotificationPreferenceDto> {
    const row = await prisma.notificationPreference.upsert({
      where: {
        userId_category_channel: {
          userId,
          category: input.category,
          channel: input.channel,
        },
      },
      update: { enabled: input.enabled },
      create: {
        userId,
        category: input.category,
        channel: input.channel,
        enabled: input.enabled,
      },
    });
    return toDto(row);
  },

  async bulkUpsert(
    userId: string,
    inputs: Array<{
      category: string;
      channel: NotificationChannel;
      enabled: boolean;
    }>,
  ): Promise<NotificationPreferenceDto[]> {
    const result: NotificationPreferenceDto[] = [];
    for (const input of inputs) {
      result.push(await this.upsert(userId, input));
    }
    return result;
  },
};
