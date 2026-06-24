import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/__authed/favorites')({
  component: Favorites,
});

function Favorites() {
  // Placeholder - will be implemented in Phase 6
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-900">Favorites</h2>
        <p className="mt-1 text-neutral-600">Your saved articles</p>
      </div>
      <div className="py-20 text-center text-neutral-600">
        <p>No favorites yet. Star articles to save them here.</p>
      </div>
    </div>
  );
}
