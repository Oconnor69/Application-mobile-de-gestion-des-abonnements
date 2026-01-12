import React, { createContext, useCallback, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContextType, AuthUser } from '../types';
import { authService } from '../services/authService';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = '@subz_current_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const cached = await AsyncStorage.getItem(CURRENT_USER_KEY);
        if (cached) {
          setUser(JSON.parse(cached));
        }

        const response = await authService.me();
        const remoteUser = response?.user ?? (response as unknown as AuthUser | undefined);
        if (remoteUser) {
          setUser(remoteUser);
          await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(remoteUser));
        } else {
          setUser(null);
          await AsyncStorage.removeItem(CURRENT_USER_KEY);
        }
      } catch (error) {
        console.warn('Impossible de charger la session utilisateur', error);
        setUser(null);
        await AsyncStorage.removeItem(CURRENT_USER_KEY);
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !password) {
        throw new Error('Email et mot de passe requis');
      }

      console.log('[Auth] Tentative de connexion pour:', normalizedEmail);
      setIsLoading(true);
      try {
        const response = await authService.login(normalizedEmail, password);
        console.log('[Auth] Réponse reçue:', response);
        const remoteUser = response?.user ?? (response as unknown as AuthUser);
        console.log('[Auth] Utilisateur:', remoteUser);
        
        if (!remoteUser || !remoteUser.id) {
          throw new Error('Réponse invalide du serveur');
        }
        
        await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(remoteUser));
        setUser(remoteUser);
        console.log('[Auth] Connexion réussie!');
      } catch (error) {
        console.error('[Auth] Erreur de connexion:', error);
        setUser(null);
        await AsyncStorage.removeItem(CURRENT_USER_KEY);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || password.length < 6) {
        throw new Error('Email invalide ou mot de passe trop court');
      }

      console.log('[Auth] Tentative d\'inscription pour:', normalizedEmail);
      setIsLoading(true);
      try {
        const response = await authService.register(normalizedEmail, password);
        console.log('[Auth] Réponse reçue:', response);
        const remoteUser = response?.user ?? (response as unknown as AuthUser);
        console.log('[Auth] Utilisateur:', remoteUser);
        
        if (!remoteUser || !remoteUser.id) {
          throw new Error('Réponse invalide du serveur');
        }
        
        await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(remoteUser));
        setUser(remoteUser);
        console.log('[Auth] Inscription réussie!');
      } catch (error) {
        console.error('[Auth] Erreur d\'inscription:', error);
        setUser(null);
        await AsyncStorage.removeItem(CURRENT_USER_KEY);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.warn('Erreur lors de la déconnexion', error);
    } finally {
      await AsyncStorage.removeItem(CURRENT_USER_KEY);
      setUser(null);
    }
  }, []);

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => AuthContext;

export default AuthContext;
