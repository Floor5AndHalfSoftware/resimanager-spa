import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import FormSelect from '../components/forms/FormSelect';
import FormInput from '../components/forms/FormInput';
import { getConjuntos, getFacturacionResumen } from '../services/api';
import { showToast } from '../components/common/Toast';

const periodoActual = () => new Date().toISOString().slice(0, 7);

const FacturacionPanelPage = () => {
  const navigate = useNavigate();
  const [conjuntos, setConjuntos] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [periodo, setPeriodo] = useState(periodoActual());
  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadConjuntos(); }, []);
  useEffect(() => {
    if (conjuntoId && periodo) loadResumen();
  }, [conjuntoId, periodo]);

  const loadConjuntos = async () => {
    try {
      const r = await getConjuntos({ limit: 200 });
      setConjuntos(r.data || []);
    } catch { showToast('Error al cargar conjuntos', 'error'); }
  };

  const loadResumen = async () => {
    setLoading(true);
    try { setResumen(await getFacturacionResumen(conjuntoId, periodo)); }
    catch (error) { showToast(error.message || 'Error al cargar el panel', 'error'); }
    finally { setLoading(false); }
  };

  const card = (titulo, valor, icono, color) => (
    <div className="col-md-3">
      <div className="small-box" style={{ background: color, color: '#fff', borderRadius: 6, padding: 16 }}>
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h3 className="mb-0">{valor}</h3>
            <p className="mb-0">{titulo}</p>
          </div>
          <i className={`fas ${icono} fa-2x`}></i>
        </div>
      </div>
    </div>
  );

  return (
    <PageLayout title="Panel de facturación" subtitle="Resumen por conjunto y período">
      <div className="card">
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-4">
              <FormSelect label="Conjunto" value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto" />
            </div>
            <div className="col-md-3">
              <FormInput label="Período (YYYY-MM)" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
            </div>
            <div className="col-md-3 d-flex align-items-end">
              <button className="btn btn-primary mr-2" onClick={loadResumen} disabled={!conjuntoId || loading}>
                Actualizar
              </button>
              <button className="btn btn-default" onClick={() => navigate('/dashboard/facturas')}>
                Ver facturas
              </button>
            </div>
          </div>

          {resumen && (
            <div className="row">
              {card('Facturas', resumen.totalFacturas, 'fa-file-invoice', '#3c8dbc')}
              {card('Pagadas', resumen.pagadas, 'fa-check-circle', '#00a65a')}
              {card('Pendientes', resumen.emitidas, 'fa-clock', '#f39c12')}
              {card('Vencidas', resumen.vencidas, 'fa-exclamation-triangle', '#dd4b39')}
            </div>
          )}

          {resumen && (
            <div className="row mt-3">
              {card('Monto total', resumen.montoTotal, 'fa-dollar-sign', '#605ca8')}
              {card('Monto pagado', resumen.montoPagado, 'fa-hand-holding-usd', '#00c0ef')}
              {card('Monto pendiente', resumen.montoPendiente, 'fa-hourglass-half', '#d81b60')}
              {card('Gastos aplicados', resumen.gastosAplicados, 'fa-tools', '#001f3f')}
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default FacturacionPanelPage;
