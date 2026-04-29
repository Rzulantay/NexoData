import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchPersons } from '@/services/search';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { ok, err } from '@/lib/utils';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(err('No autorizado', 'UNAUTHORIZED'), { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? '';
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'));
  const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') ?? '20')));

  if (!query.trim()) {
    return NextResponse.json(err('Query requerida', 'MISSING_QUERY'), { status: 400 });
  }

  try {
    const result = await searchPersons(query, page, pageSize);
    const { ipAddress, userAgent } = getRequestMeta(request);

    await logAudit({
      userId: user.id,
      userEmail: user.email,
      action: 'search',
      metadata: { query, mode: result.mode, total: result.total, page },
      ipAddress,
      userAgent,
    });

    return NextResponse.json(ok(result));
  } catch (e) {
    console.error('[search]', e);
    return NextResponse.json(err('Error en búsqueda'), { status: 500 });
  }
}
