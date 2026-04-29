import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import UploadWizard from '@/components/sources/UploadWizard';

export const metadata: Metadata = { title: 'Cargar datos' };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function UploadPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: source } = await supabase
    .from('data_sources')
    .select('*')
    .eq('id', id)
    .neq('status', 'deleted')
    .single();

  if (!source) notFound();

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Cargar datos</h1>
        <p className="text-slate-500 mt-1">
          Fuente: <span className="font-medium text-slate-700">{source.name}</span>
        </p>
      </div>
      <UploadWizard sourceId={id} sourceName={source.name} />
    </div>
  );
}
