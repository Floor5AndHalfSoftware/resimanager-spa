import { useState, useEffect } from 'react';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import FormSelect from '../components/forms/FormSelect';
import FormInput from '../components/forms/FormInput';
import { getConjuntos, getZonas, getMonedas, getGastos, getGastoById,
  createGasto, subirAdjuntoGasto, aprobarGasto, aplicarGasto, anularGasto } from '../services/api';
import { showToast } from '../components/common/Toast';

const TIPOS = [
  { value: 'DANO', label: 'Foto del daño' },
  { value: 'FACTURA', label: 'Factura' },
  { value: 'PRESUPUESTO', label: 'Presupuesto / mano de obra' },
];

const GastosPage = () => {
  const [conjuntos, setConjuntos] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [monedas, setMonedas] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [gastos, setGastos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [seleccion, setSeleccion] = useState(null);
  const [form, setForm] = useState({ descripcion: '', montoTotal: '', monedaId: '', fecha: new Date().toISOString().slice(0, 10) });
  const [adjunto, setAdjunto] = useState({ tipo: 'DANO', file: null });
  const [periodo, setPeriodo] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { loadAux(); }, []);
  useEffect(() => {
    if (conjuntoId) { loadZonas(conjuntoId); loadGastos(); }
    else { setZonas([]); setGastos([]); }
  }, [conjuntoId, zonaId]);

  const loadAux = async () => {
    try {
      const [c, m] = await Promise.all([getConjuntos({ limit: 200 }), getMonedas()]);
      setConjuntos(c.data || []);
      setMonedas(m || []);
      if ((m || []).length) setForm(prev => ({ ...prev, monedaId: String(m[0].id) }));
    } catch { showToast('Error al cargar catálogos', 'error'); }
  };

  const loadZonas = async (id) => {
    try { setZonas(await getZonas(id) || []); } catch { /* ignore */ }
  };

  const loadGastos = async () => {
    setLoading(true);
    try { setGastos(await getGastos(conjuntoId, zonaId || null) || []); }
    catch (error) { showToast(error.message || 'Error al cargar gastos', 'error'); }
    finally { setLoading(false); }
  };

  const abrirDetalle = async (id) => {
    try { setSeleccion(await getGastoById(id)); }
    catch (error) { showToast(error.message || 'Error al cargar gasto', 'error'); }
  };

  const crear = async (e) => {
    e.preventDefault();
    if (!conjuntoId || !form.descripcion || !form.montoTotal) {
      showToast('Complete conjunto, descripción y monto', 'warning');
      return;
    }
    try {
      await createGasto({
        conjuntoId: parseInt(conjuntoId),
        zonaId: zonaId ? parseInt(zonaId) : null,
        descripcion: form.descripcion.trim(),
        montoTotal: parseFloat(form.montoTotal),
        monedaId: parseInt(form.monedaId),
        fecha: form.fecha
      });
      showToast('Gasto creado', 'success');
      setForm(prev => ({ ...prev, descripcion: '', montoTotal: '' }));
      loadGastos();
    } catch (error) { showToast(error.message || 'Error al crear gasto', 'error'); }
  };

  const subir = async (e) => {
    e.preventDefault();
    if (!seleccion || !adjunto.file) { showToast('Seleccione un archivo', 'warning'); return; }
    try {
      await subirAdjuntoGasto(seleccion.gasto.id, adjunto.tipo, adjunto.file);
      showToast('Soporte cargado', 'success');
      setAdjunto({ tipo: 'DANO', file: null });
      e.target.reset();
      abrirDetalle(seleccion.gasto.id);
    } catch (error) { showToast(error.message || 'Error al subir soporte', 'error'); }
  };

  const accion = async (fn, id, mensaje) => {
    try {
      await fn(id);
      showToast(mensaje, 'success');
      loadGastos();
      abrirDetalle(id);
    } catch (error) { showToast(error.message || 'Error en la operación', 'error'); }
  };

  const columns = [
    { key: 'id', label: 'ID', width: '60px' },
    { key: 'descripcion', label: 'Descripción' },
    { key: 'montoTotal', label: 'Monto' },
    { key: 'fecha', label: 'Fecha' },
    { key: 'estado', label: 'Estado', render: (v) => <span className="badge badge-info">{v}</span> },
    { key: 'periodoAplicado', label: 'Período aplicado' },
  ];

  const renderActions = (row) => (
    <button className="btn btn-sm btn-info" onClick={() => abrirDetalle(row.id)}>
      <i className="fas fa-eye"></i>
    </button>
  );

  return (
    <PageLayout title="Gastos extras" subtitle="Soportes, aprobación y prorrateo">
      <div className="card">
        <div className="card-header"><h3 className="card-title"><i className="fas fa-tools mr-2"></i>Gastos extras</h3></div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-5">
              <FormSelect label="Conjunto" value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))} placeholder="Seleccione un conjunto" />
            </div>
            <div className="col-md-5">
              <FormSelect label="Zona (opcional)" value={zonaId} onChange={(e) => setZonaId(e.target.value)}
                options={[{ value: '', label: 'Todas' }, ...zonas.map(z => ({ value: String(z.id), label: z.nombre }))]}
                placeholder="Todas" disabled={!conjuntoId} />
            </div>
          </div>

          {conjuntoId && (
            <form onSubmit={crear} className="mb-4">
              <div className="row">
                <div className="col-md-4">
                  <FormInput label="Descripción" value={form.descripcion}
                    onChange={(e) => setForm(p => ({ ...p, descripcion: e.target.value }))} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Monto total" type="number" step="0.01" value={form.montoTotal}
                    onChange={(e) => setForm(p => ({ ...p, montoTotal: e.target.value }))} />
                </div>
                <div className="col-md-2">
                  <FormSelect label="Moneda" value={form.monedaId}
                    onChange={(e) => setForm(p => ({ ...p, monedaId: e.target.value }))}
                    options={monedas.map(m => ({ value: String(m.id), label: m.codIso }))} />
                </div>
                <div className="col-md-2">
                  <FormInput label="Fecha" type="date" value={form.fecha}
                    onChange={(e) => setForm(p => ({ ...p, fecha: e.target.value }))} />
                </div>
                <div className="col-md-2 d-flex align-items-end">
                  <button type="submit" className="btn btn-primary btn-block">Crear</button>
                </div>
              </div>
            </form>
          )}

          {conjuntoId && (
            <DataTable columns={columns} data={gastos} renderActions={renderActions} loading={loading}
              emptyMessage="No hay gastos registrados" />
          )}

          {seleccion && (
            <div className="card card-outline card-info mt-3">
              <div className="card-header">
                <h5 className="card-title">Gasto #{seleccion.gasto.id}: {seleccion.gasto.descripcion}</h5>
                <div className="card-tools">
                  <button className="btn btn-sm btn-default" onClick={() => setSeleccion(null)}>Cerrar</button>
                </div>
              </div>
              <div className="card-body">
                <p><strong>Estado:</strong> {seleccion.gasto.estado} · <strong>Monto:</strong> {seleccion.gasto.montoTotal}</p>

                <h6>Soportes</h6>
                <ul className="list-unstyled">
                  {(seleccion.adjuntos || []).map(a => (
                    <li key={a.id}>
                      <a href={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/v1/gastos/${seleccion.gasto.id}/adjuntos/${a.id}`} target="_blank" rel="noreferrer">
                        <i className="fas fa-paperclip mr-1"></i>{a.tipo} — {a.nombre}
                      </a>
                    </li>
                  ))}
                  {(seleccion.adjuntos || []).length === 0 && <li className="text-muted">Sin soportes</li>}
                </ul>

                <form onSubmit={subir} className="form-inline mb-3">
                  <select className="form-control mr-2" value={adjunto.tipo}
                    onChange={(e) => setAdjunto(p => ({ ...p, tipo: e.target.value }))}>
                    {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                  <input type="file" className="form-control-file mr-2" accept="image/*,application/pdf"
                    onChange={(e) => setAdjunto(p => ({ ...p, file: e.target.files[0] }))} />
                  <button type="submit" className="btn btn-sm btn-info">Subir soporte</button>
                </form>

                <div className="mb-3">
                  <button className="btn btn-sm btn-success mr-2"
                    onClick={() => accion((id) => aprobarGasto(id), seleccion.gasto.id, 'Gasto aprobado')}>
                    Aprobar
                  </button>
                  <div className="input-group input-group-sm d-inline-flex" style={{ width: 260 }}>
                    <input className="form-control" value={periodo} onChange={(e) => setPeriodo(e.target.value)} placeholder="YYYY-MM" />
                    <div className="input-group-append">
                      <button className="btn btn-warning" type="button"
                        onClick={() => accion((id) => aplicarGasto(id, periodo), seleccion.gasto.id, 'Gasto aplicado')}>
                        Aplicar
                      </button>
                    </div>
                  </div>
                  <button className="btn btn-sm btn-danger ml-2"
                    onClick={() => {
                      const motivo = window.prompt('Motivo de anulación:');
                      if (motivo) accion((id) => anularGasto(id, motivo), seleccion.gasto.id, 'Gasto anulado');
                    }}>
                    Anular
                  </button>
                </div>

                <h6>Prorrateo (vista previa)</h6>
                <ul className="list-unstyled">
                  {(seleccion.prorrateos || []).map(p => (
                    <li key={p.propiedadId}>Unidad {p.propiedadId}: {p.monto}</li>
                  ))}
                  {(seleccion.prorrateos || []).length === 0 && <li className="text-muted">Aún no aplicado</li>}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default GastosPage;
