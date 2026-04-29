import { formatDateTime } from '@/lib/utils';
import type { AuditLog } from '@/types';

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

interface Props {
  logs: AuditLog[];
}

export default function RecentActivity({ logs }: Props) {
  if (!logs.length) {
    return (
      <div className="card p-8 text-center text-slate-400 text-sm">
        No hay actividad registrada aún
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="divide-y divide-slate-100">
        {logs.map((log) => (
          <div key={log.id} className="px-5 py-3 flex items-center gap-4 hover:bg-slate-50 transition-colors">
            <span className={ACTION_COLORS[log.action] ?? 'badge-gray'}>
              {ACTION_LABELS[log.action] ?? log.action}
            </span>
            <div className="flex-1 min-w-0">
              <span className="text-sm text-slate-700 truncate">
                {log.entity_name ?? log.metadata?.query as string ?? '—'}
              </span>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-slate-500">{log.user_email ?? 'Sistema'}</p>
              <p className="text-xs text-slate-400">{formatDateTime(log.created_at)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
