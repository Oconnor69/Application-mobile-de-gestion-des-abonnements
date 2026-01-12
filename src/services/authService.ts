import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { AuthUser } from '../types';

const SESSION_KEY = '@subz_session_id';

// Utiliser la même logique que client.ts pour la détection d'URL
const getApiUrl = (): string => {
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

const API_URL = getApiUrl();
console.log(`[Auth] API_URL détectée: ${API_URL} (Platform: ${Platform.OS})`);

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiResponse<T> {
  data: T;
}

/**
 * Stocker le sessionId
 */
async function setSessionId(sessionId: string) {
  await AsyncStorage.setItem(SESSION_KEY, sessionId);
}

/**
 * Récupérer le sessionId
 */
async function getSessionId(): Promise<string | null> {
  return await AsyncStorage.getItem(SESSION_KEY);
}

/**
 * Supprimer le sessionId
 */
export async function clearSessionId() {
  await AsyncStorage.removeItem(SESSION_KEY);
}

async function request<T>(path: string, method: HttpMethod, body?: unknown): Promise<T> {
  console.log(`[Auth] ${method} ${API_URL}${path}`);
  
  // Récupérer le sessionId si disponible
  const sessionId = await getSessionId();
  
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(sessionId ? { 'Cookie': `subz.sid=${sessionId}` } : {}),
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  let json;
  try {
    json = await response.json();
  } catch (e) {
    console.error('[Auth] Failed to parse JSON response', e);
  }

  if (!response.ok) {
    const message = json?.message || `Erreur HTTP ${response.status}`;
    console.error(`[Auth] Request failed: ${message}`);
    throw new Error(message);
  }

  console.log(`[Auth] Request successful`, json);
  
  // Si la réponse contient un sessionId, le stocker
  if (json?.data?.sessionId) {
    console.log(`[Auth] Storing sessionId: ${json.data.sessionId.substring(0, 8)}...`);
    await setSessionId(json.data.sessionId);
  }
  
  return (json as ApiResponse<T>)?.data ?? (json as T);
}

export const authService = {
  login: (email: string, password: string) =>
    request<{ user: AuthUser; sessionId: string }>('/auth/login', 'POST', { email, password }),
  register: (email: string, password: string) =>
    request<{ user: AuthUser; sessionId: string }>('/auth/register', 'POST', { email, password }),
  me: () => request<{ user: AuthUser }>('/auth/me', 'GET'),
  logout: async () => {
    await clearSessionId();
    return request<void>('/auth/logout', 'POST');
  },
};

export default authService;
