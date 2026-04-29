import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const { fullName, email, password } = await req.json();

  if (!email || !password || !fullName) {
    return NextResponse.json({ error: 'Todos los campos son requeridos.' }, { status: 400 });
  }

  const admin = createAdminClient();

  // Verificar que el email no esté ya registrado
  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: 'Este correo ya está registrado.' }, { status: 409 });
  }

  // Crear usuario (email auto-confirmado, requiere aprobación de admin)
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error || !data.user) {
    return NextResponse.json({ error: error?.message ?? 'Error al crear usuario.' }, { status: 500 });
  }

  // Marcar como inactivo hasta que el admin apruebe
  await admin
    .from('profiles')
    .update({ is_active: false, full_name: fullName })
    .eq('id', data.user.id);

  return NextResponse.json({ ok: true }, { status: 201 });
}
