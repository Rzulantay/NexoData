-- =============================================================
-- NEXOSDATA - Schema v1
-- Modelo de datos para plataforma de inteligencia de datos
-- =============================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- fuzzy search
CREATE EXTENSION IF NOT EXISTS "unaccent"; -- normalización de texto

-- =============================================================
-- TIPOS ENUMERADOS
-- =============================================================

CREATE TYPE user_role AS ENUM ('admin', 'analyst');
CREATE TYPE source_status AS ENUM ('active', 'inactive', 'deleted');
CREATE TYPE audit_action AS ENUM (
  'search',
  'view_profile',
  'upload_source',
  'activate_source',
  'deactivate_source',
  'delete_source',
  'delete_person',
  'deactivate_person',
  'download_report',
  'login',
  'logout'
);
CREATE TYPE file_type AS ENUM ('xlsx', 'csv', 'txt');

-- =============================================================
-- USERS (extiende auth.users de Supabase)
-- =============================================================

CREATE TABLE public.profiles (
  id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email        TEXT NOT NULL UNIQUE,
  full_name    TEXT,
  role         user_role NOT NULL DEFAULT 'analyst',
  is_active    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- FUENTES DE DATOS (data_sources)
-- Representa el origen lógico de datos (ej: "Padrón Electoral 2024")
-- =============================================================

CREATE TABLE public.data_sources (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  description   TEXT,
  source_type   TEXT NOT NULL DEFAULT 'file',  -- 'file' | 'api' | 'manual'
  status        source_status NOT NULL DEFAULT 'active',
  created_by    UUID REFERENCES public.profiles(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at    TIMESTAMPTZ
);

-- =============================================================
-- VERSIONES DE FUENTE (source_versions)
-- Cada carga de archivo genera una nueva versión
-- =============================================================

CREATE TABLE public.source_versions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id       UUID NOT NULL REFERENCES public.data_sources(id) ON DELETE CASCADE,
  version_number  INTEGER NOT NULL,
  file_name       TEXT NOT NULL,
  file_type       file_type NOT NULL,
  file_size_bytes BIGINT,
  row_count       INTEGER DEFAULT 0,
  column_mapping  JSONB NOT NULL DEFAULT '{}',  -- mapeo columna_origen -> campo_sistema
  status          source_status NOT NULL DEFAULT 'active',
  uploaded_by     UUID REFERENCES public.profiles(id),
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at    TIMESTAMPTZ,
  error_log       JSONB,                         -- errores de procesamiento
  UNIQUE (source_id, version_number)
);

-- =============================================================
-- PERSONAS (persons)
-- Entidad unificada - una por RUT
-- =============================================================

CREATE TABLE public.persons (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rut           TEXT NOT NULL UNIQUE,            -- RUT normalizado sin puntos ni guión: "12345678K"
  rut_display   TEXT NOT NULL,                   -- RUT formateado: "12.345.678-K"
  full_name     TEXT,                            -- nombre canónico (del registro más reciente/confiable)
  first_name    TEXT,
  last_name     TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  merged_into   UUID REFERENCES public.persons(id),  -- para deduplicación futura
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- índice de búsqueda precalculado
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('spanish',
      coalesce(rut, '') || ' ' ||
      coalesce(unaccent(full_name), '') || ' ' ||
      coalesce(unaccent(first_name), '') || ' ' ||
      coalesce(unaccent(last_name), '')
    )
  ) STORED
);

-- =============================================================
-- REGISTROS DE PERSONA (person_records)
-- Cada fila proveniente de una fuente/versión específica
-- =============================================================

