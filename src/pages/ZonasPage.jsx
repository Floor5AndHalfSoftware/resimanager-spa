import { useState, useEffect } from 'react';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import FormSelect from '../components/forms/FormSelect';
import FormInput from '../components/forms/FormInput';
import { getConjuntos, getZonas, createZona, deleteZona } from '../services/api';
import { showToast } from '../components/common/Toast';

const TIPOS = [
  { value: 'EDIFICIO', label: 'Edificio / Torre' },
  { value: 'CASAS', label: 'Conjunto de Casas' },
  { value: 'ESTACIONAMIENTO', label: 'Estacionamiento' },
];

const ZonasPage = () => {
  const [conjuntos, setConjuntos] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [zonas, setZonas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ tipo: 'EDIFICIO', nombre: '', pisos: '', unidadesPorPiso: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadConjuntos();
  }, []);

  useEffect(() => {
    if (conjuntoId) loadZonas();
    else setZonas([]);
  }, [conjuntoId]);

  const loadConjuntos = async () => {
    try {
      const response = await getConjuntos({ limit: 200 });
      setConjuntos(response.data || []);
    } catch {
      showToast('Error al cargar conjuntos', 'error');
    }
  };

  const loadZonas = async () => {
    setLoading(true);
    try {
      const data = await getZonas(conjuntoId);
      setZonas(data || []);
    } catch (error) {
      showToast(error.message || 'Error al cargar zonas', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!conjuntoId) next.conjunto = 'Seleccione un conjunto';
    if (!form.nombre.trim()) next.nombre = 'El nombre es obligatorio';
    if (form.tipo === 'EDIFICIO') {
      if (!form.pisos || parseInt(form.pisos) <= 0) next.pisos = 'Indique los pisos';
      if (!form.unidadesPorPiso || parseInt(form.unidadesPorPiso) <= 0) {
        next.unidadesPorPiso = 'Indique unidades por piso';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        conjuntoId: parseInt(conjuntoId),
        tipo: form.tipo,
        nombre: form.nombre.trim(),
        pisos: form.tipo === 'EDIFICIO' ? parseInt(form.pisos) : null,
        unidadesPorPiso: form.tipo === 'EDIFICIO' ? parseInt(form.unidadesPorPiso) : null,
        orden: zonas.length,
      };
      await createZona(payload);
      showToast('Zona creada correctamente', 'success');
      setForm({ tipo: 'EDIFICIO', nombre: '', pisos: '', unidadesPorPiso: '' });
      loadZonas();
    } catch (error) {
      showToast(error.message || 'Error al crear la zona', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Inactivar esta zona?')) return;
    try {
      await deleteZona(id);
      showToast('Zona inactivada correctamente', 'success');
      loadZonas();
    } catch (error) {
      showToast(error.message || 'Error al inactivar la zona', 'error');
    }
  };

  const columns = [
    { key: 'id', label: 'ID', width: '70px' },
    { key: 'tipo', label: 'Tipo' },
    { key: 'nombre', label: 'Nombre' },
    {
      key: 'pisos',
      label: 'Pisos',
      render: (value, zona) => (zona.tipo === 'EDIFICIO' ? value : '-'),
    },
    {
      key: 'unidadesPorPiso',
      label: 'Unidades / piso',
      render: (value, zona) => (zona.tipo === 'EDIFICIO' ? value : '-'),
    },
    {
      key: 'estatus',
      label: 'Estado',
      width: '90px',
      align: 'center',
      render: (value) => (
        <span className={`badge ${value === 'A' ? 'badge-success' : 'badge-danger'}`}>
          {value === 'A' ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Acciones',
      width: '90px',
      align: 'center',
      render: (value, zona) => (
        <button className="btn btn-sm btn-danger" title="Inactivar" onClick={() => handleDelete(zona.id)}>
          <i className="fas fa-trash"></i>
        </button>
      ),
    },
  ];

  return (
    <PageLayout title="Estructura del Condominio" subtitle="Torres, casas y estacionamientos">
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><i className="fas fa-sitemap mr-2"></i>Zonas estructurales</h3>
        </div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-6">
              <FormSelect
                label="Conjunto"
                value={conjuntoId}
                onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto"
                error={errors.conjunto}
              />
            </div>
          </div>

          {conjuntoId && (
            <>
              <form onSubmit={handleSubmit} className="mb-4">
                <div className="row">
                  <div className="col-md-3">
                    <FormSelect
                      label="Tipo"
                      value={form.tipo}
                      onChange={(e) => handleChange('tipo', e.target.value)}
                      options={TIPOS}
                    />
                  </div>
                  <div className="col-md-3">
                    <FormInput
                      label="Nombre"
                      value={form.nombre}
                      onChange={(e) => handleChange('nombre', e.target.value)}
                      placeholder="Ej: Torre A"
                      error={errors.nombre}
                    />
                  </div>
                  {form.tipo === 'EDIFICIO' && (
                    <>
                      <div className="col-md-2">
                        <FormInput
                          label="Pisos"
                          type="number"
                          value={form.pisos}
                          onChange={(e) => handleChange('pisos', e.target.value)}
                          error={errors.pisos}
                        />
                      </div>
                      <div className="col-md-2">
                        <FormInput
                          label="Unidades/piso"
                          type="number"
                          value={form.unidadesPorPiso}
                          onChange={(e) => handleChange('unidadesPorPiso', e.target.value)}
                          error={errors.unidadesPorPiso}
                        />
                      </div>
                    </>
                  )}
                  <div className="col-md-2 d-flex align-items-end">
                    <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                      <i className="fas fa-plus mr-1"></i> Agregar
                    </button>
                  </div>
                </div>
              </form>

              <DataTable columns={columns} data={zonas} loading={loading}
                emptyMessage="Este conjunto aún no tiene estructura configurada" />
            </>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default ZonasPage;
