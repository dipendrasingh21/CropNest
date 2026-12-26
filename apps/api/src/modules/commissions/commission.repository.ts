import { prisma } from "../../lib/prisma";
import type { CommissionDto, CommissionUpdateRequest } from "@scs/shared-types";
import type { Commission } from "@prisma/client";

function toDto(row: Commission): CommissionDto {
  return {
    id: row.id,
    name: row.name,
    type: row.type as CommissionDto["type"],
    percentage: row.percentage ? Number(row.percentage) : null,
    fixedAmount: row.fixedAmount ? Number(row.fixedAmount) : null,
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const commissionRepository = {
  async listAll(): Promise<CommissionDto[]> {
    const rows = await prisma.commission.findMany({ orderBy: { name: "asc" } });
    return rows.map(toDto);
  },

  async findByName(name: string): Promise<CommissionDto | null> {
    const row = await prisma.commission.findFirst({ where: { name } });
    return row ? toDto(row) : null;
  },

  async upsertByName(input: CommissionUpdateRequest): Promise<CommissionDto> {
    const data = {
      type: input.type,
      percentage:
        input.percentage !== undefined && input.percentage !== null
          ? Number(input.percentage)
          : null,
      fixedAmount:
        input.fixedAmount !== undefined && input.fixedAmount !== null
          ? Number(input.fixedAmount)
          : null,
      isActive: Boolean(input.isActive),
    };
    const row = await prisma.commission.upsert({
      where: { name: input.name as string },
      update: data,
      create: { name: input.name as string, ...data },
    });
    return toDto(row);
  },

  async bulkUpsert(inputs: CommissionUpdateRequest[]): Promise<CommissionDto[]> {
    const result: CommissionDto[] = [];
    for (const input of inputs) {
      result.push(await this.upsertByName(input));
    }
    return result;
  },
};