CREATE TABLE public.person_records (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id         UUID NOT NULL REFERENCES public.persons(id) ON DELETE CASCADE,
  source_id         UUID NOT NULL REFERENCES public.data_sources(id),
  source_version_id UUID NOT NULL REFERENCES public.source_versions(id),
  rut_raw           TEXT NOT NULL,               -- RUT tal como vino en el archivo
  full_name_raw     TEXT,                        -- nombre tal como vino
  raw_data          JSONB NOT NULL DEFAULT '{}', -- fila completa del archivo original
  normalized_data   JSONB NOT NULL DEFAULT '{}', -- datos normalizados según mapeo
  is_active         BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- VEHÍCULOS (vehicles) - preparado para futuro
-- =============================================================

CREATE TABLE public.vehicles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id       UUID REFERENCES public.persons(id) ON DELETE SET NULL,
  source_id       UUID REFERENCES public.data_sources(id),
  source_version_id UUID REFERENCES public.source_versions(id),
  plate           TEXT,
  brand           TEXT,
  model           TEXT,
  year            INTEGER,
  raw_data        JSONB NOT NULL DEFAULT '{}',
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- INMUEBLES (properties) - preparado para futuro
-- =============================================================

CREATE TABLE public.properties (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_id       UUID REFERENCES public.persons(id) ON DELETE SET NULL,
  source_id       UUID REFERENCES public.data_sources(id),
  source_version_id UUID REFERENCES public.source_versions(id),
  address         TEXT,
  municipality    TEXT,
  region          TEXT,
  property_type   TEXT,
  raw_data        JSONB NOT NULL DEFAULT '{}',
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- CANDIDATOS DE DEDUPLICACIÓN (dedup_candidates)
-- Pares de personas potencialmente duplicadas
-- =============================================================

CREATE TABLE public.dedup_candidates (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  person_a_id     UUID NOT NULL REFERENCES public.persons(id),
  person_b_id     UUID NOT NULL REFERENCES public.persons(id),
  match_score     NUMERIC(5,4) NOT NULL,          -- 0.0000 a 1.0000
  match_reason    TEXT NOT NULL,                  -- 'exact_rut' | 'fuzzy_name' | 'combined'
  match_details   JSONB NOT NULL DEFAULT '{}',
  status          TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'confirmed' | 'rejected'
  resolved_by     UUID REFERENCES public.profiles(id),
  resolved_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (person_a_id, person_b_id)
);

-- =============================================================
-- AUDITORÍA (audit_logs)
-- Registro inmutable de todas las acciones del sistema
-- =============================================================

CREATE TABLE public.audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID REFERENCES public.profiles(id),
  user_email    TEXT,                             -- desnormalizado para preservar historial
  action        audit_action NOT NULL,
  entity_type   TEXT,                             -- 'person' | 'source' | 'source_version' | etc.
  entity_id     UUID,
  entity_name   TEXT,                             -- nombre legible del objeto afectado
  metadata      JSONB NOT NULL DEFAULT '{}',      -- datos adicionales específicos de la acción
  ip_address    INET,
  user_agent    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- ÍNDICES DE RENDIMIENTO
-- =============================================================

-- Personas
CREATE INDEX idx_persons_rut ON public.persons (rut);
CREATE INDEX idx_persons_search ON public.persons USING GIN (search_vector);
CREATE INDEX idx_persons_full_name_trgm ON public.persons USING GIN (full_name gin_trgm_ops);
CREATE INDEX idx_persons_is_active ON public.persons (is_active) WHERE is_active = true;

-- Registros
CREATE INDEX idx_person_records_person_id ON public.person_records (person_id);
CREATE INDEX idx_person_records_source_id ON public.person_records (source_id);
CREATE INDEX idx_person_records_source_version ON public.person_records (source_version_id);
CREATE INDEX idx_person_records_rut_raw ON public.person_records (rut_raw);

-- Fuentes
CREATE INDEX idx_source_versions_source_id ON public.source_versions (source_id);
CREATE INDEX idx_data_sources_status ON public.data_sources (status);

-- Auditoría
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs (user_id);
CREATE INDEX idx_audit_logs_action ON public.audit_logs (action);
CREATE INDEX idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- Vehículos e inmuebles
CREATE INDEX idx_vehicles_person_id ON public.vehicles (person_id);
CREATE INDEX idx_properties_person_id ON public.properties (person_id);

-- =============================================================
-- FUNCIONES DE UTILIDAD
-- =============================================================

-- Normaliza RUT: elimina puntos, guiones, espacios → uppercase
CREATE OR REPLACE FUNCTION normalize_rut(rut_input TEXT)
RETURNS TEXT AS $$
  SELECT UPPER(REGEXP_REPLACE(rut_input, '[.\-\s]', '', 'g'));
$$ LANGUAGE SQL IMMUTABLE;

-- Formatea RUT para display: 12345678K → 12.345.678-K
CREATE OR REPLACE FUNCTION format_rut(rut_normalized TEXT)
RETURNS TEXT AS $$
DECLARE
  body TEXT;
  dv   TEXT;
  formatted TEXT;
BEGIN
  IF LENGTH(rut_normalized) < 2 THEN
    RETURN rut_normalized;
  END IF;
  body := SUBSTRING(rut_normalized, 1, LENGTH(rut_normalized) - 1);
  dv   := SUBSTRING(rut_normalized, LENGTH(rut_normalized));
  formatted := REVERSE(
    REGEXP_REPLACE(REVERSE(body), '(\d{3})(?=\d)', '\1.', 'g')
  );
  RETURN formatted || '-' || dv;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger: actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_persons_updated_at
  BEFORE UPDATE ON public.persons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_data_sources_updated_at
  BEFORE UPDATE ON public.data_sources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Trigger: nuevo usuario → crear perfil automáticamente
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-incremento de versión por fuente
CREATE OR REPLACE FUNCTION next_source_version(p_source_id UUID)
RETURNS INTEGER AS $$
  SELECT COALESCE(MAX(version_number), 0) + 1
  FROM public.source_versions
  WHERE source_id = p_source_id;
$$ LANGUAGE SQL;

-- =============================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.person_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dedup_candidates ENABLE ROW LEVEL SECURITY;

-- Helper: obtener rol del usuario autenticado
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Profiles: cada usuario ve su propio perfil; admins ven todos
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR get_user_role() = 'admin');

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (id = auth.uid());

-- Personas: todos los usuarios autenticados pueden leer
CREATE POLICY "persons_authenticated_read" ON public.persons
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "persons_admin_write" ON public.persons
  FOR ALL USING (get_user_role() = 'admin');

-- Registros de persona: todos los autenticados pueden leer
CREATE POLICY "person_records_authenticated_read" ON public.person_records
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "person_records_admin_write" ON public.person_records
  FOR ALL USING (get_user_role() = 'admin');

-- Fuentes: lectura para todos; escritura solo admin
CREATE POLICY "sources_authenticated_read" ON public.data_sources
  FOR SELECT USING (auth.uid() IS NOT NULL AND status != 'deleted');

CREATE POLICY "sources_admin_write" ON public.data_sources
  FOR ALL USING (get_user_role() = 'admin');

CREATE POLICY "source_versions_authenticated_read" ON public.source_versions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "source_versions_admin_write" ON public.source_versions
  FOR ALL USING (get_user_role() = 'admin');

-- Auditoría: solo admins pueden leer; escritura via service_role
CREATE POLICY "audit_admin_read" ON public.audit_logs
  FOR SELECT USING (get_user_role() = 'admin');

-- Deduplicación: solo admins
CREATE POLICY "dedup_admin_all" ON public.dedup_candidates
  FOR ALL USING (get_user_role() = 'admin');

-- =============================================================
-- VISTAS ÚTILES
-- =============================================================

-- Vista consolidada de personas con conteo de fuentes
CREATE OR REPLACE VIEW public.v_persons_summary AS
SELECT
  p.id,
  p.rut,
  p.rut_display,
  p.full_name,
  p.first_name,
  p.last_name,
  p.is_active,
  p.created_at,
  p.updated_at,
  COUNT(DISTINCT pr.source_id) AS source_count,
  COUNT(pr.id) AS record_count,
  MAX(sv.uploaded_at) AS last_updated_from_source
FROM public.persons p
LEFT JOIN public.person_records pr ON pr.person_id = p.id AND pr.is_active = true
LEFT JOIN public.source_versions sv ON sv.id = pr.source_version_id
WHERE p.is_active = true
GROUP BY p.id;

-- Vista de estadísticas del sistema
CREATE OR REPLACE VIEW public.v_system_stats AS
SELECT
  (SELECT COUNT(*) FROM public.persons WHERE is_active = true) AS total_persons,
  (SELECT COUNT(*) FROM public.data_sources WHERE status = 'active') AS total_sources,
  (SELECT COUNT(*) FROM public.source_versions WHERE status = 'active') AS total_versions,
  (SELECT COUNT(*) FROM public.person_records WHERE is_active = true) AS total_records,
  (SELECT COUNT(*) FROM public.audit_logs WHERE created_at > NOW() - INTERVAL '24 hours') AS actions_last_24h;
