jest.mock("../src/modules/users/user.repository", () => ({
  userRepository: {
    findByEmailForAuthentication: jest.fn(),
    findByPhoneForAuthentication: jest.fn(),
    findByUsernameForAuthentication: jest.fn(),
    findByLoginIdForAuthentication: jest.fn(),
    existsByEmail: jest.fn(),
    existsByPhone: jest.fn(),
    existsByUsername: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock("../src/common/utils/blacklist", () => ({
  isIdentityBlacklisted: jest.fn().mockResolvedValue(false),
}));

jest.mock("../src/common/utils/password", () => ({
  hashPassword: jest.fn(),
}));

import { isIdentityBlacklisted } from "../src/common/utils/blacklist";
import { hashPassword } from "../src/common/utils/password";
import { registerSchema } from "@scs/validation";
import type { PublicUserDto } from "@scs/shared-types";
import { userRepository } from "../src/modules/users/user.repository";
import { userService } from "../src/modules/users/user.service";

const mockRepository = userRepository as jest.Mocked<typeof userRepository>;
const mockIsIdentityBlacklisted = isIdentityBlacklisted as jest.MockedFunction<
  typeof isIdentityBlacklisted
>;
const mockHashPassword = hashPassword as jest.MockedFunction<typeof hashPassword>;

describe("user authentication identifier lookup", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsIdentityBlacklisted.mockResolvedValue(false);
    mockRepository.existsByEmail.mockResolvedValue(false);
    mockRepository.existsByPhone.mockResolvedValue(false);
    mockRepository.existsByUsername.mockResolvedValue(false);
    mockHashPassword.mockResolvedValue("hashed-password");
  });

  it("resolves email, phone, username, and loginId identifiers", async () => {
    await userService.findUserForAuthentication({
      identifier: " Farmer@Example.test ",
      password: "pass",
    });
    expect(mockRepository.findByEmailForAuthentication).toHaveBeenCalledWith("farmer@example.test");

    await userService.findUserForAuthentication({
      identifier: "+91 (98765) 43210",
      password: "pass",
    });
    expect(mockRepository.findByPhoneForAuthentication).toHaveBeenCalledWith("+919876543210");

    await userService.findUserForAuthentication({
      identifier: "Farmer_User",
      password: "pass",
    });
    expect(mockRepository.findByUsernameForAuthentication).toHaveBeenCalledWith("farmer_user");

    await userService.findUserForAuthentication({
      identifier: "cn-000042",
      password: "pass",
    });
    expect(mockRepository.findByLoginIdForAuthentication).toHaveBeenCalledWith("CN-000042");
  });

  it("keeps legacy email and phone request bodies working", async () => {
    await userService.findUserForAuthentication({
      email: "Farmer@Example.test",
      password: "pass",
    });
    await userService.findUserForAuthentication({
      phone: "+91 (98765) 43210",
      password: "pass",
    });

    expect(mockRepository.findByEmailForAuthentication).toHaveBeenCalledWith("farmer@example.test");
    expect(mockRepository.findByPhoneForAuthentication).toHaveBeenCalledWith("+919876543210");
  });

  it("normalizes phone numbers for registration and login with the same policy", async () => {
    const parsed = registerSchema.parse({
      name: "Farmer",
      phone: "+91 (98765) 43210",
      username: "Farmer_One",
      password: "Password123!",
      confirmPassword: "Password123!",
    });
    expect(parsed.phone).toBe("+919876543210");
    expect(
      registerSchema.safeParse({
        name: "Farmer",
        phone: "+91/9876543210",
        password: "Password123!",
        confirmPassword: "Password123!",
      }).success,
    ).toBe(false);

    await userService.findUserForAuthentication({
      identifier: "+91 (98765) 43210",
      password: "pass",
    });
    expect(mockRepository.findByPhoneForAuthentication).toHaveBeenCalledWith("+919876543210");

    await userService.createUser({
      name: "Farmer",
      phone: "+91 (98765) 43210",
      username: " Farmer_One ",
      password: "Password123!",
      confirmPassword: "Password123!",
    });
    expect(mockRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: "+919876543210",
        username: "farmer_one",
      }),
    );
  });

  it("only treats six-or-more digit CN identifiers as login IDs", async () => {
    await userService.findUserForAuthentication({ identifier: "CN-42", password: "pass" });

    expect(mockRepository.findByLoginIdForAuthentication).not.toHaveBeenCalled();
    expect(mockRepository.findByUsernameForAuthentication).toHaveBeenCalledWith("cn-42");
  });

  it("enforces account status while preserving the existing unverified-user rule", () => {
    const user = {
      id: "farmer-1",
      phone: null,
      email: "farmer@example.test",
      username: "farmer_one",
      loginId: "CN-000001",
      name: "Farmer",
      role: "FARMER",
      status: "ACTIVE",
      verificationStatus: "PENDING",
      avatarUrl: null,
      createdAt: new Date("2024-01-01T00:00:00.000Z"),
      updatedAt: new Date("2024-01-01T00:00:00.000Z"),
      lastLoginAt: null,
    } as PublicUserDto;

    expect(() => userService.ensureAccountActive(user)).not.toThrow();
    expect(() =>
      userService.ensureAccountActive({ ...user, verificationStatus: "REJECTED" }),
    ).toThrow(expect.objectContaining({ code: "ACCOUNT_VERIFICATION_REJECTED" }));
    expect(() => userService.ensureAccountActive({ ...user, status: "INACTIVE" })).toThrow(
      expect.objectContaining({ code: "ACCOUNT_INACTIVE" }),
    );
  });
});
