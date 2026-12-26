// Set test environment variable for mobile API client
process.env.EXPO_PUBLIC_API_BASE_URL = "http://localhost:3000/api/v1";
jest.mock("expo-secure-store", () => {
  const values = new Map();
  return {
    getItemAsync: jest.fn(async (key) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key, value) => values.set(key, value)),
    deleteItemAsync: jest.fn(async (key) => values.delete(key)),
  };
});
jest.mock(
  "@react-native-async-storage/async-storage",
  () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
