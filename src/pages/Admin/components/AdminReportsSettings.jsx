import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Settings, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { exportRegistrationsCsv, exportRegistrationsExcel } from '../../../utils/csvExport';
import { updatePaymentSettingsAdmin } from '../../../services/adminService';
import { invalidateSettingsCache } from '../../../hooks/useEvents';

export function AdminReports({ registrations, colleges, departments, events }) {
  const [reportType, setReportType] = useState('overall');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');

  const filtered = useMemo(() => {
    return registrations.filter((r) => {
      if (collegeFilter !== 'ALL' && r.collegeId !== collegeFilter) return false;
      if (deptFilter !== 'ALL' && r.departmentId !== deptFilter) return false;
      if (eventFilter !== 'ALL' && r.eventId !== eventFilter) return false;
      if (paymentFilter !== 'ALL' && (r.paymentStatus || 'pending') !== paymentFilter) return false;
      return true;
    });
  }, [registrations, collegeFilter, deptFilter, eventFilter, paymentFilter]);

  const exportMode = reportType === 'participants' || reportType === 'college' || reportType === 'department'
    ? 'participants'
    : 'overall';

  return (
    <div className="space-y-6">
      <div className="dexus-glass rounded-3xl p-6">
        <h3 className="font-display text-lg font-bold text-white">
          Reports &amp; Exports
        </h3>
        <p className="mt-1 text-xs text-slate-300">
          Select filters and export filtered registration or participant data to CSV or Excel.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="dexus-label">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="overall">Overall Registrations</option>
              <option value="participants">Participant / Team List</option>
              <option value="college">College-wise Participants</option>
              <option value="department">Department-wise Participants</option>
              <option value="event">Event-wise Registrations</option>
              <option value="payment">Payment Report</option>
            </select>
          </div>

          <div>
            <label className="dexus-label">College</label>
            <select
              value={collegeFilter}
              onChange={(e) => {
                setCollegeFilter(e.target.value);
                setDeptFilter('ALL');
              }}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Colleges</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Department</label>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Departments</option>
              {departments
                .filter((d) => collegeFilter === 'ALL' || d.collegeId === collegeFilter)
                .map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Event</label>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>{ev.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="dexus-label">Payment Status</label>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="dexus-input text-xs"
            >
              <option value="ALL">All</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="text-xs text-slate-300">
            Matching records: <strong className="text-[#40F0FF]">{filtered.length}</strong>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                exportRegistrationsCsv(
                  filtered,
                  `dexus-2k26-${reportType}-report.csv`,
                  exportMode
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-5 py-2.5 text-xs font-bold text-[#40F0FF] transition hover:bg-cyan-400/20 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                exportRegistrationsExcel(
                  filtered,
                  `dexus-2k26-${reportType}-report.xls`,
                  exportMode
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel (.xls)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSettings({ initialSettings, adminUid, onRefresh }) {
  const [form, setForm] = useState(initialSettings);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    try {
      await updatePaymentSettingsAdmin(form, adminUid);
      invalidateSettingsCache();
      setSaved(true);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="dexus-glass rounded-3xl p-6">
      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
        <Settings className="h-5 w-5 text-[#04D2FD]" />
        Payment &amp; Registration Settings
      </h3>
      <p className="mt-1 text-xs text-slate-300">
        Configure official UPI payment details and participant self-service policies.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="dexus-label">Official UPI ID</label>
          <input
            type="text"
            value={form.upiId || ''}
            onChange={(e) => setForm((f) => ({ ...f, upiId: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">Account Holder Name</label>
          <input
            type="text"
            value={form.accountHolder || ''}
            onChange={(e) => setForm((f) => ({ ...f, accountHolder: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div>
          <label className="dexus-label">Bank Name</label>
          <input
            type="text"
            value={form.bankName || ''}
            onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div>
          <label className="dexus-label">Account Number</label>
          <input
            type="text"
            value={form.accountNumber || ''}
            onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">IFSC Code</label>
          <input
            type="text"
            value={form.ifscCode || ''}
            onChange={(e) => setForm((f) => ({ ...f, ifscCode: e.target.value }))}
            className="dexus-input font-mono"
          />
        </div>
        <div>
          <label className="dexus-label">Branch</label>
          <input
            type="text"
            value={form.branch || ''}
            onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
            className="dexus-input"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="dexus-label">Payment Instructions</label>
          <textarea
            rows={2}
            value={form.instructions || ''}
            onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
            className="dexus-input"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-6">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={Boolean(form.allowUserCancel)}
            onChange={(e) => setForm((f) => ({ ...f, allowUserCancel: e.target.checked }))}
            className="h-4 w-4"
          />
          Allow participants to cancel their pending registrations
        </label>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-6 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Settings saved!
          </span>
        )}
      </div>
    </form>
  );
}
