import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  Clock3,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Building2,
  GraduationCap,
  CreditCard,
  Copy,
  Check,
  Layers,
  Table2,
} from 'lucide-react';
import { verifyOrRejectPayment, setRegistrationStatus } from '../../../services/adminService';
import { PAYMENT_STATUSES, REGISTRATION_STATUSES } from '../../../data/symposiumData';
import { modalBackdrop, modalDialog } from '../../../animations/variants';

const PAGE_SIZE = 20;

export default function AdminRegistrations({
  registrations,
  colleges,
  departments,
  events,
  adminUid,
  onRefresh,
}) {
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' | 'table'
  const [searchQuery, setSearchQuery] = useState('');
  const [txFilter, setTxFilter] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [regStatusFilter, setRegStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [activeReg, setActiveReg] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmingRowId, setConfirmingRowId] = useState(null);
  const [confirmingTxGroup, setConfirmingTxGroup] = useState(null);
  const [copiedTx, setCopiedTx] = useState(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const txQ = txFilter.trim().toLowerCase();
    return registrations.filter((r) => {
      const membersMatch =
        Array.isArray(r.members) &&
        r.members.some(
          (m) =>
            m.name?.toLowerCase().includes(q) ||
            m.phone?.toLowerCase().includes(q)
        );
      const matchesSearch =
        !q ||
        r.registrationId?.toLowerCase().includes(q) ||
        r.userName?.toLowerCase().includes(q) ||
        r.collegeName?.toLowerCase().includes(q) ||
        r.transactionId?.toLowerCase().includes(q) ||
        membersMatch;

      const matchesTx = !txQ || r.transactionId?.toLowerCase().includes(txQ);
      const matchesCollege = collegeFilter === 'ALL' || r.collegeId === collegeFilter;
      const matchesDept = deptFilter === 'ALL' || r.departmentId === deptFilter;
      const matchesEvent = eventFilter === 'ALL' || r.eventId === eventFilter;
      const matchesPay =
        paymentFilter === 'ALL' || (r.paymentStatus || 'pending').toLowerCase() === paymentFilter;
      const matchesReg =
        regStatusFilter === 'ALL' ||
        (r.registrationStatus || 'pending').toLowerCase() === regStatusFilter;

      return (
        matchesSearch &&
        matchesTx &&
        matchesCollege &&
        matchesDept &&
        matchesEvent &&
        matchesPay &&
        matchesReg
      );
    });
  }, [
    registrations,
    searchQuery,
    txFilter,
    collegeFilter,
    deptFilter,
    eventFilter,
    paymentFilter,
    regStatusFilter,
  ]);

  // Group by College -> Department -> Transaction ID
  const groupedHierarchy = useMemo(() => {
    const collegeMap = new Map();
    filtered.forEach((r) => {
      const colKey = r.collegeName || 'Unknown College';
      if (!collegeMap.has(colKey)) {
        collegeMap.set(colKey, {
          collegeName: colKey,
          totalAmount: 0,
          count: 0,
          departments: new Map(),
        });
      }
      const colGroup = collegeMap.get(colKey);
      colGroup.count += 1;
      colGroup.totalAmount += Number(r.totalAmount ?? r.registrationFee ?? 0);

      const deptKey = r.departmentName || r.department || 'General';
      if (!colGroup.departments.has(deptKey)) {
        colGroup.departments.set(deptKey, {
          departmentName: deptKey,
          count: 0,
          transactions: new Map(),
        });
      }
      const deptGroup = colGroup.departments.get(deptKey);
      deptGroup.count += 1;

      const txKey = r.transactionId || 'NO-TX-ID';
      if (!deptGroup.transactions.has(txKey)) {
        deptGroup.transactions.set(txKey, {
          transactionId: txKey,
          totalAmount: 0,
          items: [],
        });
      }
      const txGroup = deptGroup.transactions.get(txKey);
      txGroup.totalAmount += Number(r.totalAmount ?? r.registrationFee ?? 0);
      txGroup.items.push(r);
    });

    return Array.from(collegeMap.values())
      .sort((a, b) => a.collegeName.localeCompare(b.collegeName))
      .map((col) => ({
        ...col,
        departments: Array.from(col.departments.values())
          .sort((a, b) => a.departmentName.localeCompare(b.departmentName))
          .map((dept) => ({
            ...dept,
            transactions: Array.from(dept.transactions.values()),
          })),
      }));
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopyTx = (tx) => {
    if (!tx) return;
    navigator.clipboard?.writeText(tx);
    setCopiedTx(tx);
    setTimeout(() => setCopiedTx(null), 1600);
  };

  const handleQuickConfirmPayment = async (reg) => {
    setConfirmingRowId(reg.id);
    try {
      await verifyOrRejectPayment({
        registrationDocId: reg.id,
        paymentStatus: 'verified',
        registrationStatus: 'confirmed',
        adminUid,
        remarks: reg.adminRemarks || 'Confirmed by admin',
      });
      await onRefresh();
    } finally {
      setConfirmingRowId(null);
    }
  };

  const handleConfirmAllInTx = async (txGroupKey, items) => {
    setConfirmingTxGroup(txGroupKey);
    try {
      const pendingItems = items.filter((r) => r.paymentStatus !== 'verified');
      await Promise.all(
        pendingItems.map((reg) =>
          verifyOrRejectPayment({
            registrationDocId: reg.id,
            paymentStatus: 'verified',
            registrationStatus: 'confirmed',
            adminUid,
            remarks: reg.adminRemarks || 'Confirmed by admin',
          })
        )
      );
      await onRefresh();
    } finally {
      setConfirmingTxGroup(null);
    }
  };

  const handleVerifyPayment = async (paymentStatus) => {
    if (!activeReg) return;
    setActionBusy(true);
    try {
      await verifyOrRejectPayment({
        registrationDocId: activeReg.id,
        paymentStatus,
        adminUid,
        remarks,
      });
      await onRefresh();
      setActiveReg(null);
      setRemarks('');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusChange = async (registrationStatus) => {
    if (!activeReg) return;
    setActionBusy(true);
    try {
      await setRegistrationStatus({
        registrationDocId: activeReg.id,
        registrationStatus,
        adminUid,
        remarks,
      });
      await onRefresh();
      setActiveReg(null);
      setRemarks('');
    } finally {
      setActionBusy(false);
    }
  };

  const renderTableRows = (rows) =>
    rows.map((r) => (
      <tr key={r.id} className="hover:bg-white/[0.03]">
        <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-[#40F0FF]">
          {r.registrationId}
        </td>
        <td className="px-4 py-3 font-semibold text-white">{r.eventName}</td>
        <td className="px-4 py-3">
          <div className="space-y-0.5 text-xs">
            {(r.members || [{ name: r.userName, phone: '' }]).map((m, idx) => (
              <div key={idx} className="text-slate-200">
                <span className="font-medium text-white">{m.name}</span>
                {m.phone && <span className="ml-1.5 font-mono text-slate-400">({m.phone})</span>}
              </div>
            ))}
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="text-slate-200">{r.collegeName}</div>
          <div className="text-[11px] text-slate-400">{r.departmentName}</div>
        </td>
        <td className="whitespace-nowrap px-4 py-3">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-[#050b1d] px-2.5 py-1 font-mono text-xs font-bold text-[#40F0FF]">
            <span>{r.transactionId || '—'}</span>
            {r.transactionId && (
              <button
                type="button"
                onClick={() => handleCopyTx(r.transactionId)}
                className="text-slate-400 hover:text-white"
                title="Copy Transaction ID"
              >
                {copiedTx === r.transactionId ? (
                  <Check className="h-3 w-3 text-emerald-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
        </td>
        <td className="whitespace-nowrap px-4 py-3 font-bold text-emerald-300">
          ₹{r.totalAmount ?? r.registrationFee ?? 0}
        </td>
        <td className="whitespace-nowrap px-4 py-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
              r.paymentStatus === 'verified'
                ? 'bg-emerald-500/20 text-emerald-300'
                : r.paymentStatus === 'rejected'
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {r.paymentStatus === 'verified' ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : r.paymentStatus === 'rejected' ? (
              <XCircle className="h-3 w-3" />
            ) : (
              <Clock3 className="h-3 w-3" />
            )}
            {r.paymentStatus === 'verified' ? 'confirmed' : r.paymentStatus || 'pending'}
          </span>
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-right">
          <div className="inline-flex items-center gap-2">
            {r.paymentStatus !== 'verified' && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                disabled={confirmingRowId === r.id}
                onClick={() => handleQuickConfirmPayment(r)}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {confirmingRowId === r.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Confirm
              </motion.button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveReg(r);
                setRemarks(r.adminRemarks || '');
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-3 py-1.5 text-xs font-bold text-[#40F0FF] hover:bg-cyan-400/20"
            >
              <Eye className="h-3.5 w-3.5" />
              Review
            </button>
          </div>
        </td>
      </tr>
    ));

  return (
    <div className="w-full space-y-5">
      {/* Search, Transaction ID Filter & View Switcher */}
      <div className="dexus-glass w-full rounded-3xl p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search student, reg ID, college..."
              className="dexus-input pl-10 text-xs"
            />
          </div>

          <div className="relative">
            <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#40F0FF]" />
            <input
              type="text"
              value={txFilter}
              onChange={(e) => {
                setTxFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by Transaction ID..."
              className="dexus-input pl-10 font-mono text-xs"
            />
          </div>

          <select
            value={collegeFilter}
            onChange={(e) => {
              setCollegeFilter(e.target.value);
              setDeptFilter('ALL');
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Colleges</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Departments</option>
            {departments
              .filter((d) => collegeFilter === 'ALL' || d.collegeId === collegeFilter)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>

          <select
            value={eventFilter}
            onChange={(e) => {
              setEventFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs"
          >
            <option value="ALL">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="dexus-input text-xs capitalize"
          >
            <option value="ALL">All Payments</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s} className="capitalize">
                {s === 'verified' ? 'confirmed' : s}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-slate-400">
          <span>
            Showing <strong className="text-white">{filtered.length}</strong> registration(s) across{' '}
            <strong className="text-[#40F0FF]">{groupedHierarchy.length}</strong> college(s)
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span>Status:</span>
              <select
                value={regStatusFilter}
                onChange={(e) => {
                  setRegStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-white/15 bg-[#050b1d] px-2.5 py-1 text-xs capitalize text-white"
              >
                <option value="ALL">All</option>
                {REGISTRATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-xl border border-white/15 bg-[#050b1d] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                  viewMode === 'grouped'
                    ? 'bg-gradient-to-r from-[#04D2FD] to-[#D946EF] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Grouped
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-r from-[#04D2FD] to-[#D946EF] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Flat Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* GROUPED VIEW: COLLEGE -> DEPARTMENT -> TRANSACTION ID                 */}
      {/* ===================================================================== */}
      {viewMode === 'grouped' ? (
        <div className="space-y-6">
          {groupedHierarchy.length === 0 ? (
            <div className="dexus-glass rounded-3xl p-10 text-center text-sm text-slate-400">
              No registrations match the current filters.
            </div>
          ) : (
            groupedHierarchy.map((col) => (
              <motion.div
                key={col.collegeName}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="dexus-glass w-full overflow-hidden rounded-3xl"
              >
                {/* Level 1: College Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-400/20 bg-gradient-to-r from-[#04D2FD]/15 via-[#0B1534] to-[#D946EF]/10 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-[#04D2FD]" />
                    <div>
                      <div className="font-display text-base font-black text-white sm:text-lg">
                        {col.collegeName}
                      </div>
                      <div className="text-xs text-slate-300">
                        {col.departments.length} department(s) · {col.count} registration(s)
                      </div>
                    </div>
                  </div>
                  <div className="font-display text-lg font-black text-emerald-300">
                    ₹{col.totalAmount}
                  </div>
                </div>

                {/* Level 2: Departments */}
                <div className="divide-y divide-white/10">
                  {col.departments.map((dept) => (
                    <div key={dept.departmentName} className="p-4 sm:p-6">
                      <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#D946EF]">
                        <GraduationCap className="h-4 w-4" />
                        <span>{dept.departmentName}</span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                          {dept.count}
                        </span>
                      </div>

                      {/* Level 3: Transaction IDs */}
                      <div className="space-y-4">
                        {dept.transactions.map((tx) => {
                          const txGroupKey = `${col.collegeName}-${dept.departmentName}-${tx.transactionId}`;
                          const hasPending = tx.items.some((i) => i.paymentStatus !== 'verified');
                          return (
                            <div
                              key={txGroupKey}
                              className="overflow-hidden rounded-2xl border border-white/10 bg-[#050b1d]/75"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070E23]/90 px-4 py-3">
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                                    Transaction ID:
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 font-mono text-xs font-bold text-[#40F0FF]">
                                    {tx.transactionId}
                                    <button
                                      type="button"
                                      onClick={() => handleCopyTx(tx.transactionId)}
                                      className="text-slate-300 hover:text-white"
                                      title="Copy Transaction ID"
                                    >
                                      {copiedTx === tx.transactionId ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </span>
                                  <span className="text-xs font-semibold text-emerald-300">
                                    Batch Total: ₹{tx.totalAmount}
                                  </span>
                                </div>

                                {hasPending && (
                                  <motion.button
                                    type="button"
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    disabled={confirmingTxGroup === txGroupKey}
                                    onClick={() => handleConfirmAllInTx(txGroupKey, tx.items)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                                  >
                                    {confirmingTxGroup === txGroupKey ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                    )}
                                    Confirm Payment
                                  </motion.button>
                                )}
                              </div>

                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs lg:text-sm">
                                  <thead className="border-b border-white/5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                    <tr>
                                      <th className="px-4 py-2.5">Reg ID</th>
                                      <th className="px-4 py-2.5">Event</th>
                                      <th className="px-4 py-2.5">Participants &amp; Phones</th>
                                      <th className="px-4 py-2.5">College &amp; Dept</th>
                                      <th className="px-4 py-2.5">Transaction ID</th>
                                      <th className="px-4 py-2.5">Amount</th>
                                      <th className="px-4 py-2.5">Payment</th>
                                      <th className="px-4 py-2.5 text-right">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-white/5">
                                    {renderTableRows(tx.items)}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : (
        /* ===================================================================== */
        /* FLAT FULL-WIDTH TABLE VIEW                                            */
        /* ===================================================================== */
        <div className="dexus-glass w-full overflow-hidden rounded-3xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs lg:text-sm">
              <thead className="border-b border-white/10 bg-[#050b1d]/80 font-mono text-[11px] uppercase tracking-wider text-[#9AD8F5]">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Participants &amp; Phones</th>
                  <th className="px-4 py-3">College &amp; Dept</th>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      No registrations match the current filters.
                    </td>
                  </tr>
                ) : (
                  renderTableRows(paginated)
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 px-5 py-3 text-xs text-slate-300">
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Review & Verification Modal */}
      <AnimatePresence>
        {activeReg && (
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={() => !actionBusy && setActiveReg(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#010309]/85 p-4 backdrop-blur-md"
          >
            <motion.div
              variants={modalDialog}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="dexus-glass relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8"
            >
              <button
                type="button"
                onClick={() => setActiveReg(null)}
                className="absolute right-4 top-4 rounded-full border border-white/15 bg-white/5 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="font-mono text-xs text-[#40F0FF]">{activeReg.registrationId}</div>
              <h3 className="mt-1 font-display text-2xl font-black text-white">
                {activeReg.eventName}
              </h3>
              <p className="text-xs text-slate-300">
                {activeReg.collegeName} · {activeReg.departmentName}
              </p>

              <div className="mt-5 grid gap-3 rounded-2xl border border-white/10 bg-[#050b1d]/80 p-4 text-xs sm:grid-cols-2">
                <p><span className="text-slate-400">Account:</span> {activeReg.userEmail}</p>
                <p><span className="text-slate-400">Amount:</span> <strong className="text-emerald-300">₹{activeReg.totalAmount ?? activeReg.registrationFee}</strong></p>
                <p className="sm:col-span-2"><span className="text-slate-400">Transaction ID:</span> <span className="font-mono font-bold text-[#40F0FF]">{activeReg.transactionId}</span></p>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-[#050b1d]/80 p-4">
                <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#9AD8F5]">
                  Participants ({activeReg.members?.length || 0})
                </div>
                <div className="space-y-1.5 text-xs">
                  {(activeReg.members || []).map((m, i) => (
                    <div key={i} className="flex justify-between text-slate-200">
                      <span className="font-semibold text-white">{i + 1}. {m.name}</span>
                      <span className="font-mono text-slate-400">{m.phone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label className="dexus-label">Admin Remarks (Optional)</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="e.g., UTR verified in bank statement"
                  className="dexus-input text-xs"
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleVerifyPayment('verified')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Payment
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleVerifyPayment('rejected')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject Payment
                </button>

                <select
                  value={activeReg.registrationStatus || 'pending'}
                  disabled={actionBusy}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="ml-auto rounded-xl border border-white/15 bg-[#050b1d] px-3 py-2 text-xs font-semibold capitalize text-white"
                >
                  {REGISTRATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Set Status: {s}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
