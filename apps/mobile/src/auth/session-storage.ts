import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { PublicUserDto, UserRole, UserStatus, VerificationStatus } from "@scs/shared-types";
import type { AuthSessionState } from "../stores/auth.store";

const ACCESS_TOKEN_KEY = "scs.mobile.access-token";
const REFRESH_TOKEN_KEY = "scs.mobile.refresh-token";
const USER_KEY = "scs.mobile.user";

const userRoles: UserRole[] = [
  "FARMER",
  "BUYER",
  "STORAGE_OWNER",
  "TRANSPORTER",
  "FPO",
  "ADMIN",
  "SUPER_ADMIN",
];
const userStatuses: UserStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "PENDING",
  "PERMANENTLY_BANNED",
];
const verificationStatuses: VerificationStatus[] = ["PENDING", "VERIFIED", "REJECTED"];

interface StoredUser extends Omit<
  PublicUserDto,
  "createdAt" | "updatedAt" | "lastLoginAt" | "suspensionEndDate"
> {
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  suspensionEndDate?: string | null;
}

export async function persistMobileSession(session: AuthSessionState): Promise<void> {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(session.user));
  await Promise.all([
    setToken(ACCESS_TOKEN_KEY, session.accessToken),
    setToken(REFRESH_TOKEN_KEY, session.refreshToken),
  ]);
}

export async function readMobileSession(): Promise<AuthSessionState | null> {
  const [accessToken, refreshToken, serializedUser] = await Promise.all([
    getToken(ACCESS_TOKEN_KEY),
    getToken(REFRESH_TOKEN_KEY),
    AsyncStorage.getItem(USER_KEY),
  ]);

  if (accessToken === null && refreshToken === null && serializedUser === null) {
    return null;
  }

  if (!accessToken || !refreshToken || !serializedUser) {
    await clearMobileSession();
    return null;
  }

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(serializedUser);
  } catch {
    await clearMobileSession();
    return null;
  }

  if (!isStoredUser(parsedUser)) {
    await clearMobileSession();
    return null;
  }

  const {
    createdAt,
    updatedAt,
    lastLoginAt,
    suspensionEndDate,
    ...userFields
  } = parsedUser;

  return {
    accessToken,
    refreshToken,
    user: {
      ...userFields,
      createdAt: new Date(createdAt),
      updatedAt: new Date(updatedAt),
      lastLoginAt: lastLoginAt ? new Date(lastLoginAt) : null,
      ...(suspensionEndDate !== undefined
        ? {
            suspensionEndDate: suspensionEndDate ? new Date(suspensionEndDate) : null,
          }
        : {}),
    },
  };
}

export async function clearMobileSession(): Promise<void> {
  await Promise.all([
    deleteToken(ACCESS_TOKEN_KEY),
    deleteToken(REFRESH_TOKEN_KEY),
    AsyncStorage.removeItem(USER_KEY),
  ]);
}

function getToken(key: string): Promise<string | null> {
  return Platform.OS === "web" ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key);
}

function setToken(key: string, value: string): Promise<void> {
  return Platform.OS === "web"
    ? AsyncStorage.setItem(key, value)
    : SecureStore.setItemAsync(key, value);
}

function deleteToken(key: string): Promise<void> {
  return Platform.OS === "web"
    ? AsyncStorage.removeItem(key)
    : SecureStore.deleteItemAsync(key);
}

function isStoredUser(value: unknown): value is StoredUser {
  if (typeof value !== "object" || value === null) return false;
  const user = value as Record<string, unknown>;

  return (
    typeof user.id === "string" &&
    typeof user.name === "string" &&
    (typeof user.email === "string" || user.email === null) &&
    (typeof user.phone === "string" || user.phone === null) &&
    userRoles.some((role) => role === user.role) &&
    userStatuses.some((status) => status === user.status) &&
    verificationStatuses.some((status) => status === user.verificationStatus) &&
    (typeof user.avatarUrl === "string" || user.avatarUrl === null) &&
    isValidDateString(user.createdAt) &&
    isValidDateString(user.updatedAt) &&
    (user.lastLoginAt === null ||
      user.lastLoginAt === undefined ||
      isValidDateString(user.lastLoginAt)) &&
    (user.suspensionEndDate === null ||
      user.suspensionEndDate === undefined ||
      isValidDateString(user.suspensionEndDate)) &&
    (typeof user.suspensionReason === "string" ||
      user.suspensionReason === null ||
      user.suspensionReason === undefined) &&
    (typeof user.appealText === "string" ||
      user.appealText === null ||
      user.appealText === undefined)
  );
}

function isValidDateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}
