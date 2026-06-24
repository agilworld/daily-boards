import { Outlet, Link } from '@tanstack/react-router';
import { LayoutDashboard, Rss, Star, Settings, Plus } from 'lucide-react';
import { useState } from 'react';
import { AddFeedDialog } from '../feeds/AddFeedDialog';

interface AppShellProps {
  children?: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [addFeedOpen, setAddFeedOpen] = useState(false);
  const session = localStorage.getItem('daily-boards-session');
  const username = session ? JSON.parse(session).username : 'User';

  return (
    <>
      <AddFeedDialog open={addFeedOpen} onClose={() => setAddFeedOpen(false)} />

      <div className="flex h-screen bg-neutral-50">
        {/* Sidebar */}
        <nav className="flex w-16 flex-shrink-0 flex-col items-center gap-6 bg-neutral-900 py-6">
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

          <div className="bg-accent-600 hover:bg-accent-700 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-lg font-semibold text-white transition-colors">
            {username[0].toUpperCase()}
          </div>
        </nav>

        {/* Main content */}
        <main className="flex-1 overflow-hidden">
          <div className="flex h-full flex-col">
            {/* Top bar */}
            <header className="flex h-16 flex-shrink-0 items-center justify-between border-b-2 border-neutral-200 bg-white px-8">
              <h1 className="text-xl font-semibold text-neutral-900">Daily Boards</h1>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setAddFeedOpen(true)}
                  className="bg-accent-500 hover:bg-accent-600 flex items-center gap-2 rounded-md px-4 py-2 text-white transition-colors"
                >
                  <Plus size={18} />
                  Add Feed
                </button>
              </div>
            </header>

            {/* Content area */}
            <div className="flex-1 overflow-auto p-8">{children || <Outlet />}</div>
          </div>
        </main>
      </div>
    </>
  );
}
