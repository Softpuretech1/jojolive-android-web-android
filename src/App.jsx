import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { useEffect, useState } from "react";
import { logPageView, initializeFirebase } from "./services/firebase";
import { loginToChamet } from "./services/chametApi";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard"; 
import Profile from "./pages/Profile";
import Plans from "./pages/Plans";
import EditProfile from "./pages/EditProfile";
import TalktimeHistory from "./pages/TalktimeHistory";
import ProfileDetail from "./pages/ProfileDetail";
import CallingScreen from "./pages/CallingScreen";
import VideoPlayer from "./pages/VideoPlayer";
import Settings from "./pages/Settings";
import BottomNavigation from "./components/BottomNavigation";
import PermissionsManager from "./components/PermissionsManager";
import InstallPrompt from "./components/InstallPrompt";
import { getDeviceUUID } from "./utils/uuid";
import Payment from './pages/Payment';
import { logUserAction, logCallEvent } from './services/firebase';

// Get client ID from environment variable
const GOOGLE_CLIENT_ID = "351334401467-8u9kqs68i3ks8dnbib0ud0nsr3lf0vr2.apps.googleusercontent.com";

function App() {
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [showPermissions, setShowPermissions] = useState(false);
  const [deviceUUID, setDeviceUUID] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Initialize Chamet login
    const initChamet = async () => {
      try {
        await loginToChamet();
      } catch (error) {
        console.error('Failed to initialize Chamet:', error);
      }
    };

    initChamet();

    // Check for token in URL
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    
    if (token) {
      // Store token in localStorage
      localStorage.setItem('userToken', token);
      // Navigate to dashboard without the token in URL
      navigate('/dashboard', { replace: true });
    }
  }, [location, navigate]);

  useEffect(() => {
    // Initialize Firebase
    initializeFirebase();
    
    // Track page views
    const handleRouteChange = () => {
      const pageName = window.location.pathname;
      logPageView(pageName);
    };

    // Log initial page view
    handleRouteChange();

    // Add listener for route changes
    window.addEventListener('popstate', handleRouteChange);

    // Track custom events
    logUserAction('button_click', { button_name: 'Install' });

    // Track call events
    logCallEvent('call_started', 0, 'user123');

    return () => {
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  useEffect(() => {
    const hasRequestedPermissions = localStorage.getItem('permissionsRequested');
    
    const uuid = getDeviceUUID();
    setDeviceUUID(uuid);
    console.log('Device UUID:', uuid);
  }, []);

  const handlePermissionsGranted = () => {
    localStorage.setItem('permissionsRequested', 'true');
    setPermissionsGranted(true);
    setShowPermissions(false);
  };

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      {showPermissions && (
        <PermissionsManager onPermissionsGranted={handlePermissionsGranted} />
      )}
      
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/LoginPage" element={<LoginPage />} />
        <Route path="/dashboard" element={<MainLayout><Dashboard /></MainLayout>} />
        <Route path="/profile" element={<MainLayout><Profile /></MainLayout>} />
        <Route path="/plans" element={<MainLayout><Plans /></MainLayout>} />
        <Route path="/editprofile" element={<MainLayout><EditProfile /></MainLayout>} />
        <Route path="/talktimehistory" element={<MainLayout><TalktimeHistory /></MainLayout>} />
        <Route path="/profiledetail" element={<MainLayout><ProfileDetail /></MainLayout>} />
        <Route path="/calling" element={<CallingScreen />} />
        <Route path="/video-player" element={<VideoPlayer />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/LoginPage" replace />} />
      </Routes>
      
      <InstallPrompt />
    </GoogleOAuthProvider>
  );
}

const MainLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col">
    <div className="flex-grow">{children}</div>
    <BottomNavigation />
  </div>
);

export default App;