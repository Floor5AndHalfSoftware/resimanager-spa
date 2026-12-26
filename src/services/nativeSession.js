import { Capacitor } from '@capacitor/core';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

const REFRESH_KEY = 'resimanager_refresh_token';
const MFA_DEVICE_KEY = 'resimanager_mfa_device_token';

const state = {
    refreshToken: null,
    mfaDeviceToken: null
};

let accessToken = null;
let loaded = false;
let loadPromise = null;

export const isNativePlatform = () => Capacitor.isNativePlatform();

export const loadNativeSession = () => {
    if (!isNativePlatform()) return Promise.resolve();
    if (loaded) return Promise.resolve();
    if (!loadPromise) {
        loadPromise = (async () => {
            try {
                state.refreshToken = await SecureStorage.getItem(REFRESH_KEY);
                state.mfaDeviceToken = await SecureStorage.getItem(MFA_DEVICE_KEY);
            } catch (error) {
                console.warn('No se pudo leer el almacenamiento seguro:', error);
            } finally {
                loaded = true;
            }
        })();
    }
    return loadPromise;
};

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => state.refreshToken;
export const getMfaDeviceToken = () => state.mfaDeviceToken;

export const persistSessionTokens = async (data) => {
    if (!isNativePlatform() || !data) return;
    if (data.token) {
        accessToken = data.token;
    }
    if (data.refreshToken) {
        state.refreshToken = data.refreshToken;
        try {
            await SecureStorage.setItem(REFRESH_KEY, data.refreshToken);
        } catch (error) {
            console.warn('No se pudo guardar el refresh token:', error);
        }
    }
    if (data.mfaDeviceToken) {
        state.mfaDeviceToken = data.mfaDeviceToken;
        try {
            await SecureStorage.setItem(MFA_DEVICE_KEY, data.mfaDeviceToken);
        } catch (error) {
            console.warn('No se pudo guardar el dispositivo MFA:', error);
        }
    }
};

export const clearNativeRefreshToken = async () => {
    accessToken = null;
    state.refreshToken = null;
    if (!isNativePlatform()) return;
    try {
        await SecureStorage.removeItem(REFRESH_KEY);
    } catch (error) {
        console.warn('No se pudo limpiar el refresh token:', error);
    }
};
