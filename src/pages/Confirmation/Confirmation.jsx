import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock3,
  XCircle,
  Printer,
  Download,
  Ticket,
  ArrowLeft,
  Calendar,
  MapPin,
  Loader2,
  AlertCircle,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { fetchRegistrationById } from '../../firebase/firestore';
import { COLLEGE_INFO, DEPARTMENT_INFO, SYMPOSIUM_INFO } from '../../data/symposiumData';
import { scaleReveal } from '../../animations/variants';

function getPaymentBadge(status) {
  const s = (status || 'pending').toLowerCase();
  if (s === 'verified') {
    return {
      icon: CheckCircle2,
      cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
      label: 'Verified',
    };
  }
  if (s === 'rejected') {
    return {
      icon: XCircle,
      cls: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
      label: 'Rejected',
    };
  }
  return {
    icon: Clock3,
    cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    label: 'Pending Verification',
  };
}

export default function Confirmation() {
  const { registrationId } = useParams();
  const location = useLocation();
  const { user, userRegistrations, authLoading } = useAuth();
  const [record, setRecord] = useState(location.state?.registration || null);
  const [loading, setLoading] = useState(!location.state?.registration);

  useEffect(() => {
    if (location.state?.registration) {
      setRecord(location.state.registration);
      setLoading(false);
      return;
    }

    if (registrationId && userRegistrations?.length > 0) {
      const found = userRegistrations.find((r) => r.registrationId === registrationId);
      if (found) {
        setRecord(found);
        setLoading(false);
        return;
      }
    }

    if (!authLoading && user && registrationId) {
      fetchRegistrationById(registrationId)
        .then((reg) => setRecord(reg))
        .catch(() => setRecord(null))
        .finally(() => setLoading(false));
    } else if (!authLoading && user && userRegistrations?.length > 0) {
      setRecord(userRegistrations[0]);
      setLoading(false);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, location.state, registrationId, user, userRegistrations]);

  const handleDownloadSummary = () => {
    if (!record) return;
    const membersText = Array.isArray(record.members)
      ? record.members.map((m, i) => `  ${i + 1}. ${m.name} (${m.phone})`).join('\n')
      : `  1. ${record.participantName || record.userName} (${record.mobile || ''})`;

    const text = [
      '====================================================',
      'DEXUS 2K26 — OFFICIAL REGISTRATION CONFIRMATION PASS',
      `${DEPARTMENT_INFO.name} | ${COLLEGE_INFO.name}`,
      '====================================================',
      `Registration ID   : ${record.registrationId}`,
      `Account           : ${record.userName || record.participantName} (${record.userEmail || record.email})`,
      `College           : ${record.collegeName}`,
      `Department        : ${record.departmentName || record.department}`,
      `Event             : ${record.eventName}`,
      `Team Name         : ${record.teamName || 'Individual'}`,
      'Members:',
      membersText,
      `Total Amount      : ₹${record.totalAmount ?? record.registrationFee ?? 200}`,
      `Transaction ID    : ${record.transactionId}`,
      `Payment Status    : ${record.paymentStatus}`,
      `Registration Stat : ${record.registrationStatus}`,
      `Event Date        : ${SYMPOSIUM_INFO.posterDateDisplay}`,
      '----------------------------------------------------',
      'Mandatory: Bring College ID Card & HOD Bonafide Certificate.',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.registrationId || 'DEXUS-2K26'}-confirmation.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="relative z-10 flex min-h-[70vh] items-center justify-center pt-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#04D2FD]" />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="relative z-10 mx-auto max-w-2xl px-4 pb-20 pt-32 text-center">
        <div className="dexus-glass rounded-3xl p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-300" />
          <h1 className="mt-4 font-display text-2xl font-bold text-white">
            Registration Pass Not Found
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {registrationId
              ? `Sign in with the Google account linked to ${registrationId} to view your private registration pass.`
              : 'Sign in or complete registration first to view your confirmation pass.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-sm font-bold text-white"
            >
              Go to Registration
            </Link>
            <Link
              to="/dashboard"
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200"
            >
              My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const badge = getPaymentBadge(record.paymentStatus);
  const BadgeIcon = badge.icon;

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6 lg:pt-32">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:text-white lg:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Dashboard
        </Link>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 py-2.5 text-xs font-semibold text-[#40F0FF] transition hover:bg-cyan-400/20 lg:text-sm"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadSummary}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-white shadow-glow-cyan transition hover:brightness-110 lg:text-sm"
          >
            <Download className="h-4 w-4" />
            Download Pass Summary
          </button>
        </div>
      </div>

      {/* Confirmation Pass Card */}
      <motion.div
        variants={scaleReveal}
        initial="hidden"
        animate="visible"
        className="dexus-glass print-pass overflow-hidden rounded-3xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-400/20 bg-gradient-to-r from-[#04D2FD]/15 via-[#7C3AED]/15 to-[#D946EF]/15 p-6 sm:p-8 lg:p-10">
          <div className="flex items-center gap-4">
            <img
              src={DEPARTMENT_INFO.dexusLogoUrl}
              onError={(e) => {
                e.currentTarget.src = DEPARTMENT_INFO.dexusLogoFallbackUrl;
              }}
              alt="DEXUS 2K26"
              className="h-14 w-auto lg:h-16"
            />
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#40F0FF]">
                <Ticket className="h-3.5 w-3.5" />
                Official Symposium Pass
              </div>
              <h1 className="font-display text-2xl font-black text-white sm:text-3xl lg:text-4xl">
                {SYMPOSIUM_INFO.title}
              </h1>
              <p className="text-xs text-slate-300 lg:text-sm">
                {DEPARTMENT_INFO.name} · {COLLEGE_INFO.name}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-400/35 bg-[#070E23]/85 px-5 py-3 text-right">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Registration ID
            </div>
            <div className="font-mono text-xl font-black tracking-wider text-[#40F0FF] lg:text-2xl">
              {record.registrationId}
            </div>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#050b1d]/80 p-4 lg:p-5">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold lg:text-sm ${badge.cls}`}
              >
                <BadgeIcon className="h-4 w-4" />
                Payment: {badge.label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-400/10 px-4 py-1.5 text-xs font-bold capitalize text-[#9AD8F5] lg:text-sm">
                Registration: {record.registrationStatus || 'pending'}
              </span>
            </div>

            <div className="text-xs font-semibold text-emerald-300 lg:text-sm">
              Total Fee: ₹{record.totalAmount ?? record.registrationFee ?? 200} · Lunch Included
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-[#070E23]/75 p-5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Registered Event &amp; Team
              </div>
              <div className="mt-1 font-display text-lg font-bold text-white lg:text-xl">
                {record.eventName}
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-300 lg:text-sm">
                {record.teamName && <p>Team Name: <strong className="text-white">{record.teamName}</strong></p>}
                <p>Account: {record.userName || record.participantName} ({record.userEmail || record.email})</p>
                <p>Transaction ID: <span className="font-mono text-white">{record.transactionId}</span></p>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#070E23]/75 p-5">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Institution
              </div>
              <div className="mt-1 font-display text-base font-bold text-white lg:text-lg">
                {record.collegeName}
              </div>
              <div className="mt-2 space-y-1 text-xs text-slate-300 lg:text-sm">
                <p>Department: {record.departmentName || record.department}</p>
                <p>Participants: {record.participantCount || record.members?.length || 1}</p>
              </div>
            </div>
          </div>

          {/* Team Members */}
          <div className="rounded-2xl border border-white/10 bg-[#070E23]/75 p-5">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#40F0FF]">
              <Users className="h-4 w-4" />
              Team Members ({record.members?.length || 1})
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {(record.members || [{ name: record.participantName, phone: record.mobile }]).map((m, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-cyan-400/20 bg-cyan-400/5 px-4 py-2.5 text-xs lg:text-sm"
                >
                  <span className="font-bold text-white">{idx + 1}. {m.name}</span>
                  <span className="font-mono text-slate-300">{m.phone}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400 lg:text-sm">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#04D2FD]" />
              {SYMPOSIUM_INFO.posterDateDisplay} · Report before {SYMPOSIUM_INFO.onSpotCutoff}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#D946EF]" />
              {COLLEGE_INFO.name}, {COLLEGE_INFO.location}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
