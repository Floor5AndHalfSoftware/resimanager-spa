import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import FormSelect from '../components/forms/FormSelect';
import FormInput from '../components/forms/FormInput';
import { getConjuntos, getZonas, getFacturas, generarFacturas } from '../services/api';
import { showToast } from '../components/common/Toast';

const periodoActual = () => new Date().toISOString().slice(0, 7);

const FacturasPage = () => {
  const navigate = useNavigate();
  const [conjuntos, setConjuntos] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const [periodo, setPeriodo] = useState(periodoActual());
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadConjuntos(); }, []);
  useEffect(() => {
    if (conjuntoId) { loadZonas(conjuntoId); loadFacturas(); }
    else setFacturas([]);
  }, [conjuntoId]);

  const loadConjuntos = async () => {
    try {
      const r = await getConjuntos({ limit: 200 });
      setConjuntos(r.data || []);
    } catch { showToast('Error al cargar conjuntos', 'error'); }
  };

  const loadZonas = async (id) => {
    try { setZonas(await getZonas(id) || []); } catch { /* ignore */ }
  };

  const loadFacturas = async () => {
    setLoading(true);
    try { setFacturas(await getFacturas(conjuntoId, periodo) || []); }
    catch (error) { showToast(error.message || 'Error al cargar facturas', 'error'); }
    finally { setLoading(false); }
  };

  const handleGenerar = async () => {
    if (!conjuntoId || !periodo) { showToast('Seleccione conjunto y período', 'warning'); return; }
    if (!window.confirm(`¿Generar facturas del período ${periodo}?`)) return;
    try {
      await generarFacturas({
        conjuntoId: parseInt(conjuntoId),
        zonaId: zonaId ? parseInt(zonaId) : null,
        periodo,
        monedaDestinoId: null
      });
      showToast('Facturas generadas correctamente', 'success');
      loadFacturas();
    } catch (error) {
      showToast(error.message || 'Error al generar facturas', 'error');
    }
  };

  const columns = [
    { key: 'id', label: 'ID', width: '60px' },
    { key: 'propiedadNumero', label: 'Unidad' },
    { key: 'periodo', label: 'Período' },
    { key: 'subtotal', label: 'Subtotal' },
    { key: 'total', label: 'Total' },
    {
      key: 'estado', label: 'Estado',
      render: (v) => <span className={`badge ${v === 'PAGADA' ? 'badge-success' : v === 'ANULADA' ? 'badge-danger' : 'badge-warning'}`}>{v}</span>
    },
    { key: 'fechaEmision', label: 'Emisión' },
  ];

  const renderActions = (row) => (
    <button className="btn btn-sm btn-info" onClick={() => navigate(`/dashboard/facturas/${row.id}`)}>
      <i className="fas fa-eye"></i>
    </button>
  );

  return (
    <PageLayout title="Facturas" subtitle="Emisión y consulta de facturas de condominio">
      <div className="card">
        <div className="card-header"><h3 className="card-title"><i className="fas fa-file-invoice-dollar mr-2"></i>Facturas</h3></div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-4">
              <FormSelect label="Conjunto" value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto" />
            </div>
            <div className="col-md-3">
              <FormSelect label="Zona (opcional)" value={zonaId} onChange={(e) => setZonaId(e.target.value)}
                options={[{ value: '', label: 'Todas' },
                  ...zonas.map(z => ({ value: String(z.id), label: z.nombre }))]}
                placeholder="Todas" disabled={!conjuntoId} />
            </div>
            <div className="col-md-3">
              <FormInput label="Período (YYYY-MM)" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <button className="btn btn-success btn-block" onClick={handleGenerar} disabled={!conjuntoId}>
                <i className="fas fa-bolt mr-1"></i> Generar
              </button>
            </div>
          </div>

          {conjuntoId && (
            <DataTable columns={columns} data={facturas} renderActions={renderActions} loading={loading}
              emptyMessage="No hay facturas para el período" />
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default FacturasPage;
