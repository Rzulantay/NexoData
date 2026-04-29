import { Metadata } from 'next';
import { createAdminClient } from '@/lib/supabase/admin';
import PendingUsersTable from '@/components/admin/PendingUsersTable';

export const metadata: Metadata = { title: 'Solicitudes de acceso' };

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const admin = createAdminClient();

  const { data: pending } = await admin
    .from('profiles')
    .select('id, email, full_name, created_at')
    .eq('is_active', false)
    .order('created_at', { ascending: true });

  const { data: active } = await admin
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Gestión de usuarios</h1>
        <p className="text-slate-500 mt-1">Aprueba o rechaza solicitudes de acceso a la plataforma</p>
      </div>

      {/* Pendientes */}
      <section className="mb-10">
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
            Solicitudes pendientes
          </h2>
          {(pending?.length ?? 0) > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
              {pending!.length}
            </span>
          )}
        </div>
        <PendingUsersTable users={pending ?? []} />
      </section>

      {/* Usuarios activos */}
      <section>
        <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
          Usuarios activos
        </h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Usuario</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Correo</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Rol</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Desde</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(active ?? []).map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xs font-bold">
                          {(u.full_name || u.email).charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="font-medium text-slate-800">{u.full_name ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`badge ${u.role === 'admin' ? 'badge-blue' : 'badge-gray'}`}>
                      {u.role === 'admin' ? 'Administrador' : 'Analista'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-400">
                    {new Date(u.created_at).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
