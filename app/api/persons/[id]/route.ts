import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPersonProfile } from '@/services/persons';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { ok, err } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(err('No autorizado', 'UNAUTHORIZED'), { status: 401 });
  }

  const { id } = await params;
  const profile = await getPersonProfile(id);

  if (!profile) {
    return NextResponse.json(err('Persona no encontrada', 'NOT_FOUND'), { status: 404 });
  }

  const { ipAddress, userAgent } = getRequestMeta(request);
  await logAudit({
    userId: user.id,
    userEmail: user.email,
    action: 'view_profile',
    entityType: 'person',
    entityId: id,
    entityName: profile.full_name ?? profile.rut_display,
    ipAddress,
    userAgent,
  });

  return NextResponse.json(ok(profile));
}
