"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../lib/types';

const inputClass =
  'w-full p-3 border-2 border-pale-leaf rounded-xl bg-sand text-ink mb-4 outline-none focus:border-forest';

export default function LoginPage() {
  const { login, register } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('foyer');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') await login(email, password);
      else await register({ name, email, phone, password, role });
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-12">
      <h1 className="font-heading text-3xl md:text-4xl text-forest font-bold mb-6 text-center">
        {mode === 'login' ? 'Connexion' : 'Créer un compte'}
      </h1>

      {/* Bascule Connexion / Inscription */}
      <div className="flex bg-white p-1.5 rounded-full border border-pale-leaf mb-6">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => { setMode(m); setError(null); }}
            className={`flex-1 py-2 rounded-full text-sm font-bold transition ${
              mode === m ? 'bg-forest text-sand' : 'text-forest hover:bg-pale-leaf/50'
            }`}
          >
            {m === 'login' ? 'Se connecter' : "S'inscrire"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-pale-leaf shadow-sm">
        {mode === 'register' && (
          <>
            <label className="block text-sm font-bold text-earth mb-2">Je suis…</label>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {(['foyer', 'collecteur'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`py-3 rounded-xl font-bold border-2 text-sm transition ${
                    role === r ? 'bg-forest text-sand border-forest' : 'bg-sand border-pale-leaf text-forest'
                  }`}
                >
                  {r === 'foyer' ? 'Foyer / Commerce' : 'Collecteur'}
                </button>
              ))}
            </div>

            <label className="block text-sm font-bold text-earth mb-2">Nom ou nom du commerce</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />

            <label className="block text-sm font-bold text-earth mb-2">Téléphone</label>
            <input className={inputClass} type="tel" placeholder="+216 22 345 678"
              value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </>
        )}

        <label className="block text-sm font-bold text-earth mb-2">Email</label>
        <input className={inputClass} type="email" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label className="block text-sm font-bold text-earth mb-2">Mot de passe</label>
        <input className={inputClass} type="password" minLength={8}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          value={password} onChange={(e) => setPassword(e.target.value)} required />

        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 p-3 rounded-xl text-sm font-bold mb-4">
            {error}
          </div>
        )}

        <button type="submit" disabled={submitting}
          className="w-full py-3 bg-yellow text-ink font-bold rounded-full hover:opacity-90 transition disabled:opacity-40">
          {submitting ? 'Patientez…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
        </button>
      </form>
    </div>
  );
}