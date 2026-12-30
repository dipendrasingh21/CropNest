import { prisma } from "../../lib/prisma";
import { normalizePhoneNumber } from "@scs/validation";
import type { PublicUserDto, UserRole } from "@scs/shared-types";

const PUBLIC_USER_SELECT = {
  id: true,
  phone: true,
  email: true,
  username: true,
  loginId: true,
  name: true,
  role: true,
  status: true,
  verificationStatus: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
} as const;

type CreateUserData = {
  name: string;
  email?: string;
  phone?: string;
  username?: string;
  passwordHash: string;
  role: UserRole;
  createdAtIp?: string;
};

export type AuthenticationUser = PublicUserDto & {
  passwordHash: string | null;
};

const AUTHENTICATION_USER_SELECT = {
  ...PUBLIC_USER_SELECT,
  passwordHash: true,
} as const;

export const userRepository = {
  async create(data: CreateUserData): Promise<PublicUserDto> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        username: data.username,
        passwordHash: data.passwordHash,
        role: data.role,
        createdAtIp: data.createdAtIp,
        roleAssignments: {
          create: {
            role: data.role,
            scopeKey: "GLOBAL",
            isPrimary: true,
          },
        },
      },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto>;
  },

  async findById(id: string): Promise<PublicUserDto | null> {
    return prisma.user.findUnique({
      where: { id },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto | null>;
  },

  async findByEmail(email: string): Promise<PublicUserDto | null> {
    return prisma.user.findUnique({
      where: { email },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto | null>;
  },

  async findByPhone(phone: string): Promise<PublicUserDto | null> {
    return prisma.user.findUnique({
      where: { phone },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto | null>;
  },

  async findByEmailForAuthentication(email: string): Promise<AuthenticationUser | null> {
    return prisma.user.findUnique({
      where: { email },
      select: AUTHENTICATION_USER_SELECT,
    }) as Promise<AuthenticationUser | null>;
  },

  async findByPhoneForAuthentication(phone: string): Promise<AuthenticationUser | null> {
    return prisma.user.findUnique({
      where: { phone },
      select: AUTHENTICATION_USER_SELECT,
    }) as Promise<AuthenticationUser | null>;
  },

  async findByUsernameForAuthentication(username: string): Promise<AuthenticationUser | null> {
    return prisma.user.findUnique({
      where: { username },
      select: AUTHENTICATION_USER_SELECT,
    }) as Promise<AuthenticationUser | null>;
  },

  async findByLoginIdForAuthentication(loginId: string): Promise<AuthenticationUser | null> {
    return prisma.user.findUnique({
      where: { loginId },
      select: AUTHENTICATION_USER_SELECT,
    }) as Promise<AuthenticationUser | null>;
  },

  async findByIdentifier(identifier: string): Promise<PublicUserDto | null> {
    const normalizedIdentifier = identifier.trim();
    if (normalizedIdentifier.includes("@")) {
      return this.findByEmail(normalizedIdentifier.toLowerCase());
    }

    const normalizedPhone = normalizePhoneNumber(normalizedIdentifier);
    if (/^\+?\d{10,15}$/.test(normalizedPhone)) {
      return this.findByPhone(normalizedPhone);
    }

    return prisma.user.findUnique({
      where: /^CN-\d{6,}$/i.test(normalizedIdentifier)
        ? { loginId: normalizedIdentifier.toUpperCase() }
        : { username: normalizedIdentifier.toLowerCase() },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto | null>;
  },

  async updateLastLogin(id: string): Promise<PublicUserDto> {
    return prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto>;
  },

  async existsByEmail(email: string): Promise<boolean> {
    return Boolean(await prisma.user.findUnique({ where: { email }, select: { id: true } }));
  },

  async existsByPhone(phone: string): Promise<boolean> {
    return Boolean(await prisma.user.findUnique({ where: { phone }, select: { id: true } }));
  },

  async existsByUsername(username: string): Promise<boolean> {
    return Boolean(await prisma.user.findUnique({ where: { username }, select: { id: true } }));
  },

  async listUsers(params: {
    page?: number;
    pageSize?: number;
    role?: UserRole;
    status?: string;
    verificationStatus?: string;
    search?: string;
    pendingAppeal?: boolean;
  }) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const search = params.search?.trim();

    const where: Record<string, unknown> = {
      ...(params.role ? { role: params.role } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.verificationStatus ? { verificationStatus: params.verificationStatus } : {}),
      ...(params.pendingAppeal ? { status: "SUSPENDED", appealText: { not: null } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { username: { contains: search, mode: "insensitive" } },
              { loginId: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: PUBLIC_USER_SELECT,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);

    return {
      items: items as PublicUserDto[],
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    };
  },

  async getUserByIdForAdmin(id: string): Promise<PublicUserDto | null> {
    return prisma.user.findUnique({
      where: { id },
      select: PUBLIC_USER_SELECT,
    }) as Promise<PublicUserDto | null>;
  },
};
