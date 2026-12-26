import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import FormInput from '../components/forms/FormInput';
import FormSelect from '../components/forms/FormSelect';
import FormCheckbox from '../components/forms/FormCheckbox';
import {
  createUsuario,
  getPerfiles,
  getAdministradoras,
  getConjuntos,
  asignarPerfilesAdministradora,
  asignarPerfilesConjunto
} from '../services/api';
import { showToast } from '../components/common/Toast';

const UsuarioCreatePage = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    documento: '',
    nombre: '',
    apellido: '',
    telefono: '',
    email: '',
    usuario: '',
    password: '',
    estatus: 'A'
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [perfiles, setPerfiles] = useState([]);
  const [administradoras, setAdministradoras] = useState([]);
  const [conjuntos, setConjuntos] = useState([]);
  const [contextoTipo, setContextoTipo] = useState('');
  const [contextoId, setContextoId] = useState('');
  const [perfilesSeleccionados, setPerfilesSeleccionados] = useState([]);

  useEffect(() => {
    const loadCatalogos = async () => {
      try {
        const [perfilesRes, admRes, conjRes] = await Promise.all([
          getPerfiles({ estatus: 'A', limit: 200 }),
          getAdministradoras({ estatus: 'A', limit: 200 }),
          getConjuntos({ estatus: 'A', limit: 200 })
        ]);
        setPerfiles(perfilesRes.data || []);
        setAdministradoras(admRes.data || []);
        setConjuntos(conjRes.data || []);
      } catch (error) {
        showToast(error.message || 'Error al cargar catálogos', 'error');
      }
    };
    loadCatalogos();
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const togglePerfil = (perfilId) => {
    setPerfilesSeleccionados((prev) =>
      prev.includes(perfilId)
        ? prev.filter((id) => id !== perfilId)
        : [...prev, perfilId]
    );
    if (errors.perfiles) {
      setErrors((prev) => ({ ...prev, perfiles: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.documento.trim()) next.documento = 'El documento es requerido';
    else if (form.documento.trim().length > 20) next.documento = 'Máximo 20 caracteres';
    if (!form.nombre.trim()) next.nombre = 'El nombre es requerido';
    else if (form.nombre.trim().length > 80) next.nombre = 'Máximo 80 caracteres';
    if (!form.apellido.trim()) next.apellido = 'El apellido es requerido';
    else if (form.apellido.trim().length > 80) next.apellido = 'Máximo 80 caracteres';
    if (!form.telefono.trim()) next.telefono = 'El teléfono es requerido';
    else if (form.telefono.trim().length > 15) next.telefono = 'Máximo 15 caracteres';
    if (!form.email.trim()) next.email = 'El email es requerido';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Email inválido';
    else if (form.email.trim().length > 80) next.email = 'Máximo 80 caracteres';
    if (!form.usuario.trim()) next.usuario = 'El usuario es requerido';
    else if (form.usuario.trim().length > 80) next.usuario = 'Máximo 80 caracteres';
    if (!form.password) next.password = 'La contraseña es requerida';
    else if (form.password.length < 8) next.password = 'Mínimo 8 caracteres';
    else if (form.password.length > 80) next.password = 'Máximo 80 caracteres';
    if (!contextoTipo) next.contextoTipo = 'Seleccione el tipo de contexto';
    if (!contextoId) next.contextoId = 'Seleccione el contexto';
    if (perfilesSeleccionados.length === 0) next.perfiles = 'Seleccione al menos un perfil';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Por favor corrija los errores del formulario', 'warning');
      return;
    }

    setSubmitting(true);
    let creado;
    try {
      creado = await createUsuario({
        documento: form.documento.trim(),
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        usuario: form.usuario.trim(),
        password: form.password,
        estatus: form.estatus
      });
    } catch (error) {
      showToast(error.message || 'Error al crear el usuario', 'error');
      setSubmitting(false);
      return;
    }

    try {
      if (contextoTipo === 'ADMINISTRADORA') {
        await asignarPerfilesAdministradora(contextoId, creado.id, { perfiles: perfilesSeleccionados });
      } else {
        await asignarPerfilesConjunto(contextoId, creado.id, { perfiles: perfilesSeleccionados });
      }
      showToast('Usuario creado y perfil asignado correctamente', 'success');
    } catch (error) {
      showToast(
        `Usuario creado, pero no se pudo asignar el perfil: ${error.message || 'error desconocido'}`,
        'warning'
      );
    }
    setSubmitting(false);
    navigate('/dashboard/usuarios');
  };

  const entidades = contextoTipo === 'ADMINISTRADORA'
    ? administradoras
    : contextoTipo === 'CONJUNTO'
      ? conjuntos
      : [];

  const handleContextoTipoChange = (value) => {
    setContextoTipo(value);
    setContextoId('');
    setErrors((prev) => ({ ...prev, contextoTipo: '', contextoId: '' }));
  };

  return (
    <PageLayout
      title="Nuevo Usuario"
      subtitle="Gestión de Usuarios"
      breadcrumbs={[
        { label: 'Usuarios', path: '/dashboard/usuarios' },
        { label: 'Nuevo usuario' }
      ]}
    >
      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-user-plus mr-2"></i>
              Datos del usuario
            </h3>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Documento"
                  id="documento"
                  value={form.documento}
                  onChange={(e) => handleChange('documento', e.target.value)}
                  error={errors.documento}
                  maxLength={20}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormInput
                  label="Usuario"
                  id="usuario"
                  value={form.usuario}
                  onChange={(e) => handleChange('usuario', e.target.value)}
                  error={errors.usuario}
                  maxLength={80}
                  required
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Nombre"
                  id="nombre"
                  value={form.nombre}
                  onChange={(e) => handleChange('nombre', e.target.value)}
                  error={errors.nombre}
                  maxLength={80}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormInput
                  label="Apellido"
                  id="apellido"
                  value={form.apellido}
                  onChange={(e) => handleChange('apellido', e.target.value)}
                  error={errors.apellido}
                  maxLength={80}
                  required
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Email"
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  error={errors.email}
                  maxLength={80}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormInput
                  label="Teléfono"
                  id="telefono"
                  value={form.telefono}
                  onChange={(e) => handleChange('telefono', e.target.value)}
                  error={errors.telefono}
                  maxLength={15}
                  required
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Contraseña"
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                  error={errors.password}
                  maxLength={80}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormSelect
                  label="Estado"
                  id="estatus"
                  value={form.estatus}
                  onChange={(e) => handleChange('estatus', e.target.value)}
                  options={[
                    { value: 'A', label: 'Activo' },
                    { value: 'I', label: 'Inactivo' }
                  ]}
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <i className="fas fa-user-shield mr-2"></i>
              Contexto y perfil
            </h3>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-6">
                <FormSelect
                  label="Tipo de contexto"
                  id="contextoTipo"
                  value={contextoTipo}
                  onChange={(e) => handleContextoTipoChange(e.target.value)}
                  options={[
                    { value: 'ADMINISTRADORA', label: 'Administradora' },
                    { value: 'CONJUNTO', label: 'Conjunto' }
                  ]}
                  placeholder="Seleccione tipo de contexto"
                  error={errors.contextoTipo}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormSelect
                  label="Contexto"
                  id="contextoId"
                  value={contextoId}
                  onChange={(e) => {
                    setContextoId(e.target.value);
                    setErrors((prev) => ({ ...prev, contextoId: '' }));
                  }}
                  options={entidades.map((ent) => ({ value: String(ent.id), label: ent.nombre }))}
                  placeholder={contextoTipo ? 'Seleccione contexto' : 'Elija primero el tipo'}
                  error={errors.contextoId}
                  disabled={!contextoTipo}
                  required
                />
              </div>
            </div>
            {errors.contextoTipo && (
              <div className="text-danger small mb-2">{errors.contextoTipo}</div>
            )}
            <div className="form-group mb-0">
              <label>Perfiles</label>
              {perfiles.length === 0 ? (
                <p className="text-muted mb-0">No hay perfiles activos disponibles.</p>
              ) : (
                <div className="row">
                  {perfiles.map((perfil) => (
                    <div className="col-md-6" key={perfil.id}>
                      <FormCheckbox
                        id={`perfil-${perfil.id}`}
                        label={`${perfil.nombre}${perfil.nivel !== null && perfil.nivel !== undefined ? ` (nivel ${perfil.nivel})` : ''}`}
                        checked={perfilesSeleccionados.includes(perfil.id)}
                        onChange={() => togglePerfil(perfil.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
              {errors.perfiles && <div className="text-danger small">{errors.perfiles}</div>}
            </div>
          </div>
          <div className="card-footer">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creando...' : 'Crear usuario'}
            </button>
            <button
              type="button"
              className="btn btn-secondary ml-2"
              onClick={() => navigate('/dashboard/usuarios')}
              disabled={submitting}
            >
              Cancelar
            </button>
          </div>
        </div>
      </form>
    </PageLayout>
  );
};

export default UsuarioCreatePage;
