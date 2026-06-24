import { createFileRoute } from '@tanstack/react-router';
import { useSession } from '../hooks/use-session';
import * as auth from '../lib/auth/auth.service';

export const Route = createFileRoute('/__authed/settings')({
  component: Settings,
});

function Settings() {
  const { session } = useSession();

  const handleLogout = async () => {
    await auth.logout();
    window.location.href = '/login';
  };

  const handleClearCache = async () => {
    if (confirm('Are you sure you want to clear all cached data?')) {
      localStorage.clear();
      if (confirm('Cache cleared. Would you like to log out?')) {
        await handleLogout();
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Settings</h2>
        <p className="mt-1 text-neutral-600">Manage your account and preferences</p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Profile section */}
        <div className="rounded-lg border-2 border-neutral-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-neutral-900">Profile</h3>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-neutral-700">Username</label>
              <p className="mt-1 text-neutral-900">{session?.username || 'Unknown'}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-700">Email</label>
              <p className="mt-1 text-neutral-900">{session?.email || 'Unknown'}</p>
            </div>
          </div>
        </div>

        {/* Cache section */}
        <div className="rounded-lg border-2 border-neutral-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-neutral-900">Cache & Data</h3>
          <p className="mb-4 text-sm text-neutral-600">
            This app stores data locally in your browser. Clearing the cache will remove all your
            feeds and articles.
          </p>
          <button
            onClick={handleClearCache}
            className="rounded-md border-2 border-red-200 px-4 py-2 text-sm text-red-600 transition-colors hover:bg-red-50"
          >
            Clear Cache
          </button>
        </div>

        {/* About section */}
        <div className="rounded-lg border-2 border-neutral-200 bg-white p-6">
          <h3 className="mb-4 text-lg font-semibold text-neutral-900">About</h3>
          <div className="space-y-2 text-sm text-neutral-600">
            <p>
              <span className="font-medium text-neutral-900">Version:</span> 0.0.1 (MVP)
            </p>
            <p>
              <span className="font-medium text-neutral-900">Mode:</span> Local-only demo
            </p>
            <p className="mt-4 text-xs text-neutral-500">
              Note: This is a demo application using local storage. Data is not synced across
              devices and is not suitable for production use.
            </p>
          </div>
        </div>

        {/* Logout button */}
        <button
          onClick={handleLogout}
          className="rounded-md bg-red-500 px-6 py-3 text-white transition-colors hover:bg-red-600"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
