'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { cn, looksLikeRut } from '@/lib/utils';

interface SearchBarProps {
  defaultValue?: string;
  autoFocus?: boolean;
  size?: 'sm' | 'lg';
}

export default function SearchBar({ defaultValue = '', autoFocus, size = 'sm' }: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    startTransition(() => {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    });
  };

  const isRut = looksLikeRut(query);

  return (
    <form onSubmit={handleSubmit} className="flex gap-3">
      <div className="relative flex-1">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="RUT o nombre..."
          autoFocus={autoFocus}
          className={cn(
            'input pl-10 pr-24',
            size === 'lg' && 'py-3 text-base'
          )}
        />
        {query && (
          <div className="absolute inset-y-0 right-3 flex items-center">
            <span className={cn('text-xs font-medium', isRut ? 'text-brand-600' : 'text-slate-400')}>
              {isRut ? 'RUT' : 'Nombre'}
            </span>
          </div>
        )}
      </div>
      <button
        type="submit"
        disabled={isPending || !query.trim()}
        className={cn('btn-primary', size === 'lg' && 'px-6 py-3 text-base')}
      >
        {isPending ? 'Buscando...' : 'Buscar'}
      </button>
    </form>
  );
}
