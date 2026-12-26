import {BrowserRouter as Router, Route, Routes} from 'react-router-dom' // Import necessary components
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { ToastContainer } from './components/common/Toast';
import LoginPage from "./pages/LoginPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/ResetPasswordPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ContextSelectorPage from "./pages/ContextSelectorPage.jsx";
import FormShowcase from "./pages/FormShowcase.jsx";
import HomePage from "./pages/HomePage.jsx";
import GenericPage from "./pages/GenericPage.jsx";
import PropertiesPage from "./pages/PropertiesPage.jsx";
import PropiedadesPage from "./pages/PropiedadesPage.jsx";
import PropiedadFormPage from "./pages/PropiedadFormPage.jsx";
import ZonasPage from "./pages/ZonasPage.jsx";
import AmbitosPage from "./pages/AmbitosPage.jsx";
import RegistroPropietarioPage from "./pages/RegistroPropietarioPage.jsx";
import TarifasPage from "./pages/TarifasPage.jsx";
import FacturasPage from "./pages/FacturasPage.jsx";
import FacturaDetallePage from "./pages/FacturaDetallePage.jsx";
import GastosPage from "./pages/GastosPage.jsx";
import FacturacionPanelPage from "./pages/FacturacionPanelPage.jsx";
import MisFacturasPage from "./pages/MisFacturasPage.jsx";
import MfaSetupPage from "./pages/MfaSetupPage.jsx";
import SecurityPage from "./pages/SecurityPage.jsx";
import PerfilesPage from "./pages/perfiles/PerfilesPage.jsx";
import PerfilFormPage from "./pages/perfiles/PerfilFormPage.jsx";
import PerfilDetailPage from "./pages/perfiles/PerfilDetailPage.jsx";
import UsuariosPage from "./pages/UsuariosPage.jsx";
import UsuarioFormPage from "./pages/UsuarioFormPage.jsx";
import UsuarioCreatePage from "./pages/UsuarioCreatePage.jsx";
import AdministradorasPage from "./pages/AdministradorasPage.jsx";
import AdministradoraFormPage from "./pages/AdministradoraFormPage.jsx";
import ConjuntosPage from "./pages/ConjuntosPage.jsx";
import ConjuntoFormPage from "./pages/ConjuntoFormPage.jsx";
import AdministradoraUsuariosPage from "./pages/asignaciones/AdministradoraUsuariosPage.jsx";
import ConjuntoUsuariosPage from "./pages/asignaciones/ConjuntoUsuariosPage.jsx";
import AsignarPerfilesPage from "./pages/asignaciones/AsignarPerfilesPage.jsx";
import UsuarioPerfilesPage from "./pages/asignaciones/UsuarioPerfilesPage.jsx";

