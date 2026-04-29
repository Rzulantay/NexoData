'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('No autorizado');
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') throw new Error('No autorizado');
}

export async function approveUser(userId: string): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const admin = createAdminClient();
    const { error } = await admin.from('profiles').update({ is_active: true }).eq('id', userId);
    if (error) return { error: error.message };
    revalidatePath('/admin/users');
    return {};
  } catch (e) {
    return { error: String(e) };
  }
}

export async function rejectUser(userId: string): Promise<{ error?: string }> {
  try {
    await requireAdmin();
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) return { error: error.message };
    revalidatePath('/admin/users');
    return {};
  } catch (e) {
    return { error: String(e) };
  }
}
