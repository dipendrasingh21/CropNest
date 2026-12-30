import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import {
  clearMobileSession,
  persistMobileSession,
  readMobileSession,
} from "../session-storage";

const session = {
  accessToken: "access-token",
  refreshToken: "refresh-token",
  user: {
    id: "farmer-1",
    phone: null,
    email: "farmer@example.com",
    username: null,
    loginId: "CN-000001",
    name: "Test Farmer",
    role: "FARMER" as const,
    status: "ACTIVE" as const,
    verificationStatus: "VERIFIED" as const,
    avatarUrl: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    lastLoginAt: null,
  },
};

beforeEach(async () => {
  await clearMobileSession();
});

describe("mobile session storage", () => {
  it("persists tokens in SecureStore and restores the session", async () => {
    await persistMobileSession(session);

    expect(await SecureStore.getItemAsync("scs.mobile.access-token")).toBe("access-token");
    expect(await SecureStore.getItemAsync("scs.mobile.refresh-token")).toBe("refresh-token");
    expect(await AsyncStorage.getItem("scs.mobile.user")).not.toContain("access-token");
    await expect(readMobileSession()).resolves.toEqual(session);
  });

  it("returns no session when no persisted values exist", async () => {
    await expect(readMobileSession()).resolves.toBeNull();
  });

  it("clears incomplete persisted sessions rather than restoring them", async () => {
    await SecureStore.setItemAsync("scs.mobile.access-token", "access-token");

    await expect(readMobileSession()).resolves.toBeNull();
    expect(await SecureStore.getItemAsync("scs.mobile.access-token")).toBeNull();
  });

  it("uses browser storage for tokens on web and restores the session", async () => {
    const originalPlatform = Platform.OS;
    Object.defineProperty(Platform, "OS", { configurable: true, value: "web" });
    try {
      await persistMobileSession(session);

      expect(await AsyncStorage.getItem("scs.mobile.access-token")).toBe("access-token");
      expect(await AsyncStorage.getItem("scs.mobile.refresh-token")).toBe("refresh-token");
      expect(await readMobileSession()).toEqual(session);

      await clearMobileSession();
      expect(await AsyncStorage.getItem("scs.mobile.access-token")).toBeNull();
    } finally {
      Object.defineProperty(Platform, "OS", { configurable: true, value: originalPlatform });
    }
  });
});
