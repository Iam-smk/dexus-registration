import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, LayoutDashboard, Sparkles, LogOut } from 'lucide-react';
import { DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { useAuth } from '../../hooks/useAuth';
import { EASE_CINEMATIC } from '../../animations/variants';

const NAV_ITEMS = [
  { id: 'hero', label: 'Home', hash: '#hero' },
  { id: 'events', label: 'Events', hash: '#events' },
  { id: 'register', label: 'Register', hash: '#register' },
  { id: 'about', label: 'About', hash: '#about' },
  { id: 'organizers', label: 'Committee', hash: '#organizers' },
];

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin, existingRegistration, logout } = useAuth();
  const [activeId, setActiveId] = useState('hero');
  const [hoveredId, setHoveredId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) {
      setActiveId('');
      return undefined;
    }

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (sections.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [isHome]);

  const handleNavClick = (item) => {
    setMobileOpen(false);
    if (isHome) {
      const target = document.getElementById(item.id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    navigate(`/${item.hash}`);
  };

  return (
    <motion.header
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.65, ease: EASE_CINEMATIC }}
      className={`no-print fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-cyan-400/15 bg-[#050b1d]/80 backdrop-blur-xl shadow-[0_10px_40px_rgba(1,3,9,0.7)]'
          : 'bg-gradient-to-b from-[#050b1d]/80 via-[#050b1d]/40 to-transparent'
      }`}
    >
      <nav
        className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-10 xl:px-14"
        aria-label="Primary Navigation"
      >
        {/* Brand */}
        <Link
          to="/"
          onClick={() => isHome && window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="group flex min-w-0 items-center gap-2.5 sm:gap-3 lg:gap-4"
        >
          <img
            src={DEPARTMENT_INFO.dexusLogoUrl}
            onError={(e) => {
              e.currentTarget.src = DEPARTMENT_INFO.dexusLogoFallbackUrl;
            }}
            alt="DEXUS 2K26"
            className="h-8 w-auto shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-10 lg:h-12"
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-display text-xs font-bold tracking-wider text-white sm:text-sm lg:text-base">
              {SYMPOSIUM_INFO.title}
            </div>
            <div className="hidden truncate text-[10px] font-medium tracking-widest text-[#9AD8F5] uppercase sm:block lg:text-[11px]">
              Dept. of Data Science · ANJAC
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden items-center gap-1 lg:flex xl:gap-3">
          {NAV_ITEMS.map((item) => {
            const isActive = isHome && activeId === item.id;
            const showUnderline = hoveredId ? hoveredId === item.id : isActive;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors lg:px-4 lg:text-[15px] ${
                  isActive ? 'text-[#40F0FF]' : 'text-slate-200 hover:text-white'
                }`}
              >
                {item.label}
                {showUnderline && (
                  <motion.span
                    layoutId="dexus-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-[#04D2FD] to-[#D946EF] shadow-[0_0_10px_#04D2FD]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-4 lg:flex">
          {user && (
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-1.5 text-xs font-semibold transition lg:text-sm ${
                  location.pathname === '/dashboard'
                    ? 'text-[#40F0FF]'
                    : 'text-emerald-300 hover:text-emerald-200'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                My Dashboard
              </Link>
            </motion.div>
          )}

          {user ? (
            <div className="flex items-center gap-2.5 pl-2 border-l border-white/10">
              <Link
                to="/dashboard"
                title={user.email}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#9AD8F5] transition hover:text-white lg:text-sm"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full ring-2 ring-[#04D2FD]/50 object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#04D2FD]/25 text-xs font-bold text-[#40F0FF]">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span className="max-w-[130px] truncate">
                  {isAdmin ? 'Admin' : user.displayName || user.email?.split('@')[0] || 'Participant'}
                </span>
              </Link>
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={logout}
                aria-label="Sign out"
                className="p-1.5 text-slate-400 transition hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </motion.button>
            </div>
          ) : (
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-5 py-2 text-xs font-bold tracking-wider text-white shadow-[0_0_24px_rgba(4,210,253,0.4)] transition hover:brightness-110 lg:text-sm"
              >
                <Sparkles className="h-3.5 w-3.5" />
                REGISTER NOW
              </Link>
            </motion.div>
          )}
        </div>

        {/* Mobile Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle Menu"
          className="relative z-50 inline-flex shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#0B1534]/80 p-2.5 text-white shadow-[0_0_14px_rgba(4,210,253,0.2)] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5 text-[#40F0FF]" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: EASE_CINEMATIC }}
            className="overflow-hidden border-t border-cyan-400/15 bg-[#050b1d]/95 backdrop-blur-2xl lg:hidden"
          >
            <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-4">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = isHome && activeId === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    onClick={() => handleNavClick(item)}
                    className={`flex items-center justify-between border-b border-white/5 px-2 py-3 text-left text-sm font-semibold transition ${
                      isActive
                        ? 'text-[#40F0FF]'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="h-2 w-2 rounded-full bg-[#04D2FD] shadow-[0_0_8px_#04D2FD]" />}
                  </motion.button>
                );
              })}

              <div className="my-2 border-t border-white/10" />

              <div className="flex flex-wrap gap-2">
                {user && (
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2.5 text-xs font-semibold text-emerald-200"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    My Dashboard
                  </Link>
                )}

                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-4 py-3 text-xs font-bold tracking-wider text-white"
                >
                  <Sparkles className="h-4 w-4" />
                  REGISTER FOR DEXUS 2K26
                </Link>

                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out ({user.email})
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
