import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';
import Logo from '../components/Logo';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-page)] px-4 text-center">
      <Logo size={56} />
      <h1 className="mt-6 text-5xl font-extrabold text-[var(--text-strong)]">404</h1>
      <p className="mt-2 text-base text-[var(--text-muted)]">The page you are looking for does not exist.</p>
      <button
        onClick={() => navigate('/')}
        className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
      >
        <Home className="w-4 h-4" />
        Go Home
      </button>
    </div>
  );
}
