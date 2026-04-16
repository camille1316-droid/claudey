import { Link } from 'react-router-dom';
import { Instagram, Video, Clock, CheckCircle2, XCircle, Send } from 'lucide-react';
import { cn, formatRelative, truncate } from '../../lib/utils';
import type { Post } from '@socialforge/shared';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  scheduled: 'bg-blue-100 text-blue-700',
  published: 'bg-gray-100 text-gray-600',
  failed: 'bg-red-100 text-red-700',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  draft: <Clock className="w-3 h-3" />,
  approved: <CheckCircle2 className="w-3 h-3" />,
  scheduled: <Clock className="w-3 h-3" />,
  published: <Send className="w-3 h-3" />,
  failed: <XCircle className="w-3 h-3" />,
};

export function PostCard({ post }: { post: Post }) {
  const igVariant = post.variants.find((v) => v.platform === 'instagram');
  const ttVariant = post.variants.find((v) => v.platform === 'tiktok');
  const preview = igVariant?.edited_caption ?? igVariant?.caption ?? ttVariant?.edited_caption ?? ttVariant?.caption ?? '';

  return (
    <Link to={`/posts/${post.id}`} className="block">
      <div className="bg-white rounded-xl border border-gray-200 p-4 hover:border-brand-500 hover:shadow-sm transition-all">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-sm font-medium text-gray-900 truncate flex-1">{post.topic}</p>
          <span
            className={cn(
              'flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full shrink-0',
              STATUS_STYLES[post.status] ?? STATUS_STYLES.draft,
            )}
          >
            {STATUS_ICONS[post.status]}
            {post.status}
          </span>
        </div>

        <p className="text-xs text-gray-500 line-clamp-2 mb-3">{truncate(preview, 120)}</p>

        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {igVariant && (
              <span className="flex items-center gap-1 text-xs text-gray-400">
                <Instagram className="w-3 h-3" /> IG
              </span>
            )}
            {ttVariant && (
              <span className="flex items-center gap-1 text-xs text-gray-400 ml-2">
                <Video className="w-3 h-3" /> TT
              </span>
            )}
          </div>
          <span className="text-xs text-gray-400">{formatRelative(post.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}
