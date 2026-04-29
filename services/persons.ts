import { createClient } from '@/lib/supabase/server';
import type { PersonProfile } from '@/types';

export async function getPersonProfile(id: string): Promise<PersonProfile | null> {
  const supabase = await createClient();

  const { data: person, error } = await supabase
    .from('persons')
    .select('*')
    .eq('id', id)
    .eq('is_active', true)
    .single();

  if (error || !person) return null;

  const { data: records } = await supabase
    .from('person_records')
    .select(`
      *,
      source:data_sources(*),
      source_version:source_versions(*)
    `)
    .eq('person_id', id)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  return {
    ...person,
    records: records ?? [],
  } as PersonProfile;
}
