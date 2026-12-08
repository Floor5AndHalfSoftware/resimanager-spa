import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import { getFacturaById } from '../services/api';
import { showToast } from '../components/common/Toast';

const FacturaDetallePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [factura, setFactura] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    try { setFactura(await getFacturaById(id)); }
    catch (error) { showToast(error.message || 'Error al cargar la factura', 'error'); }
    finally { setLoading(false); }
  };

  if (loading) {
    return (
      <PageLayout title="Cargando..." breadcrumbs={[{ label: 'Facturas', path: '/dashboard/facturas' }]}>
        <div className="text-center py-5"><i className="fas fa-spinner fa-spin fa-2x"></i></div>
      </PageLayout>
    );
  }

  if (!factura) {
    return (
      <PageLayout title="Factura no encontrada" breadcrumbs={[{ label: 'Facturas', path: '/dashboard/facturas' }]}>
        <div className="alert alert-warning">No se encontró la factura.</div>
      </PageLayout>
    );
  }

  const columns = [
    { key: 'concepto', label: 'Concepto' },
    { key: 'descripcion', label: 'Detalle' },
    { key: 'monto', label: 'Monto' },
  ];

  return (
    <PageLayout title={`Factura #${factura.id}`} breadcrumbs={[
      { label: 'Facturas', path: '/dashboard/facturas' },
      { label: `#${factura.id}` }
    ]}>
      <div className="row">
        <div className="col-md-4">
          <div className="info-box">
            <span className="info-box-icon bg-info"><i className="fas fa-home"></i></span>
            <div className="info-box-content">
              <span className="info-box-text">Unidad</span>
              <span className="info-box-number">{factura.propiedadNumero || factura.propiedadId}</span>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="info-box">
            <span className="info-box-icon bg-warning"><i className="fas fa-calendar"></i></span>
            <div className="info-box-content">
              <span className="info-box-text">Período</span>
              <span className="info-box-number">{factura.periodo}</span>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="info-box">
            <span className="info-box-icon bg-success"><i className="fas fa-dollar-sign"></i></span>
            <div className="info-box-content">
              <span className="info-box-text">Total</span>
              <span className="info-box-number">{factura.total}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Desglose</h3>
          <div className="card-tools">
            <span className={`badge ${factura.estado === 'PAGADA' ? 'badge-success' : 'badge-warning'}`}>
              {factura.estado}
            </span>
          </div>
        </div>
        <div className="card-body">
          <DataTable columns={columns} data={factura.lineas || []} loading={false}
            emptyMessage="Sin líneas de desglose" />
          <div className="text-right mt-3">
            <h4>Total: <strong>{factura.total}</strong> {factura.monedaId ? `(moneda ${factura.monedaId})` : ''}</h4>
          </div>
        </div>
        <div className="card-footer">
          <button className="btn btn-default" onClick={() => navigate('/dashboard/facturas')}>
            <i className="fas fa-arrow-left mr-1"></i> Volver
          </button>
        </div>
      </div>
    </PageLayout>
  );
};

export default FacturaDetallePage;
