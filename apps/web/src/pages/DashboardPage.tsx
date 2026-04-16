import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { PostCard } from '../components/posts/PostCard';
import { Link } from 'react-router-dom';
import type { Post } from '@socialforge/shared';
import { Sparkles, ListChecks, Send, Clock, ArrowRight } from 'lucide-react';

export function DashboardPage() {
  const { data: posts = [] } = useQuery<Post[]>({
    queryKey: ['posts'],
    queryFn: () => api.posts.list() as Promise<Post[]>,
  });

  const { data: me } = useQuery({ queryKey: ['me'], queryFn: api.auth.me });

  const drafts = posts.filter((p) => p.status === 'draft');
  const approved = posts.filter((p) => p.status === 'approved');
  const scheduled = posts.filter((p) => p.status === 'scheduled');
  const published = posts.filter((p) => p.status === 'published');
  const recent = posts.slice(0, 3);

  const stats = [
    { label: 'Drafts', value: drafts.length, icon: Clock, color: 'text-yellow-600 bg-yellow-50' },
    { label: 'Approved', value: approved.length, icon: ListChecks, color: 'text-green-600 bg-green-50' },
    { label: 'Scheduled', value: scheduled.length, icon: Clock, color: 'text-blue-600 bg-blue-50' },
    { label: 'Published', value: published.length, icon: Send, color: 'text-gray-600 bg-gray-50' },
  ];

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Good day{me?.user?.email ? `, ${me.user.email.split('@')[0]}` : ''} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-1">Here's your content overview</p>
      </div>

      {/* Quick action */}
      <Link
        to="/generate"
        className="flex items-center justify-between bg-gradient-to-r from-brand-600 to-brand-700 text-white rounded-2xl p-5 mb-6 hover:from-brand-700 hover:to-brand-700 transition-all shadow-sm"
      >
        <div className="flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-white/80" />
          <div>
            <p className="font-semibold">Generate Today's Content</p>
            <p className="text-sm text-white/70">Describe a topic and Claude writes your posts</p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-white/70" />
      </Link>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${color}`}>
              <Icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Recent posts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-700">Recent Posts</h2>
          <Link to="/queue" className="text-xs text-brand-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <Sparkles className="w-10 h-10 text-gray-200 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No posts yet — generate your first!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recent.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
