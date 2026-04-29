'use client';

import { useState } from 'react';
import LoginForm from '@/components/auth/LoginForm';
import RegisterForm from '@/components/auth/RegisterForm';

const MONTHS = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];

function buildDate() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2,'0')}.${MONTHS[d.getMonth()]}.${d.getFullYear()}`;
}

export default function LoginPage() {
  const [tab, setTab] = useState<'login' | 'register'>('login');

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <span className="text-white font-bold text-3xl tracking-tight">
            NEXOS<span className="text-brand-400">DATA</span>
          </span>
          <p className="text-slate-400 text-sm mt-1">Plataforma de inteligencia de datos</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">

          {/* Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setTab('login')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors
                ${tab === 'login'
                  ? 'text-brand-600 border-b-2 border-brand-600 bg-brand-50'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              Iniciar Sesión
            </button>
            <button
              onClick={() => setTab('register')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors
                ${tab === 'register'
                  ? 'text-brand-600 border-b-2 border-brand-600 bg-brand-50'
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Registrarse
            </button>
          </div>

          {/* Form */}
          <div className="px-8 pt-7 pb-6">
            {tab === 'login'
              ? <LoginForm />
              : <RegisterForm onSuccess={() => setTab('login')} />}
          </div>

          {/* Footer */}
          <div className="mx-6 mb-6 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3 text-center">
            <p className="text-xs text-slate-400">Sistema con autenticación Supabase y auditoría completa</p>
            <p className="text-xs text-slate-500 mt-1 font-semibold tracking-wide">
              {process.env.NEXT_PUBLIC_APP_VERSION} &bull; {buildDate()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
