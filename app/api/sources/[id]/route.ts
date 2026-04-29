import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { ok, err } from '@/lib/utils';
import type { AuditAction } from '@/types';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json(err('Forbidden'), { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const { status } = body;

  if (!['active', 'inactive'].includes(status)) {
    return NextResponse.json(err('status debe ser active o inactive'), { status: 400 });
  }

  const { data: source } = await supabase
    .from('data_sources').select('name, status').eq('id', id).single();
  if (!source) return NextResponse.json(err('Fuente no encontrada'), { status: 404 });

  const { data, error } = await supabase
    .from('data_sources')
    .update({ status })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json(err(error.message), { status: 500 });

  const action: AuditAction = status === 'active' ? 'activate_source' : 'deactivate_source';
  const { ipAddress, userAgent } = getRequestMeta(request);
  await logAudit({
    userId: user.id,
    userEmail: user.email,
    action,
    entityType: 'data_source',
    entityId: id,
    entityName: source.name,
    ipAddress,
    userAgent,
  });

  return NextResponse.json(ok(data));
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json(err('Forbidden'), { status: 403 });

  const { id } = await params;
  const { data: source } = await supabase
    .from('data_sources').select('name').eq('id', id).single();
  if (!source) return NextResponse.json(err('Fuente no encontrada'), { status: 404 });

  // Soft delete
  const { error } = await supabase
    .from('data_sources')
    .update({ status: 'deleted', deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) return NextResponse.json(err(error.message), { status: 500 });

  const { ipAddress, userAgent } = getRequestMeta(request);
  await logAudit({
    userId: user.id,
    userEmail: user.email,
    action: 'delete_source',
    entityType: 'data_source',
    entityId: id,
    entityName: source.name,
    ipAddress,
    userAgent,
  });

  return NextResponse.json(ok({ deleted: true }));
}
