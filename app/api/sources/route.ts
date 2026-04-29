import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { ok, err } from '@/lib/utils';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data, error } = await supabase
    .from('data_sources')
    .select('*, versions:source_versions(*)')
    .neq('status', 'deleted')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json(err(error.message), { status: 500 });
  return NextResponse.json(ok(data));
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json(err('Forbidden'), { status: 403 });

  const body = await request.json();
  const { name, description } = body;

  if (!name?.trim()) return NextResponse.json(err('name requerido'), { status: 400 });

  const { data, error } = await supabase
    .from('data_sources')
    .insert({ name: name.trim(), description: description ?? null, created_by: user.id })
    .select()
    .single();

  if (error) return NextResponse.json(err(error.message), { status: 500 });

  const { ipAddress, userAgent } = getRequestMeta(request);
  await logAudit({
    userId: user.id,
    userEmail: user.email,
    action: 'upload_source',
    entityType: 'data_source',
    entityId: data.id,
    entityName: name,
    ipAddress,
    userAgent,
  });

  return NextResponse.json(ok(data), { status: 201 });
}
