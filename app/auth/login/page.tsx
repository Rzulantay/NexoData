import { Metadata } from 'next';
import LoginForm from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Iniciar sesión' };

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="text-white font-bold text-3xl tracking-tight">
            NEXOS<span className="text-brand-400">DATA</span>
          </span>
          <p className="text-slate-400 text-sm mt-2">Plataforma de inteligencia de datos</p>
        </div>

        <div className="card p-8">
          <h1 className="text-xl font-bold text-slate-900 mb-6">Iniciar sesión</h1>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
