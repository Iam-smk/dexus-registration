import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Ticket,
  Plus,
  CheckCircle2,
  Clock3,
  XCircle,
  Users,
  Building2,
  GraduationCap,
  CreditCard,
  Loader2,
  LogOut,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Compass,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useEvents } from '../../hooks/useEvents';
import { getFriendlyAuthError } from '../../firebase/auth';
import { fadeUp, staggerContainer, cardItem } from '../../animations/variants';

function StatusBadge({ type, status }) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'verified' || s === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold capitalize text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {type}: {s}
      </span>
    );
  }
  if (s === 'rejected' || s === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[11px] font-bold capitalize text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        {type}: {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-bold capitalize text-amber-300">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-300" />
      </span>
      {type}: {s}
    </span>
  );
}

export default function Dashboard() {
  const {
    user,
    authLoading,
    userRegistrations,
    signInWithGoogle,
    logout,
  } = useAuth();
  const { events } = useEvents();

  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const activeRegs = (userRegistrations || []).filter(
    (r) => r.registrationStatus !== 'cancelled'
  );
  const activeEventIds = new Set(activeRegs.map((r) => r.eventId));
  const remainingEvents = events.filter(
    (ev) => ev.registrationOpen !== false && !activeEventIds.has(ev.id)
  );

  const verifiedCount = activeRegs.filter((r) => r.paymentStatus === 'verified').length;
  const pendingCount = activeRegs.filter((r) => (r.paymentStatus || 'pending') === 'pending').length;

  const handleCopyId = (id) => {
    navigator.clipboard?.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleLogin = async () => {
    setLoginBusy(true);
    setLoginError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setLoginError(getFriendlyAuthError(err));
    } finally {
      setLoginBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="dexus-container relative z-10 space-y-6 pb-20 pt-28 lg:pt-32">
        <div className="h-28 animate-pulse rounded-3xl bg-white/10" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/10" />
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl bg-white/10" />
          <div className="h-64 animate-pulse rounded-3xl bg-white/10" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="dexus-container relative z-10 pb-20 pt-32">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-lg py-10 text-center"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#04D2FD]/40 bg-[#04D2FD]/10 text-[#04D2FD] shadow-[0_0_30px_rgba(4,210,253,0.25)]"
          >
            <Ticket className="h-8 w-8" />
          </motion.div>
          <h1 className="mt-5 font-display text-2xl font-black text-white sm:text-3xl">
            Participant Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Sign in with your Google account to view your DEXUS 2K26 registrations, passes, and payment status.
          </p>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleLogin}
            disabled={loginBusy}
            className="mt-6 inline-flex items-center justify-center gap-3 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-slate-100 disabled:opacity-60"
          >
            {loginBusy && <Loader2 className="h-4 w-4 animate-spin" />}
            Continue with Google
          </motion.button>
          {loginError && (
            <p className="mt-4 text-xs text-rose-300">{loginError}</p>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="dexus-container relative z-10 pb-24 pt-24 sm:pt-28 lg:pt-32">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none fixed left-0 top-24 h-72 w-72 rounded-full bg-[#04D2FD]/10 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-10 right-0 h-80 w-80 rounded-full bg-[#D946EF]/10 blur-[130px]" />

      {/* Open Profile Header */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="visible"
        className="flex flex-col justify-between gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-center"
      >
        <div className="flex items-center gap-4">
          <div className="relative">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Participant'}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover ring-2 ring-[#04D2FD] ring-offset-2 ring-offset-[#070E23] sm:h-16 sm:w-16"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#04D2FD]/20 font-display text-xl font-bold text-[#40F0FF] ring-2 ring-[#04D2FD] sm:h-16 sm:w-16">
                {(user.displayName || user.email || 'U')[0].toUpperCase()}
              </div>
            )}
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#070E23] bg-emerald-400" />
          </div>
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#40F0FF] sm:text-xs">
              Participant Portal
            </span>
            <h1 className="truncate font-display text-xl font-black text-white sm:text-2xl lg:text-3xl">
              {user.displayName || 'Participant'}
            </h1>
            <p className="truncate text-xs text-slate-400 sm:text-sm">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {remainingEvents.length > 0 && (
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_24px_rgba(4,210,253,0.35)] transition hover:brightness-110 sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                Add Event ({remainingEvents.length} left)
              </Link>
            </motion.div>
          )}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-rose-400/40 hover:text-rose-200 sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </motion.button>
        </div>
      </motion.div>

      {/* Animated KPI Stats Strip */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="my-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4"
      >
        {[
          {
            label: 'My Events',
            value: activeRegs.length,
            color: 'text-white',
            accent: 'border-[#04D2FD]/40',
          },
          {
            label: 'Verified Passes',
            value: verifiedCount,
            color: 'text-emerald-300',
            accent: 'border-emerald-400/40',
          },
          {
            label: 'Pending Verification',
            value: pendingCount,
            color: 'text-amber-300',
            accent: 'border-amber-400/40',
          },
          {
            label: 'Events Remaining',
            value: remainingEvents.length,
            color: 'text-[#40F0FF]',
            accent: 'border-[#D946EF]/40',
          },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            variants={cardItem}
            whileHover={{ y: -3 }}
            className={`border-l-2 ${stat.accent} pl-4 py-1`}
          >
            <div className={`font-display text-2xl font-black sm:text-3xl lg:text-4xl ${stat.color}`}>
              {String(stat.value).padStart(2, '0')}
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-slate-400 sm:text-xs">
              {stat.label}
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* My Registrations Section */}
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-white sm:text-xl lg:text-2xl">
          Registered Events ({userRegistrations.length})
        </h2>
        <Link
          to="/#events"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#40F0FF] hover:underline sm:text-sm"
        >
          <Compass className="h-4 w-4" />
          Browse All Events
        </Link>
      </div>

      {userRegistrations.length === 0 ? (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="rounded-3xl border border-dashed border-cyan-400/30 bg-[#050b1d]/60 p-8 text-center sm:p-12"
        >
          <Sparkles className="mx-auto h-10 w-10 text-[#04D2FD]" />
          <h3 className="mt-4 font-display text-xl font-bold text-white">
            No Registrations Yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-xs text-slate-300 sm:text-sm">
            You haven&apos;t registered for any DEXUS 2K26 events yet. Select one or multiple events and get your pass in minutes.
          </p>
          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="mt-6 inline-block">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#04D2FD] via-[#7C3AED] to-[#D946EF] px-7 py-3 text-sm font-bold text-white shadow-glow-cyan"
            >
              <Plus className="h-4 w-4" />
              Register Now
            </Link>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid gap-6 md:grid-cols-2"
        >
          {userRegistrations.map((reg) => (
            <motion.article
              key={reg.id}
              variants={cardItem}
              whileHover={{ y: -5 }}
              className="dexus-glass group flex flex-col justify-between rounded-3xl p-5 transition-shadow hover:shadow-[0_0_32px_rgba(4,210,253,0.18)] sm:p-7"
            >
              <div>
                {/* Top Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#40F0FF]">
                        {reg.registrationId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyId(reg.registrationId)}
                        className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        title="Copy Registration ID"
                      >
                        {copiedId === reg.registrationId ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-black text-white sm:text-xl">
                      {reg.eventName}
                    </h3>
                    <span className="text-xs text-slate-400">
                      {reg.eventCategory || 'Technical'} Event
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 sm:flex-col sm:items-end">
                    <StatusBadge type="Payment" status={reg.paymentStatus} />
                    <StatusBadge type="Status" status={reg.registrationStatus} />
                  </div>
                </div>

                {/* Institution & Payment Meta */}
                <div className="mt-4 grid gap-2.5 text-xs text-slate-300 sm:grid-cols-2 sm:text-sm">
                  <div className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#04D2FD]" />
                    <span className="line-clamp-2">{reg.collegeName}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#D946EF]" />
                    <span>{reg.departmentName || reg.department}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>{reg.participantCount || reg.members?.length || 1} Participant(s)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>
                      ₹{reg.totalAmount ?? reg.registrationFee ?? 200} ·{' '}
                      <span className="font-mono text-xs text-white">{reg.transactionId}</span>
                    </span>
                  </div>
                </div>

                {/* Open Participants List (No Nested Box) */}
                {Array.isArray(reg.members) && reg.members.length > 0 && (
                  <div className="mt-4 border-t border-white/10 pt-3.5">
                    <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Participants
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {reg.members.map((m, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs text-slate-200 sm:justify-start sm:gap-2">
                          <span className="font-semibold text-white">{idx + 1}. {m.name}</span>
                          <span className="font-mono text-slate-400">{m.phone}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reg.adminRemarks && (
                  <div className="mt-3 border-l-2 border-amber-400 pl-3 text-xs text-amber-200">
                    <strong>Organizer Note:</strong> {reg.adminRemarks}
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  Registration Locked
                </span>
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}

      {/* Remaining Available Events Strip */}
      {remainingEvents.length > 0 && (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-14 border-t border-white/10 pt-10"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#D946EF]">
                More Arenas Open
              </span>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Add Another Event ({remainingEvents.length} Available)
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#40F0FF] hover:underline sm:text-sm"
            >
              Select Multiple
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {remainingEvents.map((ev) => (
              <motion.div
                key={ev.id}
                whileHover={{ y: -4 }}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#050b1d]/75 p-4 transition hover:border-cyan-400/40"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#40F0FF]">
                    {ev.category}
                  </span>
                  <div className="truncate font-display text-sm font-bold text-white sm:text-base">
                    {ev.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    ₹{ev.registrationFee} · {ev.teamBased ? `${ev.minMembers}–${ev.maxMembers} members` : 'Individual'}
                  </div>
                </div>
                <Link
                  to={`/register?event=${ev.id}`}
                  className="shrink-0 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-bold text-[#40F0FF] transition hover:bg-cyan-400/20"
                >
                  Add +
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
