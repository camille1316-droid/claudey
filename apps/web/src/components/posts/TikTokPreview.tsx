import { Heart, MessageCircle, Bookmark, Share2, Music } from 'lucide-react';
import type { PostVariant } from '@socialforge/shared';

export function TikTokPreview({ variant, brandName }: { variant: PostVariant; brandName?: string }) {
  const caption = variant.edited_caption ?? variant.caption ?? '';
  const hook = variant.hook ?? '';
  const hashtags = (variant.edited_hashtags ?? variant.hashtags ?? [])
    .map((h) => (h.startsWith('#') ? h : `#${h}`))
    .join(' ');

  return (
    <div className="max-w-xs mx-auto relative rounded-2xl overflow-hidden bg-black aspect-[9/16] shadow-xl">
      {/* Video background placeholder */}
      <div className="absolute inset-0 bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-2">
            <span className="text-white text-2xl">🎬</span>
          </div>
          <p className="text-white/50 text-xs">Your AI avatar video</p>
        </div>
      </div>

      {/* Hook overlay */}
      {hook && (
        <div className="absolute top-8 left-4 right-4">
          <div className="bg-black/60 rounded-lg px-3 py-2">
            <p className="text-white text-sm font-bold leading-tight text-center">{hook}</p>
          </div>
        </div>
      )}

      {/* Right action bar */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5">
        <div className="flex flex-col items-center gap-1">
          <Heart className="w-7 h-7 text-white" />
          <span className="text-white text-xs">12.4K</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <MessageCircle className="w-7 h-7 text-white" />
          <span className="text-white text-xs">342</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Bookmark className="w-7 h-7 text-white" />
          <span className="text-white text-xs">891</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Share2 className="w-7 h-7 text-white" />
          <span className="text-white text-xs">Share</span>
        </div>
      </div>

      {/* Bottom caption */}
      <div className="absolute bottom-4 left-3 right-16">
        <p className="text-white text-sm font-semibold mb-1">@{brandName?.toLowerCase().replace(/\s+/g, '') ?? 'yourbrand'}</p>
        <p className="text-white text-xs leading-relaxed line-clamp-3">{caption}</p>
        <p className="text-white/70 text-xs mt-1">{hashtags}</p>
        <div className="flex items-center gap-1 mt-2">
          <Music className="w-3 h-3 text-white/70" />
          <p className="text-white/70 text-xs">Original sound</p>
        </div>
      </div>
    </div>
  );
}
