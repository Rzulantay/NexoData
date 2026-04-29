'use client';

import { useState } from 'react';
import { updateProfileName, updatePassword } from '@/app/(dashboard)/profile/actions';
import type { Profile } from '@/types';

interface Props {
  profile: Profile;
}

export default function ProfileForm({ profile }: Props) {
  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [nameMsg, setNameMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [namePending, setNamePending] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pwPending, setPwPending] = useState(false);

  async function handleNameSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNamePending(true);
    setNameMsg(null);
    const res = await updateProfileName(fullName);
    setNameMsg(res.error ? { text: res.error, ok: false } : { text: 'Nombre actualizado', ok: true });
    setNamePending(false);
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPw !== confirmPw) {
      setPwMsg({ text: 'Las contraseñas no coinciden', ok: false });
      return;
    }
    setPwPending(true);
    const res = await updatePassword(currentPw, newPw);
    if (res.error) {
      setPwMsg({ text: res.error, ok: false });
    } else {
      setPwMsg({ text: 'Contraseña actualizada', ok: true });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
    }
    setPwPending(false);
  }

  const roleLabel: Record<string, string> = { admin: 'Administrador', analyst: 'Analista' };
  const roleColor: Record<string, string> = {
    admin: 'badge-blue',
    analyst: 'badge-gray',
  };

  return (
    <div className="space-y-8">
      {/* Info de la cuenta */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Información de la cuenta</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          <div>
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900 mt-0.5">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Rol</dt>
            <dd className="mt-0.5">
              <span className={`badge ${roleColor[profile.role] ?? 'badge-gray'}`}>
                {roleLabel[profile.role] ?? profile.role}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Estado</dt>
            <dd className="mt-0.5">
              <span className={profile.is_active ? 'badge badge-green' : 'badge badge-red'}>
                {profile.is_active ? 'Activo' : 'Inactivo'}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Miembro desde</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              {new Date(profile.created_at).toLocaleDateString('es-CL', {
                day: '2-digit', month: 'long', year: 'numeric',
              })}
            </dd>
          </div>
        </dl>
      </div>

      {/* Editar nombre */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Nombre completo</h2>
        <form onSubmit={handleNameSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nombre
            </label>
            <input
              type="text"
              className="input max-w-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Tu nombre completo"
              required
            />
          </div>
          {nameMsg && (
            <p className={`text-sm ${nameMsg.ok ? 'text-emerald-600' : 'text-red-600'}`}>
              {nameMsg.text}
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={namePending}>
            {namePending ? 'Guardando...' : 'Guardar nombre'}
          </button>
        </form>
      </div>

      {/* Cambiar contraseña */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Cambiar contraseña</h2>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Contraseña actual
            </label>
            <input
              type="password"
              className="input max-w-sm"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nueva contraseña
            </label>
            <input
              type="password"
              className="input max-w-sm"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
            <p className="text-xs text-slate-400 mt-1">Mínimo 8 caracteres</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Confirmar nueva contraseña
            </label>
            <input
              type="password"
              className="input max-w-sm"
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>
          {pwMsg && (
            <p className={`text-sm ${pwMsg.ok ? 'text-emerald-600' : 'text-red-600'}`}>
              {pwMsg.text}
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={pwPending}>
            {pwPending ? 'Actualizando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>

      {/* Cerrar sesión */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-2">Sesión</h2>
        <p className="text-sm text-slate-500 mb-4">Cierra tu sesión en este dispositivo.</p>
        <form action="/auth/signout" method="POST">
          <button type="submit" className="btn-danger">
            Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
