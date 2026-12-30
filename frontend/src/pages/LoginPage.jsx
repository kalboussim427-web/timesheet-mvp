import { useState } from 'react';
import { apiFetch } from '../api/client';

export default function LoginPage({ apiOk, onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/login', { method: 'POST', body: form });
      if (!res.ok) {
        setError('Email ou mot de passe incorrect');
        return;
      }
      onLogin(await res.json());
    } catch (err) {
      setError(err.message || 'Erreur connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0f172a', color: '#e5e7eb', fontFamily: 'system-ui, sans-serif' }}>
      <form onSubmit={handleSubmit} style={{ width: 340, background: '#1e293b', padding: 20, borderRadius: 12, display: 'grid', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Connexion</h1>
        <small style={{ color: apiOk ? '#4ade80' : '#f87171' }}>API : {apiOk ? 'ok' : 'offline'}</small>
        {error && <div style={{ background: '#450a0a', padding: 8, borderRadius: 8, fontSize: 13 }}>{error}</div>}
        <input
          type="email"
          required
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          style={{ padding: 9, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}
        />
        <input
          type="password"
          required
          placeholder="Mot de passe"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          style={{ padding: 9, borderRadius: 8, background: '#0f172a', color: '#fff', border: '1px solid #475569' }}
        />
        <button type="submit" disabled={loading} style={{ padding: 10, borderRadius: 8, background: '#2563eb', color: '#fff', border: 0, fontWeight: 700 }}>
          {loading ? 'Connexion...' : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}