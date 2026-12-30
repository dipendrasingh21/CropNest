import { prisma } from "../../lib/prisma";
import type { PlatformSettingDto } from "@scs/shared-types";

type SettingValue = unknown;

function toDto(row: {
  id: string;
  key: string;
  value: unknown;
  category: string;
  dataType: string;
  isPublic: boolean;
  updatedAt: Date;
}): PlatformSettingDto {
  return {
    id: row.id,
    key: row.key,
    value: row.value,
    category: row.category,
    dataType: row.dataType as PlatformSettingDto["dataType"],
    isPublic: row.isPublic,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const platformSettingRepository = {
  async getByKey(key: string): Promise<PlatformSettingDto | null> {
    const row = await prisma.platformSetting.findUnique({ where: { key } });
    return row ? toDto(row) : null;
  },

  async getValueOrDefault<T extends SettingValue>(key: string, defaultValue: T): Promise<T> {
    const row = await prisma.platformSetting.findUnique({ where: { key } });
    if (!row) return defaultValue;
    return (row.value as T | null) ?? defaultValue;
  },

  async set(
    key: string,
    value: SettingValue,
    opts: { category?: string; dataType?: PlatformSettingDto["dataType"]; isPublic?: boolean } = {},
  ): Promise<PlatformSettingDto> {
    const category = opts.category ?? "GENERAL";
    const dataType = opts.dataType ?? "json";
    const isPublic = opts.isPublic ?? false;
    const row = await prisma.platformSetting.upsert({
      where: { key },
      update: { value: value as never, category, dataType, isPublic },
      create: { key, value: value as never, category, dataType, isPublic },
    });
    return toDto(row);
  },

  async bulkSet(
    entries: Array<{
      key: string;
      value: SettingValue;
      dataType?: PlatformSettingDto["dataType"];
      isPublic?: boolean;
      category?: string;
    }>,
  ): Promise<PlatformSettingDto[]> {
    const results: PlatformSettingDto[] = [];
    for (const entry of entries) {
      results.push(
        await this.set(entry.key, entry.value, {
          dataType: entry.dataType,
          isPublic: entry.isPublic,
          category: entry.category,
        }),
      );
    }
    return results;
  },

  async listPublic(): Promise<PlatformSettingDto[]> {
    const rows = await prisma.platformSetting.findMany({ where: { isPublic: true } });
    return rows.map(toDto);
  },

  async listAll(): Promise<PlatformSettingDto[]> {
    const rows = await prisma.platformSetting.findMany({ orderBy: { key: "asc" } });
    return rows.map(toDto);
  },

  async deleteByKey(key: string): Promise<boolean> {
    try {
      await prisma.platformSetting.delete({ where: { key } });
      return true;
    } catch {
      return false;
    }
  },

  async resetToDefaults(
    defaultsMap: Record<
      string,
      {
        value: SettingValue;
        dataType?: PlatformSettingDto["dataType"];
        isPublic?: boolean;
        category?: string;
      }
    >,
  ): Promise<{ changed: number; deleted: number }> {
    const wantedKeys = Object.keys(defaultsMap);
    const existing = await prisma.platformSetting.findMany({
      select: { key: true },
    });
    const existingKeys = existing.map((r) => r.key);

    let changed = 0;
    for (const key of wantedKeys) {
      const def = defaultsMap[key];
      if (!def) continue;
      await this.set(key, def.value, {
        dataType: def.dataType,
        isPublic: def.isPublic,
        category: def.category,
      });
      changed += 1;
    }

    const extraKeys = existingKeys.filter((k) => !wantedKeys.includes(k));
    let deleted = 0;
    for (const k of extraKeys) {
      if (await this.deleteByKey(k)) deleted += 1;
    }

    return { changed, deleted };
  },
};
