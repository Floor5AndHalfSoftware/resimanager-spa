import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import { getMisFacturas } from '../services/api';
import { showToast } from '../components/common/Toast';

const MisFacturasPage = () => {
  const navigate = useNavigate();
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try { setFacturas(await getMisFacturas() || []); }
    catch (error) { showToast(error.message || 'Error al cargar mis facturas', 'error'); }
    finally { setLoading(false); }
  };

  const columns = [
    { key: 'id', label: 'Factura', width: '80px' },
    { key: 'propiedadNumero', label: 'Unidad' },
    { key: 'periodo', label: 'Período' },
    { key: 'total', label: 'Total' },
    {
      key: 'estado', label: 'Estado',
      render: (v) => <span className={`badge ${v === 'PAGADA' ? 'badge-success' : v === 'ANULADA' ? 'badge-danger' : 'badge-warning'}`}>{v}</span>
    },
    { key: 'fechaEmision', label: 'Emisión' },
  ];

  const renderActions = (row) => (
    <button className="btn btn-sm btn-info" onClick={() => navigate(`/dashboard/facturas/${row.id}`)}>
      <i className="fas fa-eye"></i> Ver desglose
    </button>
  );

  return (
    <PageLayout title="Mis facturas" subtitle="Facturas de mis unidades">
      <div className="card">
        <div className="card-header"><h3 className="card-title"><i className="fas fa-receipt mr-2"></i>Mis facturas</h3></div>
        <div className="card-body">
          <DataTable columns={columns} data={facturas} renderActions={renderActions} loading={loading}
            emptyMessage="Aún no tiene facturas" />
        </div>
      </div>
    </PageLayout>
  );
};

export default MisFacturasPage;
