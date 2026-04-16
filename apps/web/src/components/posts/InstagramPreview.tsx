import { Instagram, Heart, MessageCircle, Send, Bookmark } from 'lucide-react';
import type { PostVariant } from '@socialforge/shared';

export function InstagramPreview({ variant, brandName }: { variant: PostVariant; brandName?: string }) {
  const caption = variant.edited_caption ?? variant.caption ?? '';
  const hashtags = (variant.edited_hashtags ?? variant.hashtags ?? [])
    .map((h) => (h.startsWith('#') ? h : `#${h}`))
    .join(' ');

  return (
    <div className="max-w-sm mx-auto border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 p-3 border-b border-gray-100">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 via-pink-500 to-yellow-400 flex items-center justify-center">
          <Instagram className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-semibold text-gray-900">{brandName ?? 'yourbrand'}</span>
        <span className="ml-auto text-xs text-brand-500 font-semibold cursor-pointer">Follow</span>
      </div>

      {/* Image placeholder */}
      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
        <div className="text-center">
          <Instagram className="w-12 h-12 text-gray-300 mx-auto mb-2" />
          <p className="text-xs text-gray-400">Your AI avatar image</p>
        </div>
      </div>

      {/* Actions */}
      <div className="p-3">
        <div className="flex items-center gap-3 mb-2">
          <Heart className="w-5 h-5 text-gray-700" />
          <MessageCircle className="w-5 h-5 text-gray-700" />
          <Send className="w-5 h-5 text-gray-700" />
          <Bookmark className="w-5 h-5 text-gray-700 ml-auto" />
        </div>

        {/* Caption */}
        <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
          <span className="font-semibold mr-1">{brandName ?? 'yourbrand'}</span>
          {caption}
        </div>

        {/* Hashtags */}
        {hashtags && (
          <p className="text-sm text-blue-500 mt-1 leading-relaxed">{hashtags}</p>
        )}

        {variant.cta && (
          <p className="text-sm text-gray-700 mt-1 font-medium">{variant.cta}</p>
        )}

        <p className="text-xs text-gray-400 mt-2 uppercase tracking-wide">Just now</p>
      </div>
    </div>
  );
}
