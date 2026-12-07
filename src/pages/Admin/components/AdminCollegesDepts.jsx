import { useState } from 'react';
import { Building2, GraduationCap, Plus, Edit3, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import {
  createCollegeAdmin,
  updateCollegeAdmin,
  createDepartmentAdmin,
  updateDepartmentAdmin,
} from '../../../services/adminService';

export function AdminColleges({ colleges, departments, registrations, onRefresh }) {
  const [form, setForm] = useState({ name: '', code: '', location: '', active: true });
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      setError('College name and code are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await updateCollegeAdmin(editingId, {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          location: form.location.trim(),
          active: form.active,
        });
      } else {
        await createCollegeAdmin(form);
      }
      setForm({ name: '', code: '', location: '', active: true });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save college.');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (college) => {
    await updateCollegeAdmin(college.id, { active: !college.active });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="dexus-glass rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <Building2 className="h-5 w-5 text-[#04D2FD]" />
          {editingId ? 'Edit College' : 'Add New College'}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="dexus-label">College Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Ayya Nadar Janaki Ammal College"
              className="dexus-input"
            />
          </div>
          <div>
            <label className="dexus-label">College Code *</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="e.g., ANJAC01"
              className="dexus-input font-mono uppercase"
            />
          </div>
          <div>
            <label className="dexus-label">City / Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Sivakasi, TN"
              className="dexus-input"
            />
          </div>
        </div>

        {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Update College' : 'Add College'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ name: '', code: '', location: '', active: true });
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="dexus-glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs lg:text-sm">
            <thead className="border-b border-white/10 bg-[#050b1d]/80 font-mono text-[11px] uppercase tracking-wider text-[#9AD8F5]">
              <tr>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Departments</th>
                <th className="px-4 py-3">Registrations</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {colleges.map((c) => {
                const deptCount = departments.filter((d) => d.collegeId === c.id).length;
                const regCount = registrations.filter((r) => r.collegeId === c.id).length;
                return (
                  <tr key={c.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-white">{c.name}</div>
                      {c.location && <div className="text-[11px] text-slate-400">{c.location}</div>}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#40F0FF]">{c.code}</td>
                    <td className="px-4 py-3 text-slate-300">{deptCount}</td>
                    <td className="px-4 py-3 text-slate-300">{regCount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          c.active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {c.active ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        {c.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c.id);
                            setForm({
                              name: c.name || '',
                              code: c.code || '',
                              location: c.location || '',
                              active: c.active !== false,
                            });
                          }}
                          className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200 hover:border-cyan-400/40"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(c)}
                          className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-xs font-semibold text-[#40F0FF]"
                        >
                          {c.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminDepartments({ colleges, departments, students, onRefresh }) {
  const [form, setForm] = useState({ name: '', collegeId: colleges[0]?.id || '', active: true });
  const [editingId, setEditingId] = useState(null);
  const [filterCollegeId, setFilterCollegeId] = useState('ALL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.collegeId) {
      setError('Department name and college are required.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await updateDepartmentAdmin(editingId, {
          name: form.name.trim(),
          collegeId: form.collegeId,
          active: form.active,
        });
      } else {
        await createDepartmentAdmin(form);
      }
      setForm({ name: '', collegeId: form.collegeId, active: true });
      setEditingId(null);
      await onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save department.');
    } finally {
      setBusy(false);
    }
  };

  const filteredDepts =
    filterCollegeId === 'ALL'
      ? departments
      : departments.filter((d) => d.collegeId === filterCollegeId);

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="dexus-glass rounded-3xl p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-bold text-white">
          <GraduationCap className="h-5 w-5 text-[#D946EF]" />
          {editingId ? 'Edit Department' : 'Add New Department'}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="dexus-label">Assign to College *</label>
            <select
              value={form.collegeId}
              onChange={(e) => setForm((f) => ({ ...f, collegeId: e.target.value }))}
              className="dexus-input"
            >
              <option value="">Select college...</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="dexus-label">Department Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g., Data Science"
              className="dexus-input"
            />
          </div>
        </div>

        {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}

        <div className="mt-4 flex gap-3">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#04D2FD] to-[#D946EF] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {editingId ? 'Update Department' : 'Add Department'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ name: '', collegeId: colleges[0]?.id || '', active: true });
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-300"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">Showing {filteredDepts.length} departments</span>
        <select
          value={filterCollegeId}
          onChange={(e) => setFilterCollegeId(e.target.value)}
          className="dexus-input max-w-xs py-2 text-xs"
        >
          <option value="ALL">All Colleges</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="dexus-glass overflow-hidden rounded-3xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs lg:text-sm">
            <thead className="border-b border-white/10 bg-[#050b1d]/80 font-mono text-[11px] uppercase tracking-wider text-[#9AD8F5]">
              <tr>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">College</th>
                <th className="px-4 py-3">Participants</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredDepts.map((d) => {
                const col = colleges.find((c) => c.id === d.collegeId);
                const stuCount = students.filter((s) => s.departmentId === d.id).length;
                return (
                  <tr key={d.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-semibold text-white">{d.name}</td>
                    <td className="px-4 py-3 text-slate-300">{col?.name || d.collegeId}</td>
                    <td className="px-4 py-3 text-slate-300">{stuCount}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          d.active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {d.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(d.id);
                            setForm({
                              name: d.name || '',
                              collegeId: d.collegeId || '',
                              active: d.active !== false,
                            });
                          }}
                          className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-slate-200"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDepartmentAdmin(d.id, { active: !d.active });
                            await onRefresh();
                          }}
                          className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-xs font-semibold text-[#40F0FF]"
                        >
                          {d.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
