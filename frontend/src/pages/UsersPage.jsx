import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../api/client';

export default function UsersPage({ auth, role, users, onReload, onError, onInfo }) {
  const allowedRoles = useMemo(() => {
    if (role === 'admin') return [{ value: 'ROLE_MANAGER', label: 'Manager' }];
    if (role === 'manager') {
      return [
        { value: 'ROLE_COLLABORATEUR', label: 'Collaborateur' },
        { value: 'ROLE_SECRETARIAT', label: 'Secrétariat' },
      ];
    }
    return [];
  }, [role]);

  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    role: allowedRoles[0]?.value || 'ROLE_COLLABORATEUR',
    specialty: 'avocat',
  });

  useEffect(() => {
    if (allowedRoles.length && !allowedRoles.some((r) => r.value === newUser.role)) {
      setNewUser((u) => ({ ...u, role: allowedRoles[0].value }));
    }
  }, [allowedRoles, newUser.role]);

  async function handleCreate(e) {
    e.preventDefault();
    onError('');
    onInfo('');

    const res = await apiFetch('/api/users', {
      method: 'POST',
      actorId: auth.id,
      body: {
        creatorId: auth.id,
        fullName: newUser.fullName.trim(),
        email: newUser.email.trim(),
        password: newUser.password,
        roles: [newUser.role],
        specialty: newUser.role === 'ROLE_COLLABORATEUR' ? newUser.specialty : null,
      },
    });

    if (!res.ok) return onError(`Erreur création compte (HTTP ${res.status})`);
    setNewUser((u) => ({ ...u, fullName: '', email: '', password: '' }));
    onInfo('Compte créé');
    onReload();
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 12, alignItems: 'start' }}>
      <form onSubmit={handleCreate} style={{ background: '#1e293b', padding: 14, borderRadius: 10, display: 'grid', gap: 8 }}>
        <strong>Ajouter un compte</strong>
        <input required placeholder="Nom complet" value={newUser.fullName} onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
        <input type="email" required placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
        <input type="password" required placeholder="Mot de passe" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }} />
        <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}>
          {allowedRoles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        {newUser.role === 'ROLE_COLLABORATEUR' && (
          <select value={newUser.specialty} onChange={(e) => setNewUser({ ...newUser, specialty: e.target.value })} style={{ padding: 8, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}>
            <option value="avocat">Avocat</option>
            <option value="comptable">Comptable</option>
            <option value="auditeur">Auditeur</option>
          </select>
        )}
        <button type="submit" style={{ padding: 9, borderRadius: 8, background: '#2563eb', color: '#fff', border: 0, fontWeight: 700 }}>Créer</button>
      </form>

      <div style={{ background: '#1e293b', padding: 14, borderRadius: 10 }}>
        <strong>Comptes existants</strong>
        {users.map((u) => (
          <div key={u.id} style={{ padding: 10, background: '#0f172a', borderRadius: 8, marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <strong>{u.fullName || u.email}</strong>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {u.email}{u.specialty ? ` · ${u.specialty}` : ''}{u.managerId ? ` · manager #${u.managerId}` : ''}
              </div>
            </div>
            <small style={{ color: '#38bdf8' }}>{(u.roles || []).join(', ')}</small>
          </div>
        ))}
      </div>
    </div>
  );
}