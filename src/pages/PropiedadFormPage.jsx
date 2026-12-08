import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import FormInput from '../components/forms/FormInput';
import FormSelect from '../components/forms/FormSelect';
import { getPropiedadById, createPropiedad, updatePropiedad, getConjuntos,
  getClasesPropiedad, getZonas } from '../services/api';
import { showToast } from '../components/common/Toast';

const TIPOS_UNIDAD = [
  { value: 'APARTAMENTO', label: 'Apartamento' },
  { value: 'CASA', label: 'Casa' },
  { value: 'PUESTO', label: 'Puesto de estacionamiento' },
];

const PropiedadFormPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [conjuntos, setConjuntos] = useState([]);
  const [clases, setClases] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [formData, setFormData] = useState({
    conjId: '',
    zonaId: '',
    cdpId: '',
    tipoUnidad: 'APARTAMENTO',
    numero: '',
    areaM2: '1',
    habitaciones: '1',
    piso: '1',
    coefParticipacion: '0.00010000',
    estatus: 'A'
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadAuxData();
    if (isEditing) loadPropiedad();
  }, [id]);

  useEffect(() => {
    if (formData.conjId) loadZonas(formData.conjId);
    else setZonas([]);
  }, [formData.conjId]);

  const loadAuxData = async () => {
    try {
      const [conjResp, clasesResp] = await Promise.all([
        getConjuntos({ limit: 200 }),
        getClasesPropiedad()
      ]);
      setConjuntos(conjResp.data || []);
      setClases(clasesResp || []);
    } catch {
      showToast('Error al cargar datos auxiliares', 'error');
    }
  };

  const loadZonas = async (conjId) => {
    try {
      const data = await getZonas(conjId);
      setZonas(data || []);
    } catch {
      showToast('Error al cargar la estructura del conjunto', 'error');
    }
  };

  const loadPropiedad = async () => {
    try {
      const prop = await getPropiedadById(id);
      setFormData({
        conjId: prop.ppConjId?.toString() || '',
        zonaId: prop.ppZonId?.toString() || '',
        cdpId: prop.ppCdpId?.toString() || '',
        tipoUnidad: prop.tipoUnidad || 'APARTAMENTO',
        numero: prop.ppNumero || '',
        areaM2: prop.ppAreaM2?.toString() || '1',
        habitaciones: prop.ppHabitaciones?.toString() || '1',
        piso: prop.ppPiso?.toString() || '1',
        coefParticipacion: prop.ppCoefParticipacion?.toString() || '0.00010000',
        estatus: prop.estatus || 'A'
      });
    } catch (error) {
      showToast(error.message || 'Error al cargar la propiedad', 'error');
      navigate('/dashboard/propiedades');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.conjId) newErrors.conjId = 'Seleccione un conjunto';
    if (!formData.zonaId) newErrors.zonaId = 'Seleccione una zona (configure la estructura primero)';
    if (!formData.cdpId) newErrors.cdpId = 'Seleccione una clase de propiedad';
    if (!formData.numero.trim()) newErrors.numero = 'El número es requerido';
    else if (formData.numero.length > 20) newErrors.numero = 'Máximo 20 caracteres';
    if (!formData.areaM2 || parseFloat(formData.areaM2) <= 0) newErrors.areaM2 = 'Debe ser mayor a 0';
    if (!formData.coefParticipacion || parseFloat(formData.coefParticipacion) <= 0) {
      newErrors.coefParticipacion = 'Debe ser mayor a 0';
    }
    if (formData.tipoUnidad === 'APARTAMENTO') {
      if (!formData.habitaciones || parseInt(formData.habitaciones) <= 0) {
        newErrors.habitaciones = 'Indique las habitaciones';
      }
      if (!formData.piso || parseInt(formData.piso) <= 0) newErrors.piso = 'Indique el piso';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast('Corrija los errores del formulario', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const esApto = formData.tipoUnidad === 'APARTAMENTO';
      const payload = {
        conjId: parseInt(formData.conjId),
        zonaId: parseInt(formData.zonaId),
        cdpId: parseInt(formData.cdpId),
        tipoUnidad: formData.tipoUnidad,
        numero: formData.numero.trim(),
        areaM2: parseFloat(formData.areaM2),
        habitaciones: esApto ? parseInt(formData.habitaciones) : null,
        piso: esApto ? parseInt(formData.piso) : null,
        coefParticipacion: parseFloat(formData.coefParticipacion)
      };

      if (isEditing) {
        await updatePropiedad(id, { ...payload, estatus: formData.estatus });
        showToast('Propiedad actualizada correctamente', 'success');
      } else {
        await createPropiedad(payload);
        showToast('Propiedad creada correctamente', 'success');
      }
      navigate('/dashboard/propiedades');
    } catch (err) {
      showToast(err.message || 'Error al guardar la propiedad', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const esApartamento = formData.tipoUnidad === 'APARTAMENTO';

  if (loading) {
    return (
      <PageLayout title="Cargando..." breadcrumbs={[{ label: 'Propiedades', path: '/dashboard/propiedades' }, { label: isEditing ? 'Editar' : 'Nueva' }]}>
        <div className="text-center py-5"><i className="fas fa-spinner fa-spin fa-2x"></i></div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title={isEditing ? 'Editar Propiedad' : 'Nueva Propiedad'}
      breadcrumbs={[
        { label: 'Propiedades', path: '/dashboard/propiedades' },
        { label: isEditing ? 'Editar' : 'Nueva' }
      ]}
    >
      <div className="row">
        <div className="col-md-8">
          <div className="card">
            <div className="card-header"><h3 className="card-title">{isEditing ? 'Editar' : 'Nueva'} Propiedad</h3></div>
            <form onSubmit={handleSubmit}>
              <div className="card-body">
                <FormSelect
                  label="Conjunto"
                  value={formData.conjId}
                  onChange={(e) => handleChange('conjId', e.target.value)}
                  options={conjuntos.map(c => ({ value: c.id?.toString() || c.id, label: c.nombre || c.conjNombre }))}
                  placeholder="Seleccione un conjunto"
                  error={errors.conjId}
                  disabled={isEditing}
                  required
                />
                <FormSelect
                  label="Zona / Torre"
                  value={formData.zonaId}
                  onChange={(e) => handleChange('zonaId', e.target.value)}
                  options={zonas.map(z => ({
                    value: z.id.toString(),
                    label: `${z.nombre} (${z.tipo})`
                  }))}
                  placeholder={zonas.length ? 'Seleccione una zona' : 'El conjunto no tiene estructura'}
                  error={errors.zonaId}
                  required
                />
                <FormSelect
                  label="Tipo de unidad"
                  value={formData.tipoUnidad}
                  onChange={(e) => handleChange('tipoUnidad', e.target.value)}
                  options={TIPOS_UNIDAD}
                  error={errors.tipoUnidad}
                  required
                />
                <FormSelect
                  label="Clase de Propiedad"
                  value={formData.cdpId}
                  onChange={(e) => handleChange('cdpId', e.target.value)}
                  options={clases.map(c => ({ value: c.id?.toString(), label: c.nombre }))}
                  placeholder="Seleccione una clase"
                  error={errors.cdpId}
                  required
                />
                <FormInput
                  label="Número"
                  value={formData.numero}
                  onChange={(e) => handleChange('numero', e.target.value)}
                  placeholder="Ej: Apto 101, Casa 5, Puesto 12"
                  error={errors.numero}
                  required
                />
                <FormInput
                  label="Área (m2)"
                  type="number"
                  step="0.01"
                  value={formData.areaM2}
                  onChange={(e) => handleChange('areaM2', e.target.value)}
                  error={errors.areaM2}
                  required
                />
                {esApartamento && (
                  <>
                    <FormInput
                      label="Habitaciones"
                      type="number"
                      value={formData.habitaciones}
                      onChange={(e) => handleChange('habitaciones', e.target.value)}
                      error={errors.habitaciones}
                      required
                    />
                    <FormInput
                      label="Piso"
                      type="number"
                      value={formData.piso}
                      onChange={(e) => handleChange('piso', e.target.value)}
                      error={errors.piso}
                      required
                    />
                  </>
                )}
                <FormInput
                  label="Coeficiente de Participación"
                  type="number"
                  step="0.00000001"
                  value={formData.coefParticipacion}
                  onChange={(e) => handleChange('coefParticipacion', e.target.value)}
                  error={errors.coefParticipacion}
                  required
                />
                {isEditing && (
                  <FormSelect
                    label="Estatus"
                    value={formData.estatus}
                    onChange={(e) => handleChange('estatus', e.target.value)}
                    options={[
                      { value: 'A', label: 'Activo' },
                      { value: 'I', label: 'Inactivo' }
                    ]}
                  />
                )}
              </div>
              <div className="card-footer">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <><i className="fas fa-spinner fa-spin mr-1"></i> Guardando...</> : (isEditing ? 'Actualizar' : 'Crear')}
                </button>
                <button type="button" className="btn btn-default float-right" onClick={() => navigate('/dashboard/propiedades')}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default PropiedadFormPage;
