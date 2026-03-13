import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Détecte automatiquement l'IP du serveur de développement.
 *
 * En dev, Expo expose l'IP de la machine hôte via
 * `Constants.expoConfig.hostUri` (ex. "192.168.1.42:8081").
 * On l'utilise pour construire l'URL du backend/API.
 *
 * En production, on utilise l'URL fixe du backend déployé.
 */

const IS_DEV = __DEV__;

/** URL du backend en production (à changer lors du déploiement) */
const PRODUCTION_API_URL = 'https://api.media-care.com/api/v1';

/** Port du backend FastAPI en dev */
const DEV_BACKEND_PORT = 8000;

/**
 * Récupère l'IP de la machine hôte depuis Expo.
 * Fonctionne automatiquement même quand on change de réseau
 * car Expo recalcule `hostUri` à chaque démarrage.
 */
function getDevHostIP(): string {
  // Méthode 1 : hostUri d'Expo (la plus fiable)
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0]; // "192.168.1.42:8081" → "192.168.1.42"
    return host;
  }

  // Méthode 2 : debuggerHost (fallback)
  const debuggerHost = (Constants.expoConfig as any)?.debuggerHost;
  if (debuggerHost) {
    const host = debuggerHost.split(':')[0];
    return host;
  }

  // Méthode 3 : manifest (legacy Expo Go)
  const manifest = Constants.manifest as any;
  if (manifest?.debuggerHost) {
    return manifest.debuggerHost.split(':')[0];
  }
  if (manifest?.hostUri) {
    return manifest.hostUri.split(':')[0];
  }

  // Fallback pour Android emulator / iOS simulator
  if (Platform.OS === 'android') {
    return '10.0.2.2'; // Android emulator → localhost de la machine hôte
  }

  return 'localhost';
}

/**
 * Retourne l'URL de base de l'API.
 * S'adapte automatiquement au réseau courant en dev.
 */
export function getApiBaseUrl(): string {
  if (!IS_DEV) {
    return PRODUCTION_API_URL;
  }
  const host = getDevHostIP();
  return `http://${host}:${DEV_BACKEND_PORT}/api/v1`;
}

/**
 * Retourne l'IP courante du host (utile pour debug).
 */
export function getCurrentHostIP(): string {
  return getDevHostIP();
}

/**
 * Construit une URL complète pour un service en dev.
 * Ex: getDevServiceUrl(3000) → "http://192.168.1.42:3000"
 */
export function getDevServiceUrl(port: number): string {
  const host = getDevHostIP();
  return `http://${host}:${port}`;
}
