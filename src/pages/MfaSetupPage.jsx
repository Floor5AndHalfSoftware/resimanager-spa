import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import PageLayout from '../components/common/PageLayout';
import FormInput from '../components/forms/FormInput';
import { mfaSetup, mfaEnable, isNativeAuth } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { showToast } from '../components/common/Toast';

const MfaSetupPage = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user, applySession, selectContext } = useAuth();
  const enrollmentToken = state?.enrollmentToken;

  const [setup, setSetup] = useState(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [sessionIssued, setSessionIssued] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!enrollmentToken && !user) {
      navigate('/login', { replace: true });
      return;
    }
    const load = async () => {
      try {
        const data = await mfaSetup(enrollmentToken);
        setSetup(data);
        const dataUrl = await QRCode.toDataURL(data.otpauthUri, { width: 240, margin: 1 });
        setQr(dataUrl);
      } catch (error) {
        showToast(error.message || 'Error al iniciar MFA', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [enrollmentToken, user, navigate]);

  const confirmar = async (e) => {
    e.preventDefault();
    if (!code || code.length < 6) {
      showToast('Ingresa el código de 6 dígitos', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const result = await mfaEnable({ enrollmentToken, code });
      setRecoveryCodes(result.recoveryCodes || []);
      if (result.sesion) {
        applySession(result.sesion);
        setSessionIssued(true);
      }
      showToast('MFA habilitado correctamente', 'success');
    } catch (error) {
      showToast(error.message || 'Código inválido', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const continuar = async () => {
    if (!isNativeAuth()) {
      navigate(sessionIssued ? '/select-context' : '/dashboard/seguridad');
      return;
    }
    if (!sessionIssued) {
      navigate('/dashboard/seguridad');
      return;
    }
    let contextos = [];
    try {
      contextos = JSON.parse(localStorage.getItem('contextosAplanados') || '[]');
    } catch {
      contextos = [];
    }
    if (contextos.length === 1) {
      try {
        await selectContext(contextos[0]);
        navigate('/dashboard');
        return;
      } catch (error) {
        showToast(error.message || 'Error al activar el contexto', 'error');
      }
    }
    navigate('/select-context');
  };

  const contenido = (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title"><i className="fas fa-shield-alt mr-2"></i>Configurar MFA</h3>
      </div>
      <div className="card-body">
        {loading ? (
          <div className="text-center py-4"><i className="fas fa-spinner fa-spin fa-2x"></i></div>
        ) : recoveryCodes ? (
          <>
            <div className="alert alert-success">
              MFA está habilitado. Guarda estos códigos de recuperación; no se volverán a mostrar.
            </div>
            <ul className="list-group mb-3">
              {recoveryCodes.map(c => <li key={c} className="list-group-item"><code>{c}</code></li>)}
            </ul>
            <button type="button" className="btn btn-primary" onClick={continuar}>Continuar</button>
          </>
        ) : setup ? (
          <>
            <p>Escanea el código con tu app autenticadora (Google Authenticator, Authy, etc.).</p>
            {qr && <img src={qr} alt="QR MFA" className="d-block mx-auto mb-3" style={{ maxWidth: 240 }} />}
            <p className="text-muted small">Si no puedes escanearlo, usa el secreto:</p>
            <pre className="bg-light p-2"><code>{setup.secret}</code></pre>
            <form onSubmit={confirmar}>
              <FormInput
                label="Código de verificación"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                required
              />
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Verificando...' : 'Confirmar y habilitar'}
              </button>
            </form>
          </>
        ) : (
          <div className="alert alert-danger">No se pudo iniciar la configuración de MFA.</div>
        )}
      </div>
    </div>
  );

  if (user) {
    return (
      <PageLayout title="Seguridad" breadcrumbs={[
        { label: 'Seguridad', path: '/dashboard/seguridad' },
        { label: 'Configurar MFA' }
      ]}>
        <div className="col-md-8">{contenido}</div>
      </PageLayout>
    );
  }

  return (
    <div className="login-page" style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}>
      <div style={{ width: '100%', maxWidth: 560 }}>{contenido}</div>
    </div>
  );
};

export default MfaSetupPage;
