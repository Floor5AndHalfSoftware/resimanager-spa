import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import FormInput from '../components/forms/FormInput';
import { mfaStatus, mfaDisable, mfaRecoveryCodes, mfaRevokeDevice } from '../services/api';
import { showToast } from '../components/common/Toast';

const SecurityPage = () => {
  const navigate = useNavigate();
  const [estado, setEstado] = useState(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      setEstado(await mfaStatus());
    } catch (error) {
      showToast(error.message || 'Error al cargar el estado de MFA', 'error');
    } finally {
      setLoading(false);
    }
  };

  const deshabilitar = async (e) => {
    e.preventDefault();
    try {
      await mfaDisable({ password: btoa(password), code });
      showToast('MFA deshabilitado', 'success');
      setPassword('');
      setCode('');
      load();
    } catch (error) {
      showToast(error.message || 'Error al deshabilitar MFA', 'error');
    }
  };

  const regenerar = async (e) => {
    e.preventDefault();
    try {
      const result = await mfaRecoveryCodes({ code });
      setCodes(result.recoveryCodes || []);
      showToast('Códigos regenerados', 'success');
    } catch (error) {
      showToast(error.message || 'Error al regenerar códigos', 'error');
    }
  };

  const revocar = async (id) => {
    try {
      await mfaRevokeDevice(id);
      showToast('Dispositivo revocado', 'success');
      load();
    } catch (error) {
      showToast(error.message || 'Error al revocar dispositivo', 'error');
    }
  };

  if (loading) {
    return (
      <PageLayout title="Seguridad">
        <div className="text-center py-5"><i className="fas fa-spinner fa-spin fa-2x"></i></div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Seguridad" subtitle="Autenticación multifactor">
      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><i className="fas fa-shield-alt mr-2"></i>Autenticación multifactor</h3>
            </div>
            <div className="card-body">
              <p>
                <strong>Estado:</strong>{' '}
                <span className={`badge ${estado?.habilitado ? 'badge-success' : 'badge-secondary'}`}>
                  {estado?.habilitado ? 'Habilitado' : 'Deshabilitado'}
                </span>
              </p>
              {estado?.obligatorio && (
                <div className="alert alert-info">Tu perfil requiere MFA obligatoriamente.</div>
              )}
              <p><strong>Códigos de recuperación disponibles:</strong> {estado?.recoveryCodesRestantes ?? 0}</p>

              {!estado?.habilitado ? (
                <button className="btn btn-primary" onClick={() => navigate('/dashboard/mfa-setup')}>
                  <i className="fas fa-qrcode mr-1"></i> Activar MFA
                </button>
              ) : (
                <>
                  <hr />
                  <h6>Deshabilitar MFA</h6>
                  <form onSubmit={deshabilitar}>
                    <FormInput label="Contraseña" type="password" value={password}
                      onChange={(e) => setPassword(e.target.value)} required />
                    <FormInput label="Código actual" value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000" required />
                    <button type="submit" className="btn btn-danger">Deshabilitar</button>
                  </form>

                  <hr />
                  <h6>Regenerar códigos de recuperación</h6>
                  <form onSubmit={regenerar} className="form-inline">
                    <input className="form-control mr-2" value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Código actual" required />
                    <button type="submit" className="btn btn-warning">Regenerar</button>
                  </form>
                  {codes && (
                    <ul className="list-group mt-3">
                      {codes.map(c => <li key={c} className="list-group-item"><code>{c}</code></li>)}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><i className="fas fa-laptop mr-2"></i>Dispositivos de confianza</h3>
            </div>
            <div className="card-body">
              {(estado?.dispositivos || []).length === 0 ? (
                <p className="text-muted">No hay dispositivos de confianza.</p>
              ) : (
                <ul className="list-group">
                  {estado.dispositivos.map(d => (
                    <li key={d.id} className="list-group-item d-flex justify-content-between align-items-center">
                      <span>
                        {d.etiqueta || 'Dispositivo'}
                        <br /><small className="text-muted">Expira: {d.expira}</small>
                      </span>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => revocar(d.id)}>
                        Revocar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default SecurityPage;
