import { useState, useEffect } from 'react';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import FormSelect from '../components/forms/FormSelect';
import FormInput from '../components/forms/FormInput';
import { getConjuntos, getZonas, getMonedas, getTarifas, createTarifa } from '../services/api';
import { showToast } from '../components/common/Toast';

const hoy = () => new Date().toISOString().slice(0, 10);

const TarifasPage = () => {
  const [conjuntos, setConjuntos] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [monedas, setMonedas] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [tarifas, setTarifas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    monedaId: '', cuotaBase: '0', factorArea: '0', factorHabitacion: '',
    tarifaPlataforma: '0', vigenciaDesde: hoy(), vigenciaHasta: ''
  });

  useEffect(() => { loadAux(); }, []);
  useEffect(() => {
    if (conjuntoId) { loadZonas(conjuntoId); loadTarifas(); }
    else { setZonas([]); setTarifas([]); }
  }, [conjuntoId, zonaId]);

  const loadAux = async () => {
    try {
      const [conjResp, monResp] = await Promise.all([getConjuntos({ limit: 200 }), getMonedas()]);
      setConjuntos(conjResp.data || []);
      setMonedas(monResp || []);
      if ((monResp || []).length) setForm(prev => ({ ...prev, monedaId: String(monResp[0].id) }));
    } catch {
      showToast('Error al cargar catálogos', 'error');
    }
  };

  const loadZonas = async (id) => {
    try { setZonas(await getZonas(id) || []); } catch { /* ignore */ }
  };

  const loadTarifas = async () => {
    setLoading(true);
    try { setTarifas(await getTarifas(conjuntoId, zonaId || null) || []); }
    catch (error) { showToast(error.message || 'Error al cargar tarifas', 'error'); }
    finally { setLoading(false); }
  };

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!conjuntoId || !form.monedaId) {
      showToast('Seleccione conjunto y moneda', 'warning');
      return;
    }
    try {
      await createTarifa({
        conjuntoId: parseInt(conjuntoId),
        zonaId: zonaId ? parseInt(zonaId) : null,
        monedaId: parseInt(form.monedaId),
        cuotaBase: parseFloat(form.cuotaBase || '0'),
        factorArea: parseFloat(form.factorArea || '0'),
        factorHabitacion: form.factorHabitacion ? parseFloat(form.factorHabitacion) : null,
        tarifaPlataforma: parseFloat(form.tarifaPlataforma || '0'),
        vigenciaDesde: form.vigenciaDesde,
        vigenciaHasta: form.vigenciaHasta || null
      });
      showToast('Tarifa creada correctamente', 'success');
      loadTarifas();
    } catch (error) {
      showToast(error.message || 'Error al crear tarifa', 'error');
    }
  };

  const columns = [
    { key: 'id', label: 'ID', width: '60px' },
    { key: 'zonaId', label: 'Ámbito', render: (v) => (v ? `Zona ${v}` : 'Conjunto') },
    { key: 'monedaId', label: 'Moneda', render: (v) => (monedas.find(m => m.id === v)?.codIso || v) },
    { key: 'cuotaBase', label: 'Base' },
    { key: 'factorArea', label: 'Factor área' },
    { key: 'factorHabitacion', label: 'Factor hab.' },
    { key: 'tarifaPlataforma', label: 'Plataforma' },
    { key: 'vigenciaDesde', label: 'Desde' },
    { key: 'vigenciaHasta', label: 'Hasta' },
  ];

  return (
    <PageLayout title="Tarifas" subtitle="Configuración de cuotas por ámbito">
      <div className="card">
        <div className="card-header"><h3 className="card-title"><i className="fas fa-money-bill-wave mr-2"></i>Tarifas</h3></div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-5">
              <FormSelect label="Conjunto" value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto" />
            </div>
            <div className="col-md-5">
              <FormSelect label="Ámbito" value={zonaId} onChange={(e) => setZonaId(e.target.value)}
                options={[{ value: '', label: 'Conjunto completo' },
                  ...zonas.map(z => ({ value: String(z.id), label: `${z.nombre} (${z.tipo})` }))]}
                placeholder="Conjunto completo" disabled={!conjuntoId} />
            </div>
          </div>

          {conjuntoId && (
            <form onSubmit={handleSubmit} className="mb-4">
              <div className="row">
                <div className="col-md-2">
                  <FormSelect label="Moneda" value={form.monedaId}
                    onChange={(e) => handleChange('monedaId', e.target.value)}
                    options={monedas.map(m => ({ value: String(m.id), label: m.codIso }))} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Cuota base" type="number" step="0.01" value={form.cuotaBase}
                    onChange={(e) => handleChange('cuotaBase', e.target.value)} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Factor área" type="number" step="0.000001" value={form.factorArea}
                    onChange={(e) => handleChange('factorArea', e.target.value)} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Factor hab." type="number" step="0.000001" value={form.factorHabitacion}
                    onChange={(e) => handleChange('factorHabitacion', e.target.value)} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Plataforma" type="number" step="0.01" value={form.tarifaPlataforma}
                    onChange={(e) => handleChange('tarifaPlataforma', e.target.value)} />
                </div>
                <div className="col-md-2 d-flex align-items-end">
                  <button type="submit" className="btn btn-primary btn-block">Guardar</button>
                </div>
              </div>
              <div className="row mt-2">
                <div className="col-md-3">
                  <FormInput label="Vigencia desde" type="date" value={form.vigenciaDesde}
                    onChange={(e) => handleChange('vigenciaDesde', e.target.value)} />
                </div>
                <div className="col-md-3">
                  <FormInput label="Vigencia hasta" type="date" value={form.vigenciaHasta}
                    onChange={(e) => handleChange('vigenciaHasta', e.target.value)} />
                </div>
              </div>
            </form>
          )}

          {conjuntoId && (
            <DataTable columns={columns} data={tarifas} loading={loading}
              emptyMessage="No hay tarifas configuradas para este ámbito" />
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default TarifasPage;
