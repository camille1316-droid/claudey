import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { InstagramPreview } from '../components/posts/InstagramPreview';
import { TikTokPreview } from '../components/posts/TikTokPreview';
import type { Post, PostVariant } from '@socialforge/shared';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Send,
  Instagram,
  Video,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const IG_LIMIT = 2200;
const TT_LIMIT = 2200;

function CharCounter({ current, limit }: { current: number; limit: number }) {
  const pct = current / limit;
  return (
    <span className={cn('text-xs', pct > 0.9 ? 'text-red-500' : pct > 0.7 ? 'text-yellow-500' : 'text-gray-400')}>
      {current}/{limit}
    </span>
  );
}

function VariantEditor({
  variant,
  postId,
}: {
  variant: PostVariant;
  postId: string;
}) {
  const [caption, setCaption] = useState(variant.edited_caption ?? variant.caption ?? '');
  const [hashtags, setHashtags] = useState(
    (variant.edited_hashtags ?? variant.hashtags ?? []).join(' '),
  );
  const [dirty, setDirty] = useState(false);

  const save = useMutation({
    mutationFn: () =>
      api.posts.updateVariant(postId, variant.id, {
        edited_caption: caption,
        edited_hashtags: hashtags
          .split(/\s+/)
          .filter(Boolean)
          .map((h) => (h.startsWith('#') ? h : `#${h}`)),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', postId] });
      toast.success('Saved');
      setDirty(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const limit = variant.platform === 'instagram' ? IG_LIMIT : TT_LIMIT;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {variant.platform === 'instagram' ? (
          <Instagram className="w-4 h-4 text-pink-500" />
        ) : (
          <Video className="w-4 h-4 text-gray-800" />
        )}
        <span className="text-sm font-semibold capitalize">{variant.platform}</span>
      </div>

      {variant.hook && variant.platform === 'tiktok' && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Hook (on-screen text, 150 chars max)
          </label>
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700">
            {variant.hook}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-medium text-gray-500">Caption</label>
          <CharCounter current={caption.length} limit={limit} />
        </div>
        <textarea
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
          rows={8}
          value={caption}
          onChange={(e) => {
            setCaption(e.target.value);
            setDirty(true);
          }}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Hashtags (space-separated)
        </label>
        <textarea
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none font-mono"
          rows={3}
          value={hashtags}
          onChange={(e) => {
            setHashtags(e.target.value);
            setDirty(true);
          }}
        />
      </div>

      {dirty && (
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="text-sm text-brand-600 font-medium hover:text-brand-700"
        >
          {save.isPending ? 'Saving…' : 'Save edits'}
        </button>
      )}
    </div>
  );
}

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeVariant, setActiveVariant] = useState(0);
  const [imageUrl, setImageUrl] = useState('');
  const [showPublish, setShowPublish] = useState(false);

  const { data: post, isLoading } = useQuery<Post>({
    queryKey: ['post', id],
    queryFn: () => api.posts.get(id!) as Promise<Post>,
    enabled: !!id,
  });

  const approve = useMutation({
    mutationFn: () => api.posts.approve(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post approved');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const discard = useMutation({
    mutationFn: () => api.posts.discard(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post discarded');
      navigate('/queue');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const publish = useMutation({
    mutationFn: (platforms: string[]) =>
      api.publish.now(id!, platforms, imageUrl || undefined),
    onSuccess: (data) => {
      const res = data as { results: Record<string, { success: boolean; error?: string }> };
      for (const [platform, result] of Object.entries(res.results)) {
        if (result.success) toast.success(`Published to ${platform}!`);
        else toast.error(`${platform}: ${result.error}`);
      }
      queryClient.invalidateQueries({ queryKey: ['post', id] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      setShowPublish(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading || !post) {
    return <div className="p-6 text-sm text-gray-400">Loading…</div>;
  }

  const variant = post.variants[activeVariant];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/queue')}
            className="text-gray-400 hover:text-gray-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-semibold text-gray-900 truncate max-w-sm">{post.topic}</h1>
            <p className="text-xs text-gray-400 capitalize">{post.status}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => discard.mutate()}
            disabled={discard.isPending}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 transition-colors"
          >
            <XCircle className="w-4 h-4" />
            Discard
          </button>

          {post.status === 'draft' && (
            <button
              onClick={() => approve.mutate()}
              disabled={approve.isPending}
              className="flex items-center gap-1.5 text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve
            </button>
          )}

          {['approved', 'scheduled'].includes(post.status) && (
            <button
              onClick={() => setShowPublish(true)}
              className="flex items-center gap-1.5 text-sm bg-brand-600 text-white px-3 py-1.5 rounded-lg hover:bg-brand-700 transition-colors"
            >
              <Send className="w-4 h-4" />
              Publish
            </button>
          )}
        </div>
      </div>

      {/* Platform tabs */}
      {post.variants.length > 1 && (
        <div className="flex gap-1 px-4 pt-3 bg-white border-b border-gray-100">
          {post.variants.map((v, i) => (
            <button
              key={v.id}
              onClick={() => setActiveVariant(i)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors',
                i === activeVariant
                  ? 'border-brand-500 text-brand-700 bg-brand-50'
                  : 'border-transparent text-gray-500 hover:text-gray-700',
              )}
            >
              {v.platform === 'instagram' ? (
                <Instagram className="w-3.5 h-3.5" />
              ) : (
                <Video className="w-3.5 h-3.5" />
              )}
              <span className="capitalize">{v.platform}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main content: editor + preview */}
      <div className="flex-1 overflow-auto grid grid-cols-1 lg:grid-cols-2 divide-x divide-gray-200">
        {/* Editor */}
        <div className="p-5 overflow-auto">
          {variant && <VariantEditor variant={variant} postId={post.id} />}
        </div>

        {/* Preview */}
        <div className="p-5 bg-gray-50 overflow-auto flex items-start justify-center">
          {variant?.platform === 'instagram' ? (
            <InstagramPreview variant={variant} />
          ) : variant?.platform === 'tiktok' ? (
            <TikTokPreview variant={variant} />
          ) : null}
        </div>
      </div>

      {/* Publish modal */}
      {showPublish && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">Publish Post</h2>
            <p className="text-sm text-gray-500 mb-4">
              Your approved content will be posted to the selected platforms
            </p>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 flex gap-2">
              <AlertCircle className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-700">
                Instagram and TikTok require a publicly accessible image URL. Paste the URL of your AI avatar image below.
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                placeholder="https://your-image-url.com/avatar.jpg"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowPublish(false)}
                className="flex-1 text-sm text-gray-600 border border-gray-300 rounded-lg py-2 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  publish.mutate(post.variants.map((v) => v.platform))
                }
                disabled={publish.isPending}
                className="flex-1 text-sm bg-brand-600 text-white rounded-lg py-2 hover:bg-brand-700 disabled:opacity-50"
              >
                {publish.isPending ? 'Publishing…' : 'Publish Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
