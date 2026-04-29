'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export async function updateProfileName(fullName: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autorizado' };

  const trimmed = fullName.trim();
  if (!trimmed) return { error: 'El nombre no puede estar vacío' };

  const { error } = await supabase
    .from('profiles')
    .update({ full_name: trimmed, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (error) return { error: error.message };
  revalidatePath('/profile');
  return {};
}

export async function updatePassword(
  current: string,
  next: string
): Promise<{ error?: string }> {
  if (next.length < 8) return { error: 'La contraseña debe tener al menos 8 caracteres' };

  const supabase = await createClient();

  // Verify current password by re-signing in
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: 'No autorizado' };

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: current,
  });
  if (signInError) return { error: 'Contraseña actual incorrecta' };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: error.message };

  return {};
}
