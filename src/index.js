import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router';
import ReactDOM from 'react-dom/client';
import PortfolioList from './pages/PortfolioList';
import Portfolio from './pages/Portfolio';
import NewPortfolio from './pages/NewPortfolio';
import Register from './pages/Register';
import NavigationBar from './components/NavigationBar';
import Login from './pages/Login';
import AllTransactions from './pages/AllTransactions';
import Profile from './pages/Profile';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import SharedPortfolio from './pages/SharedPortfolio'
import Asset from './pages/Asset'
import Homepage from './pages/Homepage';
import Cookies from 'js-cookie';
import 'bootstrap/dist/css/bootstrap.css';
import PortafoglioTotaleView from './pages/PortafoglioTotaleView';
import World from './pages/World';



const ProtectedRoute = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const authToken = Cookies.get('authToken');
    if (!authToken) {
      navigate('/accedi');
    }
  }, [navigate]);

  return children;
};

const PublicRoute = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const authToken = Cookies.get('authToken');

    // Per le pagine di reset password permetto sempre l'accesso
    const currentPath = window.location.pathname;
    const isPasswordRelatedPage = currentPath.includes('password') ||
                                  currentPath.includes('__/auth');

    if (authToken && !isPasswordRelatedPage) {
      navigate('/portafogli');
    }
  }, [navigate]);

  return children;
};

// Componente per gestire il reindirizzamento dalla pagina Firebase
const FirebaseActionHandler = () => {
  const navigate = useNavigate();

  useEffect(() => {
    console.log('Firebase action handler - URL:', window.location.href);

    // Ottengo i parametri dalla URL
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');

    if (mode === 'resetPassword' && !params.get('oobCode')) {
      console.log('Reset password completato - reindirizzamento a /accedi');
      navigate('/accedi', { replace: true });
      return;
    }

    navigate(`/reset-password${window.location.search}`, { replace: true });
  }, [navigate]);

  return <div>Reindirizzamento in corso...</div>;
};
 
const App = () => {
  return (
    <>
      <NavigationBar />
      <Routes>
        {/* Homepage per utenti non autenticati */}
        <Route path="/" element={
          <PublicRoute>
            <Homepage />
          </PublicRoute>
        } />
        
        <Route path="/registrati" element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        } />
        <Route path="/accedi" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        <Route path="/forgot-password" element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        } />

        {/* Gestione delle rotte per il reset password */}
        <Route path="/reset-password" element={
          <PublicRoute>
            <ResetPassword />
          </PublicRoute>
        } />

        {/* Rotta per gestire tutte le azioni di Firebase Authentication */}
        <Route path="/__/auth/action" element={<FirebaseActionHandler />} />

        {/* Cattura qualsiasi URL che inizia con __/auth/ */}
        <Route path="/__/auth/*" element={<FirebaseActionHandler />} />

        <Route
          path="/profilo"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route path="/shared/:sharedID" element={<SharedPortfolio />} />
        <Route path="/asset" element={<Asset />} />
        <Route path="/world" element={<World />} />

          <Route
      path="/portafoglio-totale"
      element={
        <ProtectedRoute>
          <PortafoglioTotaleView />
        </ProtectedRoute>
      }
    />


        <Route 
          path="/portafogli/*"
          element={
            <ProtectedRoute>
              <Routes>
                <Route path="/" element={<PortfolioList />} />
                <Route path=":portfolioID" element={<Portfolio />} />
                <Route path="new" element={<NewPortfolio />} />
              </Routes>
            </ProtectedRoute>
          }
        />
        <Route
          path="/transazioni"
          element={
            <ProtectedRoute>
              <AllTransactions />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Router>
    <App />
  </Router>
);