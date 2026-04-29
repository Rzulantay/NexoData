import { createClient as createServerSupabase } from '@/lib/supabase/server';
import { normalizeRut, looksLikeRut } from '@/lib/utils';
import type { SearchResult } from '@/types';

export async function searchPersons(
  query: string,
  page = 1,
  pageSize = 20
): Promise<SearchResult> {
  const supabase = await createServerSupabase();
  const trimmed = query.trim();
  const offset = (page - 1) * pageSize;

  const isRut = looksLikeRut(trimmed);
  let dbQuery;
  let mode: string;

  if (isRut) {
    // Exact RUT match
    const normalized = normalizeRut(trimmed);
    mode = 'rut';
    dbQuery = supabase
      .from('v_persons_summary')
      .select('*', { count: 'exact' })
      .eq('rut', normalized)
      .eq('is_active', true);
  } else {
    // Full-text + trigram name search
    mode = 'name';
    dbQuery = supabase
      .from('v_persons_summary')
      .select('*', { count: 'exact' })
      .eq('is_active', true)
      .textSearch('search_vector', trimmed, {
        type: 'websearch',
        config: 'spanish',
      })
      .range(offset, offset + pageSize - 1);
  }

  if (isRut) {
    dbQuery = dbQuery.range(offset, offset + pageSize - 1);
  }

  const { data, count, error } = await dbQuery;

  if (error) throw new Error(error.message);

  return {
    persons: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
    query: trimmed,
    mode,
  };
}
