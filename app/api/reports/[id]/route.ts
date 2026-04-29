import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getPersonProfile } from '@/services/persons';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { err } from '@/lib/utils';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { id } = await params;
  const profile = await getPersonProfile(id);
  if (!profile) return NextResponse.json(err('Persona no encontrada'), { status: 404 });

  const report = {
    meta: {
      generated_at: new Date().toISOString(),
      generated_by: user.email,
      platform: 'NEXOSDATA',
    },
    person: {
      rut: profile.rut_display,
      full_name: profile.full_name,
      first_name: profile.first_name,
      last_name: profile.last_name,
      is_active: profile.is_active,
      created_at: profile.created_at,
    },
    sources_count: new Set(profile.records.map((r) => r.source_id)).size,
    records_count: profile.records.length,
    sources: Object.entries(
      profile.records.reduce<Record<string, typeof profile.records>>(
        (acc, rec) => {
          const key = rec.source_id;
          if (!acc[key]) acc[key] = [];
          acc[key].push(rec);
          return acc;
        },
        {}
      )
    ).map(([, records]) => ({
      source_name: records[0].source.name,
      source_status: records[0].source.status,
      latest_version: records[0].source_version.version_number,
      record_count: records.length,
      latest_data: records[0].normalized_data,
    })),
  };

  const { ipAddress, userAgent } = getRequestMeta(request);
  await logAudit({
    userId: user.id,
    userEmail: user.email,
    action: 'download_report',
    entityType: 'person',
    entityId: id,
    entityName: profile.full_name ?? profile.rut_display,
    ipAddress,
    userAgent,
  });

  return new NextResponse(JSON.stringify(report, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="nexosdata-${id}.json"`,
    },
  });
}
