import { useState, useEffect } from 'react';
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from '../../context/AuthContext';
import { verifyMfa } from '../../services/api';
import { flattenContextos } from '../../utils/contextos';

const Login = () => {
    const navigate = useNavigate();
    const { login, selectContext, applySession, user, activeContext, loading: authLoading } = useAuth();

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [mfa, setMfa] = useState(null);
    const [mfaCode, setMfaCode] = useState('');
    const [useRecovery, setUseRecovery] = useState(false);
    const [recoveryCode, setRecoveryCode] = useState('');
    const [rememberDevice, setRememberDevice] = useState(true);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (localStorage.getItem('sessionExpired')) {
            setError('Tu sesión ha expirado. Inicia sesión de nuevo.');
            localStorage.removeItem('sessionExpired');
        }
    }, []);

    useEffect(() => {
        if (!authLoading && user && !mfa) {
            const destination = activeContext ? '/dashboard' : '/select-context';
            navigate(destination, { replace: true });
        }
    }, [authLoading, user, activeContext, mfa, navigate]);

    const finishLogin = async (response) => {
        applySession(response);

        const contextosAplanados = flattenContextos(response.contextosDisponibles);

        if (contextosAplanados.length > 1) {
            localStorage.setItem('contextosAplanados', JSON.stringify(contextosAplanados));
            navigate('/select-context');
        } else if (contextosAplanados.length === 1) {
            await selectContext(contextosAplanados[0]);
            navigate('/dashboard');
        } else {
            setError('No tienes contextos disponibles. Contacta al administrador.');
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await login(username, password);

            if (response?.mfaEnrollmentRequired) {
                navigate('/mfa-setup', { state: { enrollmentToken: response.enrollmentToken } });
                return;
            }

            if (response?.mfaRequired) {
                setMfa({ challengeToken: response.challengeToken, methods: response.methods || ['TOTP'] });
                return;
            }

            await finishLogin(response);
        } catch (err) {
            console.error('Login error:', err);
            setError(err.message || 'Usuario o contraseña incorrectos');
        } finally {
            setLoading(false);
        }
    };

    const handleMfaSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        try {
            const payload = { challengeToken: mfa.challengeToken, rememberDevice };
            if (useRecovery) {
                payload.recoveryCode = recoveryCode;
            } else {
                payload.code = mfaCode;
            }
            const response = await verifyMfa(payload);
            setMfa(null);
            await finishLogin(response);
        } catch (err) {
            setError(err.message || 'Código de verificación inválido');
        } finally {
            setLoading(false);
        }
    };

    const cancelMfa = () => {
        setMfa(null);
        setMfaCode('');
        setRecoveryCode('');
        setUseRecovery(false);
        setError('');
    };

    return (
        <div className="login-page">
            <div className="login-box">
                <div className="card card-outline card-primary">
                    <div className="card-header text-center">
                        <img src="/resimanager-logo-form.png" alt="ResiManager" style={{maxHeight: '120px', maxWidth: '250px', width: 'auto'}} />
                    </div>
                    <div className="card-body">
                        <p className="login-box-msg">
                            {mfa ? 'Verificación en dos pasos' : 'Inicia sesión para comenzar'}
                        </p>

                        {error && (
                            <div className="alert alert-danger alert-dismissible">
                                <button type="button" className="close" onClick={() => setError('')}>
                                    <span aria-hidden="true">&times;</span>
                                </button>
                                {error}
                            </div>
                        )}

                        {mfa ? (
                            <form onSubmit={handleMfaSubmit}>
                                <div className="form-group">
                                    <label htmlFor="mfaCode">
                                        {useRecovery ? 'Código de recuperación' : 'Código de tu app autenticadora'}
                                    </label>
                                    <div className="input-group">
                                        <input
                                            type="text"
                                            className="form-control"
                                            id="mfaCode"
                                            placeholder={useRecovery ? 'XXXX-XXXX' : '000000'}
                                            value={useRecovery ? recoveryCode : mfaCode}
                                            onChange={(e) => useRecovery
                                                ? setRecoveryCode(e.target.value)
                                                : setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                            disabled={loading}
                                            autoFocus
                                            required
                                        />
                                        <div className="input-group-append">
                                            <div className="input-group-text">
                                                <span className="fas fa-shield-alt"></span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <div className="form-check">
                                        <input
                                            type="checkbox"
                                            className="form-check-input"
                                            id="rememberDevice"
                                            checked={rememberDevice}
                                            onChange={(e) => setRememberDevice(e.target.checked)}
                                            disabled={loading}
                                        />
                                        <label className="form-check-label" htmlFor="rememberDevice">
                                            Recordar este dispositivo 30 días
                                        </label>
                                    </div>
                                </div>
                                <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                                    {loading ? 'Verificando...' : 'Verificar'}
                                </button>
                                <button type="button" className="btn btn-link btn-block" onClick={() => {
                                    setUseRecovery(!useRecovery);
                                    setError('');
                                }}>
                                    {useRecovery ? 'Usar código de la app' : 'Usar un código de recuperación'}
                                </button>
                                <button type="button" className="btn btn-default btn-block" onClick={cancelMfa}>
                                    Volver
                                </button>
                            </form>
                        ) : (
                            <>
                                <form onSubmit={handleSubmit}>
                                    <div className="form-group">
                                        <label htmlFor="username">Usuario o Email</label>
                                        <div className="input-group">
                                            <input
                                                type="text"
                                                className="form-control"
                                                id="username"
                                                placeholder="Ingresa tu usuario o email"
                                                value={username}
                                                onChange={(e) => setUsername(e.target.value)}
                                                disabled={loading}
                                                required
                                            />
                                            <div className="input-group-append">
                                                <div className="input-group-text">
                                                    <span className="fas fa-user"></span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="password">Contraseña</label>
                                        <div className="input-group">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                className="form-control"
                                                id="password"
                                                placeholder="Ingresa tu contraseña"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                disabled={loading}
                                                required
                                            />
                                            <div className="input-group-append">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline-secondary"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    disabled={loading}
                                                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                                    title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                                >
                                                    <span className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></span>
                                                </button>
                                                <div className="input-group-text">
                                                    <span className="fas fa-lock"></span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="form-group">
                                        <div className="form-check">
                                            <input
                                                type="checkbox"
                                                className="form-check-input"
                                                id="remember"
                                                checked={rememberMe}
                                                onChange={(e) => setRememberMe(e.target.checked)}
                                                disabled={loading}
                                            />
                                            <label className="form-check-label" htmlFor="remember">
                                                Recordarme
                                            </label>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-12">
                                            <button
                                                type="submit"
                                                className="btn btn-primary btn-block"
                                                disabled={loading}
                                            >
                                                {loading ? (
                                                    <>
                                                        <span className="spinner-border spinner-border-sm mr-2" role="status" aria-hidden="true"></span>
                                                        Ingresando...
                                                    </>
                                                ) : (
                                                    'Ingresar'
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                                <div className="mt-3">
                                    <p className="mb-1">
                                        <Link to="/forgot-password">Olvidé mi contraseña</Link>
                                    </p>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
