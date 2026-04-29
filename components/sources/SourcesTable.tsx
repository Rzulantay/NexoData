'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatDateTime, formatFileSize } from '@/lib/utils';
import type { DataSourceWithVersions } from '@/types';

interface Props {
  sources: DataSourceWithVersions[];
}

export default function SourcesTable({ sources }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!sources.length) {
    return (
      <div className="card p-12 text-center">
        <p className="text-slate-500">No hay fuentes de datos. Crea la primera.</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="divide-y divide-slate-100">
        {sources.map((source) => {
          const latestVersion = source.versions?.sort((a, b) => b.version_number - a.version_number)[0];
          const isExpanded = expandedId === source.id;

          return (
            <div key={source.id}>
              {/* Source row */}
              <div className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center flex-shrink-0">
                      <svg className="w-4 h-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{source.name}</span>
                        <span className={source.status === 'active' ? 'badge-green' : 'badge-yellow'}>
                          {source.status === 'active' ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                      {source.description && (
                        <p className="text-sm text-slate-500 truncate">{source.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-slate-400">Versiones</p>
                      <p className="font-semibold text-slate-700">{source.versions?.length ?? 0}</p>
                    </div>
                    {latestVersion && (
                      <div className="text-right hidden md:block">
                        <p className="text-xs text-slate-400">Última carga</p>
                        <p className="text-sm text-slate-600">{formatDateTime(latestVersion.uploaded_at)}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/sources/${source.id}/upload`}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        Cargar datos
                      </Link>
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : source.id)}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        Versiones
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Versions panel */}
              {isExpanded && source.versions?.length > 0 && (
                <div className="bg-slate-50 border-t border-slate-100 px-5 py-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                    Historial de versiones
                  </p>
                  <div className="space-y-2">
                    {source.versions
                      .sort((a, b) => b.version_number - a.version_number)
                      .map((v) => (
                        <div key={v.id} className="flex items-center gap-4 text-sm">
                          <span className="badge-gray font-mono">v{v.version_number}</span>
                          <span className="text-slate-700 flex-1">{v.file_name}</span>
                          <span className="text-slate-400">{v.file_size_bytes ? formatFileSize(v.file_size_bytes) : '—'}</span>
                          <span className="text-slate-400">{v.row_count.toLocaleString('es-CL')} filas</span>
                          <span className={v.status === 'active' ? 'badge-green' : 'badge-yellow'}>
                            {v.status === 'active' ? 'Activa' : 'Inactiva'}
                          </span>
                          <span className="text-slate-400">{formatDateTime(v.uploaded_at)}</span>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
