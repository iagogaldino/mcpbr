import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      await register(name, email, password);
      nav('/dashboard');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Erro ao registrar');
    }
  }

  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-2xl font-bold mb-6">Criar conta</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        {err && (
          <p className="text-sm text-rose-400 bg-rose-950/50 border border-rose-900 rounded p-2">
            {err}
          </p>
        )}
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Nome</label>
          <input
            required
            className="w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-1">E-mail</label>
          <input
            type="email"
            required
            className="w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Senha (mín. 8)</label>
          <input
            type="password"
            required
            minLength={8}
            className="w-full rounded bg-zinc-900 border border-zinc-800 px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button
          type="submit"
          className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium"
        >
          Registrar
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-500">
        Já tem conta? <Link to="/login" className="text-emerald-400">Entrar</Link>
      </p>
    </div>
  );
}
