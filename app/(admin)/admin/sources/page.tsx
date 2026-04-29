import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import SourcesTable from '@/components/sources/SourcesTable';
import CreateSourceButton from '@/components/sources/CreateSourceButton';

export const metadata: Metadata = { title: 'Fuentes de datos' };

export default async function SourcesPage() {
  const supabase = await createClient();

  const { data: sources } = await supabase
    .from('data_sources')
    .select(`
      *,
      versions:source_versions(*)
    `)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fuentes de datos</h1>
          <p className="text-slate-500 mt-1">Gestiona las fuentes y versiones de datos</p>
        </div>
        <CreateSourceButton />
      </div>

      <SourcesTable sources={sources ?? []} />
    </div>
  );
}
