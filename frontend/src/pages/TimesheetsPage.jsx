import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api/client';

const TASKS_BY_SPECIALTY = {
  avocat: [
    { label: 'Rendez-vous client', mins: 60, billable: true },
    { label: 'Rédaction / Conclusions', mins: 90, billable: true },
    { label: 'Déplacement cabinet', mins: 30, billable: false },
  ],
  comptable: [
    { label: 'Révision comptable', mins: 60, billable: true },
    { label: 'Déclaration fiscale', mins: 90, billable: true },
    { label: 'Réunion interne', mins: 30, billable: false },
  ],
  auditeur: [
    { label: 'Audit / Revue dossier', mins: 120, billable: true },
    { label: 'Rapport de contrôle', mins: 90, billable: true },
    { label: 'Déplacement mission', mins: 30, billable: false },
  ],
};

function getMinutes(item) {
  const m = typeof item?.description === 'string' && item.description.match(/\[(\d+)\s*min\]/i);
  return m ? Number(m[1]) : 60;
}

function formatHm(mins) {
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

export default function TimesheetsPage({ auth, role, projects, timesheets, onReload, onError }) {
  const [filter, setFilter] = useState('all');

  const tasks = useMemo(() => {
    if (role === 'collaborateur' && auth?.specialty && TASKS_BY_SPECIALTY[auth.specialty]) {
      return TASKS_BY_SPECIALTY[auth.specialty];
    }
    return [...TASKS_BY_SPECIALTY.avocat, ...TASKS_BY_SPECIALTY.comptable, ...TASKS_BY_SPECIALTY.auditeur];
  }, [role, auth?.specialty]);

  const visibleProjects = useMemo(() => {
    if (role !== 'collaborateur' || !auth?.specialty) return projects;
    const filtered = projects.filter((p) => !p.specialty || p.specialty === 'mixte' || p.specialty === auth.specialty);
    return filtered.length ? filtered : projects;
  }, [projects, role, auth?.specialty]);

  const [form, setForm] = useState({
    projectId: '1',
    workDate: new Date().toISOString().slice(0, 10),
    task: TASKS_BY_SPECIALTY.avocat[0].label,
    minutes: TASKS_BY_SPECIALTY.avocat[0].mins,
    description: '',
    billable: TASKS_BY_SPECIALTY.avocat[0].billable,
  });

  useEffect(() => {
    const first = tasks[0];
    if (first) setForm((f) => ({ ...f, task: first.label, minutes: first.mins, billable: first.billable }));
  }, [tasks]);

  useEffect(() => {
    if (visibleProjects.length && !visibleProjects.some((p) => String(p.id) === String(form.projectId))) {
      setForm((f) => ({ ...f, projectId: String(visibleProjects[0].id) }));
    }
  }, [visibleProjects, form.projectId]);

  const stats = useMemo(() => {
    let total = 0;
    let billable = 0;
    for (const t of timesheets) {
      const m = getMinutes(t);
      total += m;
      if (t.billable) billable += m;
    }
    return { total, billable };
  }, [timesheets]);

  async function createTimesheet(e) {
    e.preventDefault();
    onError('');
    const mins = Math.max(15, Number(form.minutes) || 60);
    const description = `${form.task} [${mins} min]${form.description.trim() ? ` - ${form.description.trim()}` : ''}`;

    const res = await apiFetch('/api/timesheets', {
      method: 'POST',
      actorId: auth.id,
      body: {
        projectId: Number(form.projectId) || 1,
        workDate: form.workDate,
        description,
        billable: form.billable,
      },
    });
    if (!res.ok) return onError(`Erreur création (HTTP ${res.status})`);
    setForm((f) => ({ ...f, description: '' }));
    onReload();
  }

  async function changeStatus(id, status) {
    onError('');
    const current = timesheets.find((t) => t.id === id);
    if (current?.status === 'approved') return;

    const res = await apiFetch(`/api/timesheets/${id}`, {
      method: 'PATCH',
      actorId: auth.id,
      body: { status },
    });
    if (!res.ok) return onError(`Erreur statut (HTTP ${res.status})`);
    onReload();
  }

  const visible = filter === 'all' ? timesheets : timesheets.filter((t) => t.status === filter);

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 12 }}>
        <div style={{ background: '#1e293b', padding: 12, borderRadius: 10 }}><small>Total</small><div style={{ fontSize: 18, fontWeight: 700 }}>{formatHm(stats.total)}</div></div>
        <div style={{ background: '#1e293b', padding: 12, borderRadius: 10 }}><small>Facturable</small><div style={{ fontSize: 18, fontWeight: 700 }}>{formatHm(stats.billable)}</div></div>
        <div style={{ background: '#1e293b', padding: 12, borderRadius: 10 }}><small>Entrées</small><div style={{ fontSize: 18, fontWeight: 700 }}>{timesheets.length}</div></div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 12, alignItems: 'start' }}>
        <form onSubmit={createTimesheet} style={{ background: '#1e293b', padding: 14, borderRadius: 10, display: 'grid', gap: 8 }}>
          <strong>Nouvelle saisie</strong>
          <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}>
            {visibleProjects.length
              ? visibleProjects.map((p) => <option key={p.id} value={p.id}>{p.title} (#{p.id})</option>)
              : <option value="1">MVP Timesheet (#1)</option>}
          </select>
          <input type="date" value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
          <select
            value={form.task}
            onChange={(e) => {
              const t = tasks.find((x) => x.label === e.target.value) || tasks[0];
              setForm({ ...form, task: t.label, minutes: t.mins, billable: t.billable });
            }}
            style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}
          >
            {tasks.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
          </select>
          <input type="number" min="15" step="15" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="description" style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={form.billable} onChange={(e) => setForm({ ...form, billable: e.target.checked })} /> billable
          </label>
          <button type="submit" style={{ padding: 9, borderRadius: 8, background: '#2563eb', color: '#fff', border: 0, fontWeight: 700 }}>Ajouter</button>
        </form>

        <div style={{ background: '#1e293b', padding: 14, borderRadius: 10 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            {['all', 'draft', 'submitted', 'approved', 'rejected'].map((s) => (
              <button key={s} type="button" onClick={() => setFilter(s)} style={{ padding: '6px 10px', borderRadius: 8, background: filter === s ? '#2563eb' : '#0f172a', color: '#fff', border: '1px solid #475569' }}>{s}</button>
            ))}
          </div>

          {visible.map((t) => (
            <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 10, background: '#0f172a', borderRadius: 8, marginBottom: 8 }}>
              <div>
                <strong>{t.projectTitle || `project #${t.projectId ?? 1}`}</strong> · {t.workDate}
                <div style={{ fontSize: 13, color: '#cbd5e1' }}>{t.description}</div>
                <small style={{ color: '#94a3b8' }}>status: {t.status} · billable: {t.billable ? '1' : '0'}</small>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(role === 'collaborateur' || role === 'secretariat') && (t.status === 'draft' || t.status === 'rejected') && (
                  <button type="button" onClick={() => changeStatus(t.id, 'submitted')} style={{ padding: '6px 10px', borderRadius: 8, background: '#16a34a', color: '#fff', border: 0 }}>Submit</button>
                )}
                {role === 'manager' && t.status === 'submitted' && (
                  <>
                    <button type="button" onClick={() => changeStatus(t.id, 'approved')} style={{ padding: '6px 10px', borderRadius: 8, background: '#0ea5e9', color: '#fff', border: 0 }}>Approve</button>
                    <button type="button" onClick={() => changeStatus(t.id, 'rejected')} style={{ padding: '6px 10px', borderRadius: 8, background: '#dc2626', color: '#fff', border: 0 }}>Reject</button>
                  </>
                )}
                {t.status === 'approved' && <small style={{ color: '#4ade80' }}>Bloqué</small>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}