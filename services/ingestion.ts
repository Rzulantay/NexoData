import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { normalizeRut, formatRut, isValidRut } from '@/lib/utils';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ColumnMapping, UploadPreview, UploadResult, FileType } from '@/types';

// Known field names the system understands
export const SYSTEM_FIELDS = [
  'rut',
  'first_name',
  'last_name',
  'full_name',
  'email',
  'phone',
  'address',
  'municipality',
  'region',
  'birth_date',
  'gender',
  'nationality',
  'occupation',
  '_ignore',
] as const;

export type SystemField = (typeof SYSTEM_FIELDS)[number];

function detectFileType(fileName: string): FileType {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
  if (ext === 'csv') return 'csv';
  return 'txt';
}

function parseFile(buffer: Buffer, fileType: FileType): Record<string, unknown>[] {
  if (fileType === 'xlsx') {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { defval: '' }) as Record<string, unknown>[];
  }

  const text = buffer.toString('utf-8');
  const delimiter = fileType === 'csv' ? ',' : '\t';
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    delimiter,
    transformHeader: (h) => h.trim(),
  });
  return result.data;
}

export async function previewFile(
  buffer: Buffer,
  fileName: string
): Promise<UploadPreview> {
  const fileType = detectFileType(fileName);
  const rows = parseFile(buffer, fileType);
  const sample = rows.slice(0, 5);
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return {
    file_name: fileName,
    file_type: fileType,
    row_count: rows.length,
    columns,
    sample_rows: sample,
  };
}

export async function processUpload(
  buffer: Buffer,
  fileName: string,
  sourceId: string,
  columnMapping: ColumnMapping,
  uploadedBy: string
): Promise<UploadResult> {
  const admin = createAdminClient();
  const fileType = detectFileType(fileName);
  const rows = parseFile(buffer, fileType);

  // Determine next version number
  const { data: versionData } = await admin.rpc('next_source_version', {
    p_source_id: sourceId,
  });
  const versionNumber: number = versionData ?? 1;

  // Create source_version record
  const { data: sv, error: svError } = await admin
    .from('source_versions')
    .insert({
      source_id: sourceId,
      version_number: versionNumber,
      file_name: fileName,
      file_type: fileType,
      file_size_bytes: buffer.length,
      row_count: rows.length,
      column_mapping: columnMapping,
      uploaded_by: uploadedBy,
    })
    .select()
    .single();

  if (svError || !sv) throw new Error('Error creando versión: ' + svError?.message);

  const result: UploadResult = {
    source_id: sourceId,
    source_version_id: sv.id,
    version_number: versionNumber,
    processed: rows.length,
    created: 0,
    updated: 0,
    errors: 0,
    error_details: [],
  };

  // Identify RUT column
  const rutSourceCol = Object.entries(columnMapping).find(([, v]) => v === 'rut')?.[0];
  if (!rutSourceCol) throw new Error('El mapeo debe incluir una columna RUT');

  // Process rows in batches
  const BATCH = 100;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);

    for (const row of batch) {
      const rowIndex = i + rows.indexOf(row) + 2;
      try {
        const rutRaw = String(row[rutSourceCol] ?? '').trim();
        if (!rutRaw) continue;

        const rutNorm = normalizeRut(rutRaw);
        if (!isValidRut(rutNorm)) {
          result.errors++;
          result.error_details.push({ row: rowIndex, message: `RUT inválido: ${rutRaw}` });
          continue;
        }

        // Build normalized data
        const normalizedData: Record<string, unknown> = {};
        for (const [srcCol, sysField] of Object.entries(columnMapping)) {
          if (sysField === '_ignore' || sysField === 'rut') continue;
          normalizedData[sysField] = row[srcCol] ?? null;
        }

        // Compute full_name if not mapped but first/last are
        const fullNameMapped = columnMapping[Object.keys(columnMapping).find(k => columnMapping[k] === 'full_name') ?? ''];
        if (!fullNameMapped && normalizedData.first_name && normalizedData.last_name) {
          normalizedData.full_name = `${normalizedData.first_name} ${normalizedData.last_name}`;
        }

        const rutDisplay = formatRut(rutNorm);

        // Upsert person
        const { data: existingPerson } = await admin
          .from('persons')
          .select('id')
          .eq('rut', rutNorm)
          .single();

        let personId: string;
        if (existingPerson) {
          personId = existingPerson.id;
          // Update canonical name if available
          if (normalizedData.full_name) {
            await admin
              .from('persons')
              .update({
                full_name: normalizedData.full_name as string,
                first_name: (normalizedData.first_name as string) ?? null,
                last_name: (normalizedData.last_name as string) ?? null,
              })
              .eq('id', personId);
          }
          result.updated++;
        } else {
          const { data: newPerson, error: pErr } = await admin
            .from('persons')
            .insert({
              rut: rutNorm,
              rut_display: rutDisplay,
              full_name: (normalizedData.full_name as string) ?? null,
              first_name: (normalizedData.first_name as string) ?? null,
              last_name: (normalizedData.last_name as string) ?? null,
            })
            .select()
            .single();

          if (pErr || !newPerson) {
            result.errors++;
            result.error_details.push({ row: rowIndex, message: pErr?.message ?? 'Error creando persona' });
            continue;
          }
          personId = newPerson.id;
          result.created++;
        }

        // Insert person_record
        await admin.from('person_records').insert({
          person_id: personId,
          source_id: sourceId,
          source_version_id: sv.id,
          rut_raw: rutRaw,
          full_name_raw: (row[Object.keys(columnMapping).find(k => columnMapping[k] === 'full_name') ?? ''] as string) ?? null,
          raw_data: row,
          normalized_data: normalizedData,
        });
      } catch (e) {
        result.errors++;
        result.error_details.push({ row: rowIndex, message: String(e) });
      }
    }
  }

  // Mark version as processed
  await admin.from('source_versions').update({ processed_at: new Date().toISOString() }).eq('id', sv.id);

  return result;
}
