import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import FormInput from '../components/forms/FormInput';
import FormSelect from '../components/forms/FormSelect';
import { getConjuntos, getPropiedades, registrarPropietario, registrarPropietarioAsistido } from '../services/api';
import { showToast } from '../components/common/Toast';

const RegistroPropietarioPage = ({ asistido = false }) => {
  const navigate = useNavigate();
  const [conjuntos, setConjuntos] = useState([]);
  const [propiedades, setPropiedades] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    conjuntoId: '', propiedadId: '', documento: '', nombre: '', apellido: '',
    telefono: '', email: '', usuario: '', clave: '', porcentaje: '100'
  });
  const [errors, setErrors] = useState({});

  useEffect(() => { loadConjuntos(); }, []);
  useEffect(() => {
    if (form.conjuntoId) loadPropiedades(form.conjuntoId); else setPropiedades([]);
  }, [form.conjuntoId]);

  const loadConjuntos = async () => {
    try {
      const response = await getConjuntos({ limit: 200 });
      setConjuntos(response.data || []);
    } catch {
      showToast('Error al cargar conjuntos', 'error');
    }
  };

  const loadPropiedades = async (conjuntoId) => {
    try {
      const response = await getPropiedades({ conjuntoId, limit: 500 });
      setPropiedades(response.data || []);
    } catch {
      showToast('Error al cargar unidades', 'error');
    }
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.conjuntoId) next.conjuntoId = 'Seleccione un conjunto';
    if (!form.propiedadId) next.propiedadId = 'Seleccione una unidad';
    if (!form.documento.trim()) next.documento = 'Documento requerido';
    if (!form.nombre.trim()) next.nombre = 'Nombre requerido';
    if (!form.apellido.trim()) next.apellido = 'Apellido requerido';
    if (!form.telefono.trim()) next.telefono = 'Teléfono requerido';
    if (!form.email.trim()) next.email = 'Email requerido';
    if (!form.usuario.trim()) next.usuario = 'Usuario requerido';
    if (!form.clave || form.clave.length < 8) next.clave = 'Mínimo 8 caracteres';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        conjuntoId: parseInt(form.conjuntoId),
        propiedadId: parseInt(form.propiedadId),
        documento: form.documento.trim(),
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        usuario: form.usuario.trim(),
        clave: form.clave,
        porcentaje: parseFloat(form.porcentaje)
      };
      if (asistido) {
        await registrarPropietarioAsistido(payload);
        showToast('Propietario registrado correctamente', 'success');
        navigate('/dashboard/propietarios');
      } else {
        await registrarPropietario(payload);
        showToast('Registro exitoso. Ya puedes iniciar sesión.', 'success');
        navigate('/login');
      }
    } catch (error) {
      showToast(error.message || 'Error al registrar propietario', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <div className="row">
      <div className="col-md-8">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              {asistido ? 'Registrar propietario (asistido)' : 'Registro de propietario'}
            </h3>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="card-body">
              <FormSelect label="Conjunto" value={form.conjuntoId}
                onChange={(e) => handleChange('conjuntoId', e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto" error={errors.conjuntoId} required />
              <FormSelect label="Unidad" value={form.propiedadId}
                onChange={(e) => handleChange('propiedadId', e.target.value)}
                options={propiedades.map(p => ({ value: String(p.ppid), label: `${p.ppNumero} (${p.tipoUnidad || 'unidad'})` }))}
                placeholder={propiedades.length ? 'Seleccione una unidad' : 'Sin unidades disponibles'}
                error={errors.propiedadId} required />
              <FormInput label="Documento" value={form.documento}
                onChange={(e) => handleChange('documento', e.target.value)} error={errors.documento} required />
              <FormInput label="Nombre" value={form.nombre}
                onChange={(e) => handleChange('nombre', e.target.value)} error={errors.nombre} required />
              <FormInput label="Apellido" value={form.apellido}
                onChange={(e) => handleChange('apellido', e.target.value)} error={errors.apellido} required />
              <FormInput label="Teléfono" value={form.telefono}
                onChange={(e) => handleChange('telefono', e.target.value)} error={errors.telefono} required />
              <FormInput label="Email" type="email" value={form.email}
                onChange={(e) => handleChange('email', e.target.value)} error={errors.email} required />
              <FormInput label="Usuario" value={form.usuario}
                onChange={(e) => handleChange('usuario', e.target.value)} error={errors.usuario} required />
              <FormInput label="Contraseña" type="password" value={form.clave}
                onChange={(e) => handleChange('clave', e.target.value)} error={errors.clave} required />
              <FormInput label="Porcentaje de propiedad" type="number" step="0.01"
                value={form.porcentaje}
                onChange={(e) => handleChange('porcentaje', e.target.value)} />
            </div>
            <div className="card-footer">
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Registrando...' : 'Registrar'}
              </button>
              {!asistido && (
                <button type="button" className="btn btn-default float-right" onClick={() => navigate('/login')}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );

  if (asistido) {
    return (
      <PageLayout title="Registrar propietario" breadcrumbs={[
        { label: 'Propietarios', path: '/dashboard/propietarios' },
        { label: 'Registro asistido' }
      ]}>
        {content}
      </PageLayout>
    );
  }

  return (
    <div className="login-page" style={{ display: 'flex', justifyContent: 'center', paddingTop: 40 }}>
      <div style={{ width: '100%', maxWidth: 720 }}>
        <div className="text-center mb-3">
          <img src="/resimanager-logo-form.png" alt="ResiManager" style={{ maxHeight: 100 }} />
        </div>
        {content}
      </div>
    </div>
  );
};

export default RegistroPropietarioPage;
