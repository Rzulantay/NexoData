import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { formatDateTime } from '@/lib/utils';
import type { AuditLog } from '@/types';

export const metadata: Metadata = { title: 'Auditoría' };

const ACTION_LABELS: Record<string, string> = {
  search: 'Búsqueda',
  view_profile: 'Vista de perfil',
  upload_source: 'Carga de fuente',
  activate_source: 'Fuente activada',
  deactivate_source: 'Fuente desactivada',
  delete_source: 'Fuente eliminada',
  delete_person: 'Persona eliminada',
  deactivate_person: 'Persona desactivada',
  download_report: 'Reporte descargado',
  login: 'Inicio de sesión',
  logout: 'Cierre de sesión',
};

const ACTION_COLORS: Record<string, string> = {
  search: 'badge-blue',
  view_profile: 'badge-gray',
  upload_source: 'badge-green',
  activate_source: 'badge-green',
  deactivate_source: 'badge-yellow',
  delete_source: 'badge-red',
  delete_person: 'badge-red',
  deactivate_person: 'badge-yellow',
  download_report: 'badge-blue',
  login: 'badge-gray',
  logout: 'badge-gray',
};

export default async function AuditPage() {
  const supabase = await createClient();

  const { data: logs } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Auditoría</h1>
        <p className="text-slate-500 mt-1">Registro completo de acciones del sistema</p>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
          <span className="w-32">Acción</span>
          <span className="flex-1">Detalle</span>
          <span className="w-40">Usuario</span>
          <span className="w-40 text-right">Fecha</span>
        </div>
        <div className="divide-y divide-slate-100">
          {(logs ?? []).map((log: AuditLog) => (
            <div key={log.id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors">
              <div className="w-32">
                <span className={ACTION_COLORS[log.action] ?? 'badge-gray'}>
                  {ACTION_LABELS[log.action] ?? log.action}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-700 truncate">
                  {log.entity_name ?? (log.metadata?.query as string) ?? '—'}
                </p>
                {log.entity_type && (
                  <p className="text-xs text-slate-400">{log.entity_type}</p>
                )}
              </div>
              <div className="w-40">
                <p className="text-sm text-slate-600 truncate">{log.user_email ?? 'Sistema'}</p>
              </div>
              <div className="w-40 text-right">
                <p className="text-xs text-slate-500">{formatDateTime(log.created_at)}</p>
              </div>
            </div>
          ))}
          {!logs?.length && (
            <div className="p-10 text-center text-slate-400 text-sm">
              Sin registros de auditoría
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
