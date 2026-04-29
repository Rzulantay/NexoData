'use client';

import { useState } from 'react';
import { approveUser, rejectUser } from '@/app/(admin)/admin/users/actions';

interface PendingUser {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

interface Props {
  users: PendingUser[];
}

export default function PendingUsersTable({ users }: Props) {
  const [pending, setPending] = useState<Record<string, 'approving' | 'rejecting' | null>>({});
  const [feedback, setFeedback] = useState<Record<string, { msg: string; ok: boolean }>>({});

  async function handleApprove(userId: string) {
    setPending((p) => ({ ...p, [userId]: 'approving' }));
    const res = await approveUser(userId);
    setPending((p) => ({ ...p, [userId]: null }));
    if (res.error) setFeedback((f) => ({ ...f, [userId]: { msg: res.error!, ok: false } }));
  }

  async function handleReject(userId: string) {
    if (!confirm('¿Eliminar esta solicitud de acceso?')) return;
    setPending((p) => ({ ...p, [userId]: 'rejecting' }));
    const res = await rejectUser(userId);
    setPending((p) => ({ ...p, [userId]: null }));
    if (res.error) setFeedback((f) => ({ ...f, [userId]: { msg: res.error!, ok: false } }));
  }

  if (users.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-slate-500 text-sm">No hay solicitudes de acceso pendientes.</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Usuario</th>
            <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Correo</th>
            <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Solicitado</th>
            <th className="px-6 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50 transition-colors">
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-brand-600 text-xs font-bold">
                      {(u.full_name || u.email).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium text-slate-800">{u.full_name ?? '—'}</span>
                </div>
              </td>
              <td className="px-6 py-4 text-slate-500">{u.email}</td>
              <td className="px-6 py-4 text-slate-400">
                {new Date(u.created_at).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
              </td>
              <td className="px-6 py-4">
                {feedback[u.id] ? (
                  <span className={`text-xs ${feedback[u.id].ok ? 'text-emerald-600' : 'text-red-500'}`}>
                    {feedback[u.id].msg}
                  </span>
                ) : (
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => handleApprove(u.id)}
                      disabled={!!pending[u.id]}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                    >
                      {pending[u.id] === 'approving' ? 'Aprobando...' : 'Aprobar'}
                    </button>
                    <button
                      onClick={() => handleReject(u.id)}
                      disabled={!!pending[u.id]}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {pending[u.id] === 'rejecting' ? 'Eliminando...' : 'Rechazar'}
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
