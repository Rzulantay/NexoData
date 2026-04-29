import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import SearchBar from '@/components/search/SearchBar';
import PersonList from '@/components/persons/PersonList';
import { searchPersons } from '@/services/search';
import { logAudit } from '@/lib/audit';

export const metadata: Metadata = { title: 'Buscar personas' };

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = params.q ?? '';
  const page = Math.max(1, parseInt(params.page ?? '1'));

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let result = null;
  if (query) {
    result = await searchPersons(query, page);
    if (user && result) {
      await logAudit({
        userId: user.id,
        userEmail: user.email,
        action: 'search',
        metadata: { query, mode: result.mode, total: result.total, page },
      });
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-4">Buscar personas</h1>
        <SearchBar defaultValue={query} size="lg" />
      </div>

      {result && (
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-600">
            {result.total === 0 ? (
              <span>Sin resultados para <strong>&ldquo;{query}&rdquo;</strong></span>
            ) : (
              <span>
                <strong>{result.total.toLocaleString('es-CL')}</strong> resultado
                {result.total !== 1 ? 's' : ''} para <strong>&ldquo;{query}&rdquo;</strong>
              </span>
            )}
          </p>
          <span className="text-xs text-slate-400 capitalize">
            Búsqueda por {result.mode === 'rut' ? 'RUT' : 'nombre'}
          </span>
        </div>
      )}

      <PersonList
        persons={result?.persons ?? []}
        query={query}
        total={result?.total ?? 0}
        page={page}
        pageSize={result?.pageSize ?? 20}
      />

      {!query && (
        <div className="card p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-slate-600 font-medium">Ingresa un RUT o nombre para buscar</p>
          <p className="text-slate-400 text-sm mt-1">Ejemplo: 12.345.678-9 o &ldquo;Juan Pérez&rdquo;</p>
        </div>
      )}
    </div>
  );
}
