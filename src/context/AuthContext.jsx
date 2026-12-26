import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import * as api from '../services/api';
import { flattenContextos } from '../utils/contextos';

const AuthContext = createContext(null);
const REFRESH_MARGIN_MS = 120_000;

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [contextosDisponibles, setContextosDisponibles] = useState([]);
    const [activeContext, setActiveContext] = useState(null);
    const [activePerfilId, setActivePerfilId] = useState(null);
    const [loading, setLoading] = useState(true);
    const refreshTimer = useRef(null);

    const clearRefreshTimer = useCallback(() => {
        if (refreshTimer.current) {
            clearTimeout(refreshTimer.current);
            refreshTimer.current = null;
        }
    }, []);

    const scheduleRefresh = useCallback((expiresAt) => {
        clearRefreshTimer();
        if (!expiresAt) return;
        const delay = Math.max(expiresAt - Date.now() - REFRESH_MARGIN_MS, 30_000);
        refreshTimer.current = setTimeout(async () => {
            try {
                await api.refreshSession();
                scheduleRefresh(api.getSessionExpiresAt());
            } catch {
                api.expireSession();
            }
        }, delay);
    }, [clearRefreshTimer]);

    const applySession = useCallback((response) => {
        if (response?.usuario) {
            localStorage.setItem('usuario', JSON.stringify(response.usuario));
            setUser(response.usuario);
        }
        if (response?.contextosDisponibles) {
            localStorage.setItem('contextosDisponibles', JSON.stringify(response.contextosDisponibles));
            if (api.isNativeAuth()) {
                localStorage.setItem('contextosAplanados', JSON.stringify(flattenContextos(response.contextosDisponibles)));
            }
            setContextosDisponibles(response.contextosDisponibles);
        }
        if (response?.accessTokenExpiresIn) {
            api.setSessionExpiry(response.accessTokenExpiresIn);
        }
        const expiresAt = api.getSessionExpiresAt();
        if (expiresAt) {
            scheduleRefresh(expiresAt);
        }
    }, [scheduleRefresh]);

    // Initialize auth state from localStorage on mount
    useEffect(() => {
        const storedUser = api.getCurrentUser();
        const storedContextos = api.getContextosDisponibles();
        const storedActiveContext = api.getActiveContext();
        const storedPerfilId = localStorage.getItem('activePerfilId');

        if (!storedUser) {
            setLoading(false);
            return;
        }

        setUser(storedUser);
        setContextosDisponibles(storedContextos || []);
        if (api.isNativeAuth() && storedContextos?.length && !localStorage.getItem('contextosAplanados')) {
            localStorage.setItem('contextosAplanados', JSON.stringify(flattenContextos(storedContextos)));
        }
        setActiveContext(storedActiveContext);
        setActivePerfilId(storedPerfilId ? parseInt(storedPerfilId) : null);

        const restoreSession = async () => {
            try {
                if (api.isNativeAuth()) {
                    // En nativo el access token vive solo en memoria: renovar al arrancar
                    await api.refreshSession();
                    scheduleRefresh(api.getSessionExpiresAt());
                } else {
                    const expiresAt = api.getSessionExpiresAt();
                    if (expiresAt) {
                        scheduleRefresh(expiresAt);
                    } else {
                        // Sesiones previas a este cambio: intentar refrescar para fijar el TTL.
                        await api.refreshSession();
                        scheduleRefresh(api.getSessionExpiresAt());
                    }
                }
            } catch {
                api.expireSession();
                setUser(null);
                setContextosDisponibles([]);
                setActiveContext(null);
                setActivePerfilId(null);
            } finally {
                setLoading(false);
            }
        };

        restoreSession();
    }, [scheduleRefresh]);

    // Reset local state when the session cannot be renewed (refresh token invalid/expired).
    useEffect(() => {
        const onSessionExpired = () => {
            clearRefreshTimer();
            setUser(null);
            setContextosDisponibles([]);
            setActiveContext(null);
            setActivePerfilId(null);
        };
        const onSessionRefreshed = () => {
            scheduleRefresh(api.getSessionExpiresAt());
        };
        const onVisibility = () => {
            if (document.visibilityState !== 'visible') return;
            const expiresAt = api.getSessionExpiresAt();
            if (expiresAt && Date.now() > expiresAt - 60_000) {
                api.refreshSession()
                    .then(() => scheduleRefresh(api.getSessionExpiresAt()))
                    .catch(() => api.expireSession());
            }
        };

        window.addEventListener('resimanager:session-expired', onSessionExpired);
        window.addEventListener('resimanager:session-refreshed', onSessionRefreshed);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            clearRefreshTimer();
            window.removeEventListener('resimanager:session-expired', onSessionExpired);
            window.removeEventListener('resimanager:session-refreshed', onSessionRefreshed);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [clearRefreshTimer, scheduleRefresh]);

    /**
     * Login function. Con MFA activo no se aplica la sesión hasta verificar el segundo factor.
     */
    const login = async (username, password) => {
        const response = await api.login(username, password);
        const needsSecondFactor = response?.mfaRequired || response?.mfaEnrollmentRequired;
        if (!needsSecondFactor) {
            applySession(response);
        }
        return response;
    };

    /**
     * Select and activate a context
     */
    const selectContext = async (context) => {
        try {
            const contextData = {
                tipo: context.tipo,
                entidadId: context.entidadId,
                perfilId: context.perfilId
            };

            const response = await api.cambiarContexto(contextData);

            localStorage.setItem('activeContext', JSON.stringify(context));
            setActiveContext(context);

            localStorage.setItem('activePerfilId', context.perfilId.toString());
            setActivePerfilId(context.perfilId);

            if (response?.accessTokenExpiresIn) {
                api.setSessionExpiry(response.accessTokenExpiresIn);
            }
            scheduleRefresh(api.getSessionExpiresAt());

            return response;
        } catch (error) {
            console.error('Context switch error:', error);
            throw error;
        }
    };

    /**
     * Logout function
     */
    const logout = () => {
        clearRefreshTimer();
        api.logout();
        setUser(null);
        setContextosDisponibles([]);
        setActiveContext(null);
        setActivePerfilId(null);
    };

    const isAuthenticated = () => !!user;
    const hasActiveContext = () => !!activeContext;

    const value = {
        user,
        contextosDisponibles,
        activeContext,
        activePerfilId,
        loading,
        login,
        logout,
        selectContext,
        applySession,
        isAuthenticated,
        hasActiveContext
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default AuthContext;
