import { lazy, Suspense, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './hooks/useAuth';
import AnimatedBackground from './components/AnimatedBackground/AnimatedBackground';
import Loader from './components/Loader/Loader';
import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import BrochurePreviewModal from './components/BrochurePreviewModal/BrochurePreviewModal';
import Home from './pages/Home/Home';
import Register from './pages/Register/Register';

const EventDetails = lazy(() => import('./pages/EventDetails/EventDetails'));
const Confirmation = lazy(() => import('./pages/Confirmation/Confirmation'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Admin = lazy(() => import('./pages/Admin/Admin'));

function ScrollToHashOrTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const t = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center pt-28">
      <Loader2 className="h-8 w-8 animate-spin text-[#04D2FD]" />
    </div>
  );
}

function AppShell() {
  const location = useLocation();
  const [brochurePage, setBrochurePage] = useState(null);
  const [loaderFinished, setLoaderFinished] = useState(false);
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070E23] text-slate-50">
      {!isAdminRoute && <Loader onComplete={() => setLoaderFinished(true)} />}
      <AnimatedBackground />
      <ScrollToHashOrTop />
      {!isAdminRoute && <Navbar />}

      <main className={`transition-opacity duration-500 ${loaderFinished || isAdminRoute ? 'opacity-100' : 'opacity-0'}`}>
        <Suspense fallback={<RouteFallback />}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Routes location={location}>
              <Route path="/" element={<Home onOpenBrochure={setBrochurePage} loaderFinished={loaderFinished} />} />
              <Route path="/events/:eventId" element={<EventDetails />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/confirmation" element={<Confirmation />} />
              <Route path="/confirmation/:registrationId" element={<Confirmation />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<Home onOpenBrochure={setBrochurePage} loaderFinished={loaderFinished} />} />
            </Routes>
          </motion.div>
        </Suspense>
      </main>

      {!isAdminRoute && <Footer onOpenBrochure={setBrochurePage} />}

      <BrochurePreviewModal
        page={brochurePage}
        onChangePage={setBrochurePage}
        onClose={() => setBrochurePage(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
