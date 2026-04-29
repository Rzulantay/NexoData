import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getPersonProfile } from '@/services/persons';
import { logAudit } from '@/lib/audit';
import { formatDate, formatDateTime } from '@/lib/utils';
import SourceRecordCard from '@/components/persons/SourceRecordCard';
import DownloadReportButton from '@/components/reports/DownloadReportButton';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const profile = await getPersonProfile(id);
  if (!profile) return { title: 'Persona no encontrada' };
  return { title: profile.full_name ?? profile.rut_display };
}

export default async function PersonProfilePage({ params }: Props) {
  const { id } = await params;
  const profile = await getPersonProfile(id);

  if (!profile) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'view_profile',
      entityType: 'person',
      entityId: id,
      entityName: profile.full_name ?? profile.rut_display,
    });
  }

  // Group records by source
  const bySource = profile.records.reduce<
    Record<string, typeof profile.records>
  >((acc, rec) => {
    const key = rec.source_id;
    if (!acc[key]) acc[key] = [];
    acc[key].push(rec);
    return acc;
  }, {});

  return (
    <div className="p-8 max-w-5xl">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-500 mb-6">
        <Link href="/search" className="hover:text-brand-600 transition-colors">Búsqueda</Link>
        <span>/</span>
        <span className="text-slate-900 font-medium">{profile.full_name ?? profile.rut_display}</span>
      </nav>

      {/* Ficha principal */}
      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-brand-100 flex items-center justify-center">
              <span className="text-brand-700 font-bold text-2xl">
                {(profile.full_name ?? '?').charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {profile.full_name ?? 'Sin nombre registrado'}
              </h1>
              <p className="text-lg text-slate-500 font-mono mt-0.5">{profile.rut_display}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className={profile.is_active ? 'badge-green' : 'badge-red'}>
                  {profile.is_active ? 'Activo' : 'Inactivo'}
                </span>
                <span className="text-xs text-slate-400">
                  Registrado el {formatDate(profile.created_at)}
                </span>
              </div>
            </div>
          </div>
          <DownloadReportButton personId={profile.id} personName={profile.full_name ?? profile.rut_display} />
        </div>

        {/* Stats rápidas */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Fuentes</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {Object.keys(bySource).length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Registros totales</p>
            <p className="text-xl font-bold text-slate-900 mt-1">{profile.records.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Última actualización</p>
            <p className="text-sm font-medium text-slate-700 mt-1">
              {profile.records[0]
                ? formatDateTime(profile.records[0].created_at)
                : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Registros por fuente */}
      {profile.records.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">
          No hay registros asociados a esta persona
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
            Datos por fuente
          </h2>
          {Object.entries(bySource).map(([sourceId, records]) => (
            <SourceRecordCard
              key={sourceId}
              source={records[0].source}
              records={records}
            />
          ))}
        </div>
      )}
    </div>
  );
}