function InnerApp() {
    // const navigate = useNavigate()
    //
    // useEffect(() => {
    //     const interval = setInterval(() => {
    //         const sessionUser = getSession()
    //         if (!sessionUser) {
    //             navigate('/virtual-dojo/frontend/login')
    //         }
    //     }, SESSION_DURATION) // Verifica cada 1 minuto
    //     return () => clearInterval(interval)
    // }, [])

    return (
        <>
            <Routes>
                <Route path="/" element={<LoginPage/>}/>
                <Route path="/login" element={<LoginPage/>}/>
                <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
                <Route path="/reset-password" element={<ResetPasswordPage/>}/>
                <Route path="/showcase" element={<FormShowcase/>}/>
                <Route path="/registro" element={<RegistroPropietarioPage />}/>
                <Route path="/mfa-setup" element={<MfaSetupPage />}/>
                <Route 
                    path="/select-context" 
                    element={
                        <ProtectedRoute>
                            <ContextSelectorPage/>
                        </ProtectedRoute>
                    }
                />
                <Route 
                    path="/dashboard" 
                    element={
                        <ProtectedRoute requireContext={true}>
                            <DashboardPage/>
                        </ProtectedRoute>
                    }
                >
                    {/* Default dashboard home page */}
                    <Route index element={<HomePage />} />
                    
                    {/* Perfiles routes */}
                    <Route path="perfiles" element={<PerfilesPage />} />
                    <Route path="perfiles/nuevo" element={<PerfilFormPage />} />
                    <Route path="perfiles/:id" element={<PerfilDetailPage />} />
                    <Route path="perfiles/:id/editar" element={<PerfilFormPage />} />
                    
                    {/* Usuarios */}
                    <Route path="usuarios" element={<UsuariosPage />} />
                    <Route path="usuarios/list" element={<UsuariosPage />} />
                    <Route path="usuarios/nuevo" element={<UsuarioCreatePage />} />
                    <Route path="usuarios/:id/editar" element={<UsuarioFormPage />} />

                    {/* Administradoras */}
                    <Route path="administradoras" element={<AdministradorasPage />} />
                    <Route path="administradoras/list" element={<AdministradorasPage />} />
                    <Route path="administradoras/nuevo" element={<AdministradoraFormPage />} />
                    <Route path="administradoras/:id/editar" element={<AdministradoraFormPage />} />
                    <Route path="administradoras/:id/usuarios" element={<AdministradoraUsuariosPage />} />

                    {/* Conjuntos */}
                    <Route path="conjuntos" element={<ConjuntosPage />} />
                    <Route path="conjuntos/list" element={<ConjuntosPage />} />
                    <Route path="conjuntos/nuevo" element={<ConjuntoFormPage />} />
                    <Route path="conjuntos/:id/editar" element={<ConjuntoFormPage />} />
                    <Route path="conjuntos/:id/usuarios" element={<ConjuntoUsuariosPage />} />

                    {/* Gestión de perfiles por contexto (administradora o conjunto) */}
                    <Route path=":contextType/:contextId/usuarios/:usuarioId/perfiles" element={<AsignarPerfilesPage />} />
                    
                    {/* Vista Global de Perfiles de Usuario */}
                    <Route path="usuarios/:usuarioId/perfiles" element={<UsuarioPerfilesPage />} />
                    
                    {/* Propietarios */}
                    <Route path="propietarios" element={<PropertiesPage />} />
                    <Route path="propietarios/list" element={<PropertiesPage />} />
                    <Route path="propietarios/asistido" element={<RegistroPropietarioPage asistido />} />

                    {/* Facturación */}
                    <Route path="tarifas" element={<TarifasPage />} />
                    <Route path="facturas" element={<FacturasPage />} />
                    <Route path="facturas/mias" element={<MisFacturasPage />} />
                    <Route path="facturas/:id" element={<FacturaDetallePage />} />
                    <Route path="gastos" element={<GastosPage />} />
                    <Route path="gastos/list" element={<GastosPage />} />
                    <Route path="panel-facturacion" element={<FacturacionPanelPage />} />
                    <Route path="mfa-setup" element={<MfaSetupPage />} />
                    <Route path="seguridad" element={<SecurityPage />} />
                    <Route path="propietario/:method" element={<PropertiesPage />} />

                    {/* Estructura del condominio */}
                    <Route path="zonas" element={<ZonasPage />} />
                    <Route path="zonas/list" element={<ZonasPage />} />
                    <Route path="ambitos" element={<AmbitosPage />} />
                    <Route path="ambitos/list" element={<AmbitosPage />} />

                    {/* Propiedades */}
                    <Route path="propiedades" element={<PropiedadesPage />} />
                    <Route path="propiedades/list" element={<PropiedadesPage />} />
                    <Route path="propiedades/nuevo" element={<PropiedadFormPage />} />
                    <Route path="propiedades/:id/editar" element={<PropiedadFormPage />} />
                    
                    {/* Generic route for controller/method pattern */}
                    <Route path=":controller/:method" element={<GenericPage />} />
                    
                    {/* Generic route for simple names */}
                    <Route path=":controller" element={<GenericPage />} />
                </Route>
            </Routes>
        </>
    )

}

function App() {
    return (
        <>
            <div className="App">
                <Router>
                    <AuthProvider>
                        <ToastContainer />
                        <InnerApp/>
                    </AuthProvider>
                </Router>
            </div>
        </>
    )
}

export default App
