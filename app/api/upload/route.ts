import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { previewFile, processUpload } from '@/services/ingestion';
import { logAudit, getRequestMeta } from '@/lib/audit';
import { ok, err } from '@/lib/utils';

// Preview endpoint — returns columns + sample rows without persisting
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json(err('Forbidden'), { status: 403 });

  return NextResponse.json(err('Use POST to preview'), { status: 405 });
}

// Upload + process
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json(err('No autorizado'), { status: 401 });

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single();
  if (profile?.role !== 'admin') return NextResponse.json(err('Forbidden'), { status: 403 });

  const formData = await request.formData();
  const file = formData.get('file') as File | null;
  const action = formData.get('action') as string; // 'preview' | 'process'
  const sourceId = formData.get('source_id') as string | null;
  const columnMappingRaw = formData.get('column_mapping') as string | null;

  if (!file) return NextResponse.json(err('Archivo requerido'), { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());

  if (action === 'preview') {
    const preview = await previewFile(buffer, file.name);
    return NextResponse.json(ok(preview));
  }

  if (action === 'process') {
    if (!sourceId) return NextResponse.json(err('source_id requerido'), { status: 400 });
    if (!columnMappingRaw) return NextResponse.json(err('column_mapping requerido'), { status: 400 });

    let columnMapping: Record<string, string>;
    try {
      columnMapping = JSON.parse(columnMappingRaw);
    } catch {
      return NextResponse.json(err('column_mapping JSON inválido'), { status: 400 });
    }

    try {
      const result = await processUpload(buffer, file.name, sourceId, columnMapping, user.id);
      const { ipAddress, userAgent } = getRequestMeta(request);

      await logAudit({
        userId: user.id,
        userEmail: user.email,
        action: 'upload_source',
        entityType: 'source_version',
        entityId: result.source_version_id,
        entityName: file.name,
        metadata: {
          source_id: sourceId,
          version_number: result.version_number,
          processed: result.processed,
          created: result.created,
          updated: result.updated,
          errors: result.errors,
        },
        ipAddress,
        userAgent,
      });

      return NextResponse.json(ok(result));
    } catch (e) {
      console.error('[upload]', e);
      return NextResponse.json(err(String(e)), { status: 500 });
    }
  }

  return NextResponse.json(err('action debe ser preview o process'), { status: 400 });
}
