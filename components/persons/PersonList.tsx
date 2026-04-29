import Link from 'next/link';
import { formatDate } from '@/lib/utils';
import type { PersonSummary } from '@/types';

interface Props {
  persons: PersonSummary[];
  query: string;
  total: number;
  page: number;
  pageSize: number;
}

function PersonRow({ person }: { person: PersonSummary }) {
  return (
    <Link
      href={`/persons/${person.id}`}
      className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors group"
    >
      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
        <span className="text-brand-700 font-semibold text-sm">
          {(person.full_name ?? '?').charAt(0).toUpperCase()}
        </span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-900 group-hover:text-brand-700 transition-colors">
          {person.full_name ?? 'Sin nombre'}
        </p>
        <p className="text-sm text-slate-500">{person.rut_display}</p>
      </div>

      {/* Metadata */}
      <div className="flex items-center gap-6 text-sm text-slate-500">
        <div className="text-right hidden sm:block">
          <p className="text-xs text-slate-400">Fuentes</p>
          <p className="font-medium text-slate-700">{person.source_count}</p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-xs text-slate-400">Registros</p>
          <p className="font-medium text-slate-700">{person.record_count}</p>
        </div>
        <div className="text-right hidden lg:block">
          <p className="text-xs text-slate-400">Actualizado</p>
          <p>{formatDate(person.updated_at)}</p>
        </div>
        <svg className="w-4 h-4 text-slate-300 group-hover:text-brand-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </Link>
  );
}

export default function PersonList({ persons, query, total, page, pageSize }: Props) {
  if (!query) return null;

  if (persons.length === 0) {
    return (
      <div className="card p-10 text-center">
        <p className="text-slate-600 font-medium">No se encontraron resultados</p>
        <p className="text-slate-400 text-sm mt-1">
          Intenta con otro RUT, nombre o verifica el formato
        </p>
      </div>
    );
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      <div className="card overflow-hidden">
        <div className="divide-y divide-slate-100">
          {persons.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </div>
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-slate-500">
            Página {page} de {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/search?q=${encodeURIComponent(query)}&page=${page - 1}`}
                className="btn-secondary"
              >
                Anterior
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/search?q=${encodeURIComponent(query)}&page=${page + 1}`}
                className="btn-primary"
              >
                Siguiente
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
