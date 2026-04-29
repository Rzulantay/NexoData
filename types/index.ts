// =============================================================
// NEXOSDATA - Type Definitions
// =============================================================

export type UserRole = 'admin' | 'analyst';
export type SourceStatus = 'active' | 'inactive' | 'deleted';
export type FileType = 'xlsx' | 'csv' | 'txt';
export type AuditAction =
  | 'search'
  | 'view_profile'
  | 'upload_source'
  | 'activate_source'
  | 'deactivate_source'
  | 'delete_source'
  | 'delete_person'
  | 'deactivate_person'
  | 'download_report'
  | 'login'
  | 'logout';

// ---- Entities ----

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DataSource {
  id: string;
  name: string;
  description: string | null;
  source_type: string;
  status: SourceStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface SourceVersion {
  id: string;
  source_id: string;
  version_number: number;
  file_name: string;
  file_type: FileType;
  file_size_bytes: number | null;
  row_count: number;
  column_mapping: Record<string, string>;
  status: SourceStatus;
  uploaded_by: string | null;
  uploaded_at: string;
  processed_at: string | null;
  error_log: unknown | null;
}

export interface Person {
  id: string;
  rut: string;
  rut_display: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
  merged_into: string | null;
  created_at: string;
  updated_at: string;
}

export interface PersonRecord {
  id: string;
  person_id: string;
  source_id: string;
  source_version_id: string;
  rut_raw: string;
  full_name_raw: string | null;
  raw_data: Record<string, unknown>;
  normalized_data: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  action: AuditAction;
  entity_type: string | null;
  entity_id: string | null;
  entity_name: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

// ---- Aggregated / View types ----

export interface PersonSummary {
  id: string;
  rut: string;
  rut_display: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  source_count: number;
  record_count: number;
  last_updated_from_source: string | null;
}

export interface PersonProfile extends Person {
  records: (PersonRecord & {
    source: DataSource;
    source_version: SourceVersion;
  })[];
}

export interface DataSourceWithVersions extends DataSource {
  versions: SourceVersion[];
  latest_version: SourceVersion | null;
}

export interface SystemStats {
  total_persons: number;
  total_sources: number;
  total_versions: number;
  total_records: number;
  actions_last_24h: number;
}

// ---- Search ----

export interface SearchParams {
  query: string;
  mode: 'rut' | 'name' | 'auto';
  page?: number;
  pageSize?: number;
}

export interface SearchResult {
  persons: PersonSummary[];
  total: number;
  page: number;
  pageSize: number;
  query: string;
  mode: string;
}

// ---- Upload ----

export interface ColumnMapping {
  [sourceColumn: string]: string; // maps to system field name
}

export interface UploadPreview {
  file_name: string;
  file_type: FileType;
  row_count: number;
  columns: string[];
  sample_rows: Record<string, unknown>[];
}

export interface UploadResult {
  source_id: string;
  source_version_id: string;
  version_number: number;
  processed: number;
  created: number;
  updated: number;
  errors: number;
  error_details: { row: number; message: string }[];
}

// ---- API Response wrappers ----

export interface ApiSuccess<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: {
    message: string;
    code?: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;
