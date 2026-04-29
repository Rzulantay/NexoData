'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { SYSTEM_FIELDS } from '@/services/ingestion';
import type { UploadPreview, UploadResult } from '@/types';

type Step = 'select' | 'mapping' | 'confirm' | 'result';

interface Props {
  sourceId: string;
  sourceName: string;
}

const FIELD_LABELS: Record<string, string> = {
  rut: 'RUT (obligatorio)',
  first_name: 'Nombre',
  last_name: 'Apellido',
  full_name: 'Nombre completo',
  email: 'Email',
  phone: 'Teléfono',
  address: 'Dirección',
  municipality: 'Comuna',
  region: 'Región',
  birth_date: 'Fecha nacimiento',
  gender: 'Género',
  nationality: 'Nacionalidad',
  occupation: 'Ocupación',
  _ignore: 'Ignorar columna',
};

export default function UploadWizard({ sourceId, sourceName }: Props) {
  const [step, setStep] = useState<Step>('select');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<UploadPreview | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      setPreview(null);
      setError('');
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setPreview(null); setError(''); }
  }, []);

  const handlePreview = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('action', 'preview');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error?.message ?? 'Error');
      setPreview(json.data);
      // Auto-map columns with obvious matches
      const autoMap: Record<string, string> = {};
      for (const col of json.data.columns) {
        const lower = col.toLowerCase().replace(/\s/g, '_');
        const match = SYSTEM_FIELDS.find(
          (f) => f === lower || lower.includes(f) || f.includes(lower)
        );
        autoMap[col] = match ?? '_ignore';
      }
      setMapping(autoMap);
      setStep('mapping');
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async () => {
    if (!file || !preview) return;
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('action', 'process');
      fd.append('source_id', sourceId);
      fd.append('column_mapping', JSON.stringify(mapping));
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || json.error) throw new Error(json.error?.message ?? 'Error procesando');
      setResult(json.data);
      setStep('result');
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const hasRutMapping = Object.values(mapping).includes('rut');

  return (
    <div className="space-y-6">
      {/* Stepper */}
      <div className="flex items-center gap-2">
        {(['select', 'mapping', 'confirm', 'result'] as Step[]).map((s, i) => {
          const steps = ['select', 'mapping', 'confirm', 'result'];
          const current = steps.indexOf(step);
          const idx = steps.indexOf(s);
          const labels = ['Seleccionar', 'Mapear', 'Confirmar', 'Resultado'];
          return (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                ${idx < current ? 'bg-brand-600 text-white' :
                  idx === current ? 'bg-brand-600 text-white ring-4 ring-brand-100' :
                  'bg-slate-200 text-slate-500'}`}>
                {idx < current ? '✓' : i + 1}
              </div>
              <span className={`text-sm ${idx === current ? 'font-medium text-slate-900' : 'text-slate-400'}`}>
                {labels[i]}
              </span>
              {i < 3 && <div className="w-8 h-0.5 bg-slate-200" />}
            </div>
          );
        })}
      </div>

      {/* Step: Select file */}
      {step === 'select' && (
        <div className="card p-6">
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="border-2 border-dashed border-slate-300 rounded-xl p-12 text-center hover:border-brand-400 transition-colors"
          >
            <svg className="w-12 h-12 text-slate-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            <p className="text-slate-600 font-medium mb-1">
              {file ? file.name : 'Arrastra o selecciona un archivo'}
            </p>
            <p className="text-slate-400 text-sm mb-4">Excel (.xlsx), CSV, TXT</p>
            <label className="btn-secondary cursor-pointer">
              <input
                type="file"
                className="hidden"
                accept=".xlsx,.xls,.csv,.txt"
                onChange={handleFileChange}
              />
              Seleccionar archivo
            </label>
          </div>

          {file && (
            <div className="mt-4 p-4 bg-slate-50 rounded-lg flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">{file.name}</p>
                <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <button
                onClick={handlePreview}
                disabled={loading}
                className="btn-primary"
              >
                {loading ? 'Analizando...' : 'Siguiente'}
              </button>
            </div>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      )}

      {/* Step: Column mapping */}
      {step === 'mapping' && preview && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Mapeo de columnas</h2>
          <p className="text-sm text-slate-500 mb-5">
            {preview.row_count.toLocaleString('es-CL')} filas detectadas. Asigna cada columna al campo del sistema.
          </p>

          <div className="space-y-3 mb-6">
            {preview.columns.map((col) => (
              <div key={col} className="flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{col}</p>
                  {preview.sample_rows[0]?.[col] !== undefined && (
                    <p className="text-xs text-slate-400 truncate">
                      Ej: {String(preview.sample_rows[0][col] ?? '')}
                    </p>
                  )}
                </div>
                <select
                  value={mapping[col] ?? '_ignore'}
                  onChange={(e) => setMapping((m) => ({ ...m, [col]: e.target.value }))}
                  className={`input w-52 ${mapping[col] === 'rut' ? 'border-brand-500 ring-1 ring-brand-500' : ''}`}
                >
                  {SYSTEM_FIELDS.map((f) => (
                    <option key={f} value={f}>{FIELD_LABELS[f] ?? f}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {!hasRutMapping && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-4">
              Debes mapear al menos una columna como <strong>RUT</strong>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStep('select')} className="btn-secondary">Atrás</button>
            <button
              onClick={() => setStep('confirm')}
              disabled={!hasRutMapping}
              className="btn-primary"
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      {/* Step: Confirm */}
      {step === 'confirm' && preview && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Confirmar carga</h2>
          <div className="bg-slate-50 rounded-lg p-4 space-y-2 mb-6 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Fuente</span>
              <span className="font-medium text-slate-900">{sourceName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Archivo</span>
              <span className="font-medium text-slate-900">{preview.file_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Filas a procesar</span>
              <span className="font-medium text-slate-900">{preview.row_count.toLocaleString('es-CL')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Columnas mapeadas</span>
              <span className="font-medium text-slate-900">
                {Object.values(mapping).filter((v) => v !== '_ignore').length} de {preview.columns.length}
              </span>
            </div>
          </div>

          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

          <div className="flex gap-3">
            <button onClick={() => setStep('mapping')} className="btn-secondary">Atrás</button>
            <button
              onClick={handleProcess}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? 'Procesando...' : 'Confirmar y cargar'}
            </button>
          </div>
        </div>
      )}

      {/* Step: Result */}
      {step === 'result' && result && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Carga completada</h2>
              <p className="text-sm text-slate-500">Versión {result.version_number}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Procesadas', value: result.processed, color: 'text-slate-900' },
              { label: 'Creadas', value: result.created, color: 'text-emerald-700' },
              { label: 'Actualizadas', value: result.updated, color: 'text-brand-700' },
              { label: 'Errores', value: result.errors, color: 'text-red-700' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-50 rounded-lg p-3 text-center">
                <p className={`text-2xl font-bold ${color}`}>{value.toLocaleString('es-CL')}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {result.error_details.length > 0 && (
            <details className="mb-4">
              <summary className="text-sm text-red-600 cursor-pointer">
                Ver {result.error_details.length} errores
              </summary>
              <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                {result.error_details.map((e, i) => (
                  <p key={i} className="text-xs text-slate-600">
                    Fila {e.row}: {e.message}
                  </p>
                ))}
              </div>
            </details>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => router.push('/admin/sources')}
              className="btn-primary"
            >
              Ver fuentes
            </button>
            <button
              onClick={() => { setStep('select'); setFile(null); setPreview(null); setResult(null); }}
              className="btn-secondary"
            >
              Nueva carga
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
