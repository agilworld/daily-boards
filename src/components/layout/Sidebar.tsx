import { Link } from '@tanstack/react-router';
import { LayoutDashboard, Rss, Star, Settings, LogOut } from 'lucide-react';

export function Sidebar() {
  const handleLogout = () => {
    localStorage.removeItem('daily-boards-session');
    window.location.href = '/login';
  };

  return (
    <nav className="flex w-16 flex-col items-center gap-6 bg-neutral-900 py-6">
      <Link
        to="/dashboard"
        className="rounded-lg p-3 text-white transition-colors hover:bg-neutral-800"
        activeProps={{ className: 'p-3 text-white bg-accent-600 rounded-lg' }}
      >
        <LayoutDashboard size={24} />
      </Link>

      <Link
        to="/feeds"
        className="rounded-lg p-3 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
        activeProps={{ className: 'p-3 text-white bg-accent-600 rounded-lg' }}
      >
        <Rss size={24} />
      </Link>

      <Link
        to="/favorites"
        className="rounded-lg p-3 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
        activeProps={{ className: 'p-3 text-white bg-accent-600 rounded-lg' }}
      >
        <Star size={24} />
      </Link>

      <div className="flex-1" />

      <Link
        to="/settings"
        className="rounded-lg p-3 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
        activeProps={{ className: 'p-3 text-white bg-accent-600 rounded-lg' }}
      >
        <Settings size={24} />
      </Link>

      <button
        onClick={handleLogout}
        className="rounded-lg p-3 text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-red-400"
      >
        <LogOut size={24} />
      </button>
    </nav>
  );
}
