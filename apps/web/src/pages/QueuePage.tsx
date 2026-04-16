import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { PostCard } from '../components/posts/PostCard';
import type { Post } from '@socialforge/shared';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

type Status = 'draft' | 'approved' | 'scheduled' | 'published';

const COLUMNS: { status: Status; label: string; color: string }[] = [
  { status: 'draft', label: 'Drafts', color: 'text-yellow-700' },
  { status: 'approved', label: 'Approved', color: 'text-green-700' },
  { status: 'scheduled', label: 'Scheduled', color: 'text-blue-700' },
  { status: 'published', label: 'Published', color: 'text-gray-600' },
];

export function QueuePage() {
  const { data: posts = [], isLoading } = useQuery<Post[]>({
    queryKey: ['posts'],
    queryFn: () => api.posts.list() as Promise<Post[]>,
  });

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">Loading posts…</p>
      </div>
    );
  }

  const grouped = COLUMNS.reduce(
    (acc, col) => {
      acc[col.status] = posts.filter((p) => p.status === col.status);
      return acc;
    },
    {} as Record<Status, Post[]>,
  );

  const hasAny = posts.length > 0;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Queue</h1>
          <p className="text-sm text-gray-500 mt-1">{posts.length} total posts</p>
        </div>
        <Link
          to="/generate"
          className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Generate New
        </Link>
      </div>

      {!hasAny ? (
        <div className="text-center py-20">
          <Sparkles className="w-12 h-12 text-gray-200 mx-auto mb-3" />
          <h3 className="text-gray-500 font-medium">No posts yet</h3>
          <p className="text-gray-400 text-sm mt-1 mb-4">Generate your first piece of content</p>
          <Link
            to="/generate"
            className="inline-flex items-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Generate Content
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {COLUMNS.map(({ status, label, color }) => (
            <div key={status}>
              <div className="flex items-center gap-2 mb-3">
                <h2 className={`text-sm font-semibold ${color}`}>{label}</h2>
                <span className="bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">
                  {grouped[status].length}
                </span>
              </div>
              <div className="space-y-3">
                {grouped[status].map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
                {grouped[status].length === 0 && (
                  <div className="border border-dashed border-gray-200 rounded-xl p-4 text-center">
                    <p className="text-xs text-gray-400">No {label.toLowerCase()}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
