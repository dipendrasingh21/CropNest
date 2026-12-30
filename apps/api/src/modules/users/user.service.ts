import type {
  LoginRequest,
  PublicUserDto,
  RegisterRequest,
  UserListResponse,
  UserQueryParams,
} from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { isIdentityBlacklisted } from "../../common/utils/blacklist";
import { hashPassword } from "../../common/utils/password";
import { normalizePhoneNumber } from "@scs/validation";
import { userRepository, type AuthenticationUser } from "./user.repository";

class UserService {
  async createUser(input: RegisterRequest, createdAtIp?: string): Promise<PublicUserDto> {
    const email = input.email?.trim().toLowerCase() || undefined;
    const phone = input.phone ? normalizePhoneNumber(input.phone) || undefined : undefined;
    const username = input.username?.trim().toLowerCase() || undefined;

    if (!email && !phone) {
      throw new AppError("Either email or phone is required", {
        code: "USER_IDENTITY_REQUIRED",
        statusCode: 400,
      });
    }

    if (phone && (await isIdentityBlacklisted("PHONE", phone))) {
      throw new AppError("This identity is not eligible to register", {
        code: "IDENTITY_BLACKLISTED",
        statusCode: 403,
      });
    }

    if (email && (await userRepository.existsByEmail(email))) {
      throw new AppError("An account with this email already exists", {
        code: "USER_EMAIL_CONFLICT",
        statusCode: 409,
      });
    }

    if (phone && (await userRepository.existsByPhone(phone))) {
      throw new AppError("An account with this phone already exists", {
        code: "USER_PHONE_CONFLICT",
        statusCode: 409,
      });
    }

    if (username && (await userRepository.existsByUsername(username))) {
      throw new AppError("An account with this username already exists", {
        code: "USER_USERNAME_CONFLICT",
        statusCode: 409,
      });
    }

    const passwordHash = await hashPassword(input.password);

    return userRepository.create({
      name: input.name.trim(),
      email,
      phone,
      username,
      passwordHash,
      role: "FARMER",
      createdAtIp,
    });
  }

  async getUserPublic(id: string): Promise<PublicUserDto> {
    const user = await userRepository.findById(id);

    if (!user) {
      throw new AppError("User not found", {
        code: "USER_NOT_FOUND",
        statusCode: 404,
      });
    }

    return user;
  }

  async findUserForAuthentication(input: LoginRequest): Promise<AuthenticationUser | null> {
    if (input.identifier !== undefined) {
      const identifier = input.identifier.trim();
      if (identifier.includes("@")) {
        return userRepository.findByEmailForAuthentication(identifier.toLowerCase());
      }

      const normalizedPhone = normalizePhoneNumber(identifier);
      if (/^\+?\d{10,15}$/.test(normalizedPhone)) {
        if (await isIdentityBlacklisted("PHONE", normalizedPhone)) {
          return null;
        }
        return userRepository.findByPhoneForAuthentication(normalizedPhone);
      }

      if (/^CN-\d{6,}$/i.test(identifier)) {
        return userRepository.findByLoginIdForAuthentication(identifier.toUpperCase());
      }

      return userRepository.findByUsernameForAuthentication(identifier.toLowerCase());
    }

    if (input.email) {
      return userRepository.findByEmailForAuthentication(input.email.trim().toLowerCase());
    }

    if (input.phone) {
      const phone = normalizePhoneNumber(input.phone);
      if (await isIdentityBlacklisted("PHONE", phone)) {
        return null;
      }
      return userRepository.findByPhoneForAuthentication(phone);
    }

    return null;
  }

  ensureAccountActive(user: PublicUserDto): void {
    if (user.verificationStatus === "REJECTED") {
      throw new AppError("Account verification was rejected", {
        code: "ACCOUNT_VERIFICATION_REJECTED",
        statusCode: 403,
      });
    }

    switch (user.status) {
      case "ACTIVE":
      case "MONITORED":
      case "FEATURE_RESTRICTED":
        return;
      case "INACTIVE":
        throw new AppError("Account is inactive", {
          code: "ACCOUNT_INACTIVE",
          statusCode: 403,
        });
      case "SUSPENDED":
        throw new AppError("Account is suspended", {
          code: "ACCOUNT_SUSPENDED",
          statusCode: 403,
        });
      case "PENDING":
        throw new AppError("Account is pending activation", {
          code: "ACCOUNT_PENDING",
          statusCode: 403,
        });
      case "PERMANENTLY_BANNED":
        throw new AppError("Account is permanently banned", {
          code: "ACCOUNT_PERMANENTLY_BANNED",
          statusCode: 403,
        });
    }
  }

  async recordLogin(id: string): Promise<PublicUserDto> {
    await this.getUserPublic(id);
    return userRepository.updateLastLogin(id);
  }

  async listUsers(params: UserQueryParams = {}): Promise<UserListResponse> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const normalizedParams = {
      ...params,
      page,
      pageSize,
      search: params.search?.trim() || undefined,
    };

    return userRepository.listUsers(normalizedParams);
  }

  async getUserForAdmin(id: string): Promise<PublicUserDto> {
    const user = await userRepository.getUserByIdForAdmin(id);

    if (!user) {
      throw new AppError("User not found", {
        code: "USER_NOT_FOUND",
        statusCode: 404,
      });
    }

    return user;
  }
}

export const userService = new UserService();
