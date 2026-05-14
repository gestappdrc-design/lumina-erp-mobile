import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api.native';

const TOKEN_KEY = '@lumina_jwt_token';
const USER_KEY = '@lumina_user';

const authService = {
  async login(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password });
    const { token, user } = response.data.data;

    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    return { token, user };
  },

  async tenantLogin(email: string, password: string, tenantId: string) {
    const response = await api.post('/auth/tenant-login', {
      email,
      password,
      tenantId,
    });
    const { token, user } = response.data.data;

    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    return { token, user };
  },

  async logout() {
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  },

  async getToken(): Promise<string | null> {
    return await AsyncStorage.getItem(TOKEN_KEY);
  },

  async getUser() {
    const userStr = await AsyncStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  },

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return !!token;
  },
};

export default authService;
