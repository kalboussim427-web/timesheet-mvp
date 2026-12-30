import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from './api/client';
import LoginPage from './pages/LoginPage';
import TimesheetsPage from './pages/TimesheetsPage';
import UsersPage from './pages/UsersPage';

function getMainRole(roles = []) {
  if (roles.includes('ROLE_ADMIN')) return 'admin';
  if (roles.includes('ROLE_MANAGER')) return 'manager';
  if (roles.includes('ROLE_SECRETARIAT')) return 'secretariat';
  return 'collaborateur';
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [apiOk, setApiOk] = useState(false);
  const [tab, setTab] = useState('timesheets');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [projects, setProjects] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [users, setUsers] = useState([]);

  const role = useMemo(() => getMainRole(auth?.roles), [auth]);

  async function loadAll(currentAuth = auth) {
    setError('');
    try {
      const hRes = await apiFetch('/api/health');
      setApiOk(hRes.ok);
      if (!currentAuth) return;

      const [pRes, tRes, uRes] = await Promise.all([
        apiFetch('/api/projects', { actorId: currentAuth.id }),
        apiFetch('/api/timesheets', { actorId: currentAuth.id }),
        apiFetch('/api/users', { actorId: currentAuth.id }),
      ]);

      if (pRes.ok) setProjects(await pRes.json());
      if (tRes.ok) setTimesheets(await tRes.json());
      if (uRes.ok) setUsers(await uRes.json());
    } catch (e) {
      setApiOk(false);
      setError(e.message || 'Erreur API');
    }
  }

  useEffect(() => {
    loadAll(auth);
  }, [auth]);

  function exportCsv() {
    const rows = [
      ['id', 'user_id', 'project_id', 'work_date', 'status', 'billable', 'description'],
      ...timesheets.map((t) => [
        t.id,
        t.userId ?? '',
        t.projectId ?? '',
        t.workDate ?? '',
        t.status ?? '',
        t.billable ? 1 : 0,
        String(t.description ?? '').replaceAll('"', '""'),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')], {
        type: 'text/csv;charset=utf-8;',
      })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timesheet.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!auth) {
    return (
      <LoginPage
        apiOk={apiOk}
        onLogin={(data) => {
          setAuth(data);
          setTab(getMainRole(data.roles) === 'admin' ? 'users' : 'timesheets');
        }}
      />
    );
  }

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: 18, fontFamily: 'system-ui, sans-serif', background: '#0f172a', color: '#e5e7eb', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Timesheet MVP</h1>
          <small style={{ color: '#94a3b8' }}>
            {auth.fullName || auth.email} · <strong style={{ color: '#4ade80' }}>{role.toUpperCase()}</strong>
            {auth.specialty ? ` (${auth.specialty})` : ''}
          </small>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {role !== 'admin' && (
            <button type="button" onClick={() => setTab('timesheets')} style={{ padding: '7px 11px', borderRadius: 8, background: tab === 'timesheets' ? '#2563eb' : '#1e293b', color: '#fff', border: '1px solid #475569' }}>Timesheets</button>
          )}
          {(role === 'admin' || role === 'manager') && (
            <button type="button" onClick={() => setTab('users')} style={{ padding: '7px 11px', borderRadius: 8, background: tab === 'users' ? '#2563eb' : '#1e293b', color: '#fff', border: '1px solid #475569' }}>Utilisateurs</button>
          )}
          <button type="button" onClick={exportCsv} style={{ padding: '7px 11px', borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #475569' }}>CSV</button>
          <button type="button" onClick={() => loadAll(auth)} style={{ padding: '7px 11px', borderRadius: 8, background: '#1e293b', color: '#fff', border: '1px solid #475569' }}>Actualiser</button>
          <button type="button" onClick={() => { setAuth(null); setInfo(''); setError(''); }} style={{ padding: '7px 11px', borderRadius: 8, background: '#7f1d1d', color: '#fff', border: 0 }}>Déconnexion</button>
        </div>
      </div>

      {error && <div style={{ background: '#450a0a', padding: 10, borderRadius: 8, marginBottom: 12 }}>{error}</div>}
      {info && <div style={{ background: '#052e16', padding: 10, borderRadius: 8, marginBottom: 12 }}>{info}</div>}

      {tab === 'users' && (role === 'admin' || role === 'manager') ? (
        <UsersPage
          auth={auth}
          role={role}
          users={users}
          onReload={() => loadAll(auth)}
          onError={setError}
          onInfo={setInfo}
        />
      ) : (
        <TimesheetsPage
          auth={auth}
          role={role}
          projects={projects}
          timesheets={timesheets}
          onReload={() => loadAll(auth)}
          onError={setError}
        />
      )}
    </div>
  );
}