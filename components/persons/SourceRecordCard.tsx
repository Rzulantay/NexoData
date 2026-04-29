'use client';

import { useState } from 'react';
import { formatDateTime } from '@/lib/utils';
import type { DataSource, PersonRecord, SourceVersion } from '@/types';

interface Props {
  source: DataSource;
  records: (PersonRecord & { source_version: SourceVersion })[];
}

export default function SourceRecordCard({ source, records }: Props) {
  const [expanded, setExpanded] = useState(false);

  const latestRecord = records[0];
  const allFields = Object.entries(latestRecord.normalized_data);

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-slate-900">{source.name}</p>
            <p className="text-xs text-slate-500">
              v{latestRecord.source_version.version_number} ·{' '}
              {formatDateTime(latestRecord.created_at)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="badge-blue">{records.length} registro{records.length !== 1 ? 's' : ''}</span>
          <span
            className={`text-sm font-medium ${source.status === 'active' ? 'text-emerald-600' : 'text-slate-400'}`}
          >
            {source.status === 'active' ? 'Activa' : 'Inactiva'}
          </span>
          <svg
            className={`w-4 h-4 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Contenido expandido */}
      {expanded && (
        <div className="border-t border-slate-100 p-5">
          {allFields.length === 0 ? (
            <p className="text-sm text-slate-400">Sin datos normalizados disponibles</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4">
              {allFields.map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs text-slate-400 uppercase tracking-wide mb-0.5">
                    {key.replace(/_/g, ' ')}
                  </dt>
                  <dd className="text-sm font-medium text-slate-900 truncate">
                    {value === null || value === undefined || value === ''
                      ? <span className="text-slate-300">—</span>
                      : String(value)}
                  </dd>
                </div>
              ))}
            </div>
          )}

          {records.length > 1 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500 font-medium mb-2">
                Versiones históricas ({records.length - 1} anterior{records.length > 2 ? 'es' : ''})
              </p>
              <div className="space-y-2">
                {records.slice(1).map((rec) => (
                  <div key={rec.id} className="text-xs text-slate-400 flex items-center gap-2">
                    <span className="badge-gray">v{rec.source_version.version_number}</span>
                    <span>{formatDateTime(rec.created_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
