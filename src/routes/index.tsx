import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // Temporary cast until login route exists
    throw redirect({
      to: '/login' as '/dashboard',
    });
  },
});
