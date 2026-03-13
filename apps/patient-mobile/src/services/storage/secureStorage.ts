import * as SecureStore from 'expo-secure-store';

const KEYS = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  ONBOARDING_SEEN: 'onboarding_seen',
} as const;

export const secureStorage = {
  async setToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, token);
  },

  async getToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
  },

  async removeToken(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
  },

  async setOnboardingSeen(): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ONBOARDING_SEEN, 'true');
  },

  async hasSeenOnboarding(): Promise<boolean> {
    const value = await SecureStore.getItemAsync(KEYS.ONBOARDING_SEEN);
    return value === 'true';
  },

  async clearAll(): Promise<void> {
    await Promise.all(
      Object.values(KEYS).map((key) => SecureStore.deleteItemAsync(key))
    );
  },
};
