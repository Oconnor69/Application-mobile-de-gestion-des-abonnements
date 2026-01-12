/**
 * Client API pour Subz
 * Configuration robuste avec support multi-plateforme et gestion de session
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const SESSION_KEY = '@subz_session_id';

// Déterminer l'URL de l'API en fonction de la plateforme
const getApiUrl = (): string => {
  // Variable d'environnement en priorité
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl;

  // Android Emulator utilise 10.0.2.2 pour accéder à localhost
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  
  // Pour iOS et Web, extraire l'IP du serveur Metro Expo
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    return `http://${host}:3000`;
  }
  
  // Fallback sur localhost
  return 'http://localhost:3000';
};

export const API_URL = getApiUrl();
console.log(`[API Client] API_URL détectée: ${API_URL} (Platform: ${Platform.OS})`);

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiResponse<T> {
  data: T;
  message?: string;
}

interface ApiError {
  message: string;
  status?: number;
}

/**
 * Stocker le sessionId
 */
export async function setSessionId(sessionId: string) {
  await AsyncStorage.setItem(SESSION_KEY, sessionId);
}

/**
 * Récupérer le sessionId
 */
export async function getSessionId(): Promise<string | null> {
  return await AsyncStorage.getItem(SESSION_KEY);
}

/**
 * Supprimer le sessionId
 */
export async function clearSessionId() {
  await AsyncStorage.removeItem(SESSION_KEY);
}

/**
 * Client HTTP générique avec gestion des erreurs et sessions
 */
async function request<T>(
  path: string,
  method: HttpMethod = 'GET',
  body?: unknown,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}${path}`;
  
  // Récupérer le sessionId si disponible
  const sessionId = await getSessionId();
  
  const config: RequestInit = {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(sessionId ? { 'Cookie': `subz.sid=${sessionId}` } : {}),
      ...options.headers,
    },
    credentials: 'include',
    ...options,
  };

  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
  }

  try {
    console.log(`[API] ${method} ${path}`, sessionId ? `(Session: ${sessionId.substring(0, 8)}...)` : '');
    const response = await fetch(url, config);
    
    let json: ApiResponse<T> | undefined;
    
    try {
      json = await response.json();
    } catch {
      // Pas de JSON dans la réponse
    }

    if (!response.ok) {
      const error: ApiError = {
        message: json?.message || `Erreur HTTP ${response.status}`,
        status: response.status,
      };
      throw error;
    }

    return json?.data ?? (json as unknown as T);
  } catch (error) {
    if ((error as ApiError).status) {
      throw error;
    }
    
    // Erreur réseau
    console.error(`[API] Network error:`, error);
    throw {
      message: 'Erreur de connexion au serveur',
      status: 0,
    } as ApiError;
  }
}

/**
 * Méthodes HTTP raccourcies
 */
export const apiClient = {
  get: <T>(path: string, options?: RequestInit) => 
    request<T>(path, 'GET', undefined, options),
    
  post: <T>(path: string, body?: unknown, options?: RequestInit) => 
    request<T>(path, 'POST', body, options),
    
  put: <T>(path: string, body?: unknown, options?: RequestInit) => 
    request<T>(path, 'PUT', body, options),
    
  patch: <T>(path: string, body?: unknown, options?: RequestInit) => 
    request<T>(path, 'PATCH', body, options),
    
  delete: <T>(path: string, options?: RequestInit) => 
    request<T>(path, 'DELETE', undefined, options),
};

export default apiClient;
