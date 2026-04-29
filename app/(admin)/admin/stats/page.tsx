import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import StatsCards from '@/components/ui/StatsCards';
import type { SystemStats } from '@/types';

export const metadata: Metadata = { title: 'Estadísticas' };

export default async function StatsPage() {
  const supabase = await createClient();
  const { data: stats } = await supabase.from('v_system_stats').select('*').single();

  // Top searched
  const { data: topSearches } = await supabase
    .from('audit_logs')
    .select('metadata')
    .eq('action', 'search')
    .order('created_at', { ascending: false })
    .limit(50);

  // Sources with record counts
  const { data: sourcesWithCounts } = await supabase
    .from('data_sources')
    .select('name, status, source_versions(row_count)')
    .eq('status', 'active');

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Estadísticas</h1>
        <p className="text-slate-500 mt-1">Métricas generales del sistema</p>
      </div>

      <div className="mb-8">
        <StatsCards stats={stats as SystemStats | null} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fuentes activas */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
            Fuentes activas
          </h2>
          {sourcesWithCounts?.length ? (
            <div className="space-y-3">
              {sourcesWithCounts.map((src, i) => {
                const total = (src.source_versions as { row_count: number }[])
                  ?.reduce((s, v) => s + (v.row_count ?? 0), 0) ?? 0;
                return (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">{src.name}</span>
                    <span className="text-sm font-medium text-slate-900">
                      {total.toLocaleString('es-CL')} registros
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-400 text-sm">Sin fuentes activas</p>
          )}
        </div>

        {/* Búsquedas recientes */}
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-4">
            Búsquedas recientes (últimas 50)
          </h2>
          {topSearches?.length ? (
            <div className="space-y-2">
              {topSearches.slice(0, 10).map((log, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="text-slate-700 truncate flex-1">
                    {(log.metadata as Record<string, unknown>)?.query as string ?? '—'}
                  </span>
                  <span className="badge-gray ml-2">
                    {(log.metadata as Record<string, unknown>)?.mode as string === 'rut' ? 'RUT' : 'Nombre'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-sm">Sin búsquedas recientes</p>
          )}
        </div>
      </div>
    </div>
  );
}
