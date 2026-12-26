import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { flattenContextos } from '../../utils/contextos';
import { isNativeAuth } from '../../services/api';

const ContextSelector = () => {
    const { selectContext, activeContext, contextosDisponibles, logout } = useAuth();
    const [contextosAplanados, setContextosAplanados] = useState([]);
    const [selectedContext, setSelectedContext] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    useEffect(() => {
        // If already has active context, redirect to dashboard
        if (activeContext) {
            navigate('/dashboard', { replace: true });
            return;
        }

        const stored = localStorage.getItem('contextosAplanados');
        if (!isNativeAuth()) {
            // Web: comportamiento original sin cambios
            if (stored) {
                setContextosAplanados(JSON.parse(stored));
            } else {
                navigate('/login', { replace: true });
            }
            return;
        }

        // Móvil: una instalación nueva no tiene contextosAplanados; derivarlos.
        let contextos = [];
        if (stored) {
            try {
                contextos = JSON.parse(stored) || [];
            } catch {
                contextos = [];
            }
        }
        if (contextos.length === 0) {
            contextos = flattenContextos(contextosDisponibles);
            if (contextos.length > 0) {
                localStorage.setItem('contextosAplanados', JSON.stringify(contextos));
            }
        }
        setContextosAplanados(contextos);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // Empty deps intentional - we only want this to run once on mount

    const handleLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    const handleContextSelect = (context) => {
        setSelectedContext(context);
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!selectedContext) {
            setError('Por favor selecciona un contexto');
            return;
        }

        setLoading(true);
        setError('');

        try {
            await selectContext(selectedContext);
            navigate('/dashboard');
        } catch (err) {
            setError(err.message || 'Error al activar el contexto');
        } finally {
            setLoading(false);
        }
    };

    const getContextLabel = (context) => {
        return `${context.entidadNombre} - ${context.perfilNombre}`;
    };

    // Group contexts by type
    const administradoras = contextosAplanados.filter(c => c.tipo === 'ADMINISTRADORA');
    const conjuntos = contextosAplanados.filter(c => c.tipo === 'CONJUNTO');
    const torres = contextosAplanados.filter(c => c.tipo === 'TORRE');

    if (contextosAplanados.length === 0) {
        if (!isNativeAuth()) {
            return null; // Web: comportamiento original
        }
        return (
            <div className="login-page">
                <div className="context-selector-box">
                    <div className="card card-outline card-primary">
                        <div className="card-header text-center">
                            <img src="/resimanager-logo-form.png" alt="ResiManager" style={{ maxHeight: '120px', maxWidth: '250px', width: 'auto' }} />
                        </div>
                        <div className="card-body text-center">
                            <p className="login-box-msg">No tienes contextos disponibles. Contacta al administrador.</p>
                            <button type="button" className="btn btn-secondary" onClick={handleLogout}>
                                Cerrar sesión
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="login-page">
            <div className="context-selector-box">
                <div className="card card-outline card-primary">
                    <div className="card-header text-center">
                        <img src="/resimanager-logo-form.png" alt="ResiManager" style={{maxHeight: '120px', maxWidth: '250px', width: 'auto'}} />
                    </div>
                    <div className="card-body">
                        <p className="login-box-msg">Selecciona un contexto de trabajo</p>

                        {error && (
                            <div className="alert alert-danger alert-dismissible">
                                <button type="button" className="close" onClick={() => setError('')}>
                                    <span aria-hidden="true">&times;</span>
                                </button>
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Contextos disponibles:</label>
                                
                                {/* Administradoras Section */}
                                {administradoras.length > 0 && (
                                    <div className="context-section">
                                        <div className="context-section-title">
                                            <i className="fas fa-building mr-2"></i>
                                            Administradoras
                                        </div>
                                        {administradoras.map((context, index) => (
                                            <div key={`admin-${index}`} className="custom-control custom-radio mb-2">
                                                <input
                                                    type="radio"
                                                    id={`context-admin-${index}`}
                                                    name="context"
                                                    className="custom-control-input"
                                                    checked={selectedContext === context}
                                                    onChange={() => handleContextSelect(context)}
                                                    disabled={loading}
                                                />
                                                <label 
                                                    className="custom-control-label" 
                                                    htmlFor={`context-admin-${index}`}
                                                >
                                                    {getContextLabel(context)}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Torres Section */}
                                {torres.length > 0 && (
                                    <div className="context-section">
                                        <div className="context-section-title">
                                            <i className="fas fa-city mr-2"></i>
                                            Torres
                                        </div>
                                        {torres.map((context, index) => (
                                            <div key={`torre-${index}`} className="custom-control custom-radio mb-2">
                                                <input
                                                    type="radio"
                                                    id={`context-torre-${index}`}
                                                    name="context"
                                                    className="custom-control-input"
                                                    checked={selectedContext === context}
                                                    onChange={() => handleContextSelect(context)}
                                                    disabled={loading}
                                                />
                                                <label
                                                    className="custom-control-label"
                                                    htmlFor={`context-torre-${index}`}
                                                >
                                                    {getContextLabel(context)}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Conjuntos Section */}
                                {conjuntos.length > 0 && (
                                    <div className="context-section">
                                        <div className="context-section-title">
                                            <i className="fas fa-home mr-2"></i>
                                            Conjuntos
                                        </div>
                                        {conjuntos.map((context, index) => (
                                            <div key={`conjunto-${index}`} className="custom-control custom-radio mb-2">
                                                <input
                                                    type="radio"
                                                    id={`context-conjunto-${index}`}
                                                    name="context"
                                                    className="custom-control-input"
                                                    checked={selectedContext === context}
                                                    onChange={() => handleContextSelect(context)}
                                                    disabled={loading}
                                                />
                                                <label 
                                                    className="custom-control-label" 
                                                    htmlFor={`context-conjunto-${index}`}
                                                >
                                                    {getContextLabel(context)}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="row">
                                <div className="col-12">
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-block"
                                        disabled={loading || !selectedContext}
                                    >
                                        {loading ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm mr-2" role="status" aria-hidden="true"></span>
                                                Activando contexto...
                                            </>
                                        ) : (
                                            'Continuar'
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContextSelector;
