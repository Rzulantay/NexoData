import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const { fullName, email, password } = await req.json();

  if (!email || !password || !fullName) {
    return NextResponse.json({ error: 'Todos los campos son requeridos.' }, { status: 400 });
  }

  const admin = createAdminClient();

  // Verificar email duplicado
  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: 'Este correo ya está registrado.' }, { status: 409 });
  }

  // Crear usuario en Supabase Auth (email auto-confirmado)
  const { data, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !data.user) {
    return NextResponse.json(
      { error: createError?.message ?? 'Error al crear usuario.' },
      { status: 500 }
    );
  }

  const userId = data.user.id;
  const now = new Date().toISOString();

  // Upsert del perfil: funciona tanto si el trigger ya corrió como si no
  const { error: profileError } = await admin
    .from('profiles')
    .upsert(
      { id: userId, email, full_name: fullName, is_active: false, role: 'analyst', created_at: now, updated_at: now },
      { onConflict: 'id' }
    );

  if (profileError) {
    // Rollback: eliminar el usuario auth creado
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: 'Error al crear perfil. Intenta nuevamente.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
