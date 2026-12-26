import Constants from "expo-constants";

export interface AppConfig {
  apiBaseUrl: string;
}

const expoExtra = Constants.expoConfig?.extra ?? {};
const envApiUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

export const appConfig: AppConfig = {
  apiBaseUrl: String(envApiUrl || expoExtra.apiBaseUrl),
};

export const API_BASE_URL = appConfig.apiBaseUrl;

// Validate API URL is configured
if (!API_BASE_URL || API_BASE_URL.includes("localhost")) {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "API_BASE_URL must be configured for production. Set EXPO_PUBLIC_API_BASE_URL environment variable.",
    );
  }
  console.warn(
    "API_BASE_URL is not configured or uses localhost. This is only acceptable for development.",
  );
}
