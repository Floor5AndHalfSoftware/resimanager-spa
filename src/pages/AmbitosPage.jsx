import { useState, useEffect } from 'react';
import PageLayout from '../components/common/PageLayout';
import DataTable from '../components/common/DataTable';
import FormSelect from '../components/forms/FormSelect';
import { getConjuntos, getZonas, getUsuarios, getPerfiles,
  getAmbitosPorZona, createAmbito, deleteAmbito } from '../services/api';
import { showToast } from '../components/common/Toast';

const AmbitosPage = () => {
  const [conjuntos, setConjuntos] = useState([]);
  const [conjuntoId, setConjuntoId] = useState('');
  const [zonas, setZonas] = useState([]);
  const [zonaId, setZonaId] = useState('');
  const [usuarios, setUsuarios] = useState([]);
  const [perfiles, setPerfiles] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ personaId: '', perfilId: '' });

  useEffect(() => { loadAux(); }, []);
  useEffect(() => {
    if (conjuntoId) loadZonas(conjuntoId); else setZonas([]);
    setZonaId('');
    setAsignaciones([]);
  }, [conjuntoId]);
  useEffect(() => {
    if (zonaId) loadAsignaciones(zonaId); else setAsignaciones([]);
  }, [zonaId]);

  const loadAux = async () => {
    try {
      const [conjResp, usrResp, prfResp] = await Promise.all([
        getConjuntos({ limit: 200 }),
        getUsuarios({ limit: 500 }),
        getPerfiles({ limit: 200 })
      ]);
      setConjuntos(conjResp.data || []);
      setUsuarios(usrResp.data || []);
      setPerfiles(prfResp.data || []);
    } catch {
      showToast('Error al cargar datos auxiliares', 'error');
    }
  };

  const loadZonas = async (id) => {
    try {
      const data = await getZonas(id);
      setZonas(data || []);
    } catch {
      showToast('Error al cargar zonas', 'error');
    }
  };

  const loadAsignaciones = async (id) => {
    setLoading(true);
    try {
      const data = await getAmbitosPorZona(id);
      setAsignaciones(data || []);
    } catch (error) {
      showToast(error.message || 'Error al cargar asignaciones', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!zonaId || !form.personaId || !form.perfilId) {
      showToast('Seleccione zona, persona y perfil', 'warning');
      return;
    }
    try {
      await createAmbito({
        personaId: parseInt(form.personaId),
        zonaId: parseInt(zonaId),
        perfilId: parseInt(form.perfilId)
      });
      showToast('Administrador asignado correctamente', 'success');
      setForm({ personaId: '', perfilId: '' });
      loadAsignaciones(zonaId);
    } catch (error) {
      showToast(error.message || 'Error al asignar administrador', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Remover esta asignación?')) return;
    try {
      await deleteAmbito(id);
      showToast('Asignación removida', 'success');
      loadAsignaciones(zonaId);
    } catch (error) {
      showToast(error.message || 'Error al remover asignación', 'error');
    }
  };

  const nombrePersona = (personaId) => {
    const u = usuarios.find(x => x.id === personaId);
    return u ? `${u.nombre} ${u.apellido || ''}`.trim() : `Persona ${personaId}`;
  };
  const nombrePerfil = (perfilId) => {
    const p = perfiles.find(x => x.id === perfilId);
    return p ? p.nombre : `Perfil ${perfilId}`;
  };

  const columns = [
    { key: 'id', label: 'ID', width: '70px' },
    { key: 'personaId', label: 'Administrador', render: (v) => nombrePersona(v) },
    { key: 'perfilId', label: 'Perfil', render: (v) => nombrePerfil(v) },
    { key: 'desde', label: 'Desde' },
    {
      key: 'actions', label: 'Acciones', width: '90px', align: 'center',
      render: (v, row) => (
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
          <i className="fas fa-trash"></i>
        </button>
      )
    }
  ];

  return (
    <PageLayout title="Administradores por Torre" subtitle="Asignación de administradores a zonas">
      <div className="card">
        <div className="card-header">
          <h3 className="card-title"><i className="fas fa-user-tie mr-2"></i>Ámbitos de administración</h3>
        </div>
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-4">
              <FormSelect label="Conjunto" value={conjuntoId} onChange={(e) => setConjuntoId(e.target.value)}
                options={conjuntos.map(c => ({ value: String(c.id), label: c.nombre }))}
                placeholder="Seleccione un conjunto" />
            </div>
            <div className="col-md-4">
              <FormSelect label="Zona / Torre" value={zonaId} onChange={(e) => setZonaId(e.target.value)}
                options={zonas.map(z => ({ value: String(z.id), label: `${z.nombre} (${z.tipo})` }))}
                placeholder="Seleccione una zona" disabled={!conjuntoId} />
            </div>
          </div>

          {zonaId && (
            <>
              <form onSubmit={handleSubmit} className="mb-4">
                <div className="row">
                  <div className="col-md-5">
                    <FormSelect label="Administrador" value={form.personaId}
                      onChange={(e) => setForm(prev => ({ ...prev, personaId: e.target.value }))}
                      options={usuarios.map(u => ({ value: String(u.id), label: `${u.nombre} ${u.apellido || ''} (${u.documento || u.id})` }))}
                      placeholder="Seleccione una persona" />
                  </div>
                  <div className="col-md-4">
                    <FormSelect label="Perfil" value={form.perfilId}
                      onChange={(e) => setForm(prev => ({ ...prev, perfilId: e.target.value }))}
                      options={perfiles.map(p => ({ value: String(p.id), label: p.nombre }))}
                      placeholder="Seleccione un perfil" />
                  </div>
                  <div className="col-md-3 d-flex align-items-end">
                    <button type="submit" className="btn btn-primary btn-block">
                      <i className="fas fa-plus mr-1"></i> Asignar
                    </button>
                  </div>
                </div>
              </form>

              <DataTable columns={columns} data={asignaciones} loading={loading}
                emptyMessage="Esta zona aún no tiene administradores asignados" />
            </>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default AmbitosPage;
