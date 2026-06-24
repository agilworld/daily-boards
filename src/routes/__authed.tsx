import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { useSession } from '../hooks/use-session';
import { AppShell } from '../components/layout/AppShell';

export const Route = createFileRoute('/__authed')({
  beforeLoad: async ({ location }) => {
    // Auth guard for protected routes
    const session = localStorage.getItem('daily-boards-session');
    if (!session) {
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
        },
      } as any);
    }
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { isLoading } = useSession();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <div className="text-center">
          <div className="border-accent-500 mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2" />
          <p className="text-neutral-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
