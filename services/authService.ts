import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const TOKEN_KEY = '@lumina_jwt_token';
const USER_KEY = '@lumina_user';

const authService = {
  async login(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password });
    const { token, user, require_password_change } = response.data.data;
    
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
      console.log('Token JWT stocké');
    }
    
    // Propager le flag require_password_change du backend
    const enrichedUser = {
      ...user,
      requirePasswordChange: !!(require_password_change || user.require_password_change || user.requirePasswordChange),
    };
    
    return { token, user: enrichedUser };
  },

  async tenantLogin(email: string, password: string, tenantId: string) {
    // Utilise le même endpoint que login (tenant-login n'existe pas encore)
    const response = await api.post('/auth/login', { 
      email, 
      password, 
      tenantId 
    });
    const { token, user } = response.data.data;
    
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
      console.log('Token JWT stocké (tenant login)');
    }
    
    return { token, user };
  },

  async logout() {
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
    console.log('Déconnexion réussie');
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

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },
};

export default authService;
