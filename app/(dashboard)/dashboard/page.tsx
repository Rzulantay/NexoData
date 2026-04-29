import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import SearchBar from '@/components/search/SearchBar';
import StatsCards from '@/components/ui/StatsCards';
import RecentActivity from '@/components/audit/RecentActivity';
import type { SystemStats } from '@/types';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ data: stats }, { data: recentLogs }] = await Promise.all([
    supabase.from('v_system_stats').select('*').single(),
    supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Plataforma de inteligencia de datos de personas</p>
      </div>

      {/* Buscador principal */}
      <div className="card p-6 mb-8">
        <h2 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wide">
          Consulta de personas
        </h2>
        <SearchBar autoFocus size="lg" />
        <p className="text-xs text-slate-400 mt-2">
          Ingresa RUT (ej: 12.345.678-9) o nombre completo
        </p>
      </div>

      {/* Estadísticas */}
      <StatsCards stats={stats as SystemStats | null} />

      {/* Actividad reciente */}
      <div className="mt-8">
        <h2 className="text-sm font-semibold text-slate-700 mb-4 uppercase tracking-wide">
          Actividad reciente
        </h2>
        <RecentActivity logs={recentLogs ?? []} />
      </div>
    </div>
  );
}
