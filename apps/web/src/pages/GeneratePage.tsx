import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Sparkles, Instagram, Video, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export function GeneratePage() {
  const [topic, setTopic] = useState('');
  const [platforms, setPlatforms] = useState<string[]>(['instagram', 'tiktok']);
  const [toneOverride, setToneOverride] = useState('');
  const navigate = useNavigate();

  const generate = useMutation({
    mutationFn: () =>
      api.generate.create({ topic, platforms, tone_override: toneOverride || undefined }),
    onSuccess: (data) => {
      const res = data as { post_id: string };
      toast.success('Content generated!');
      navigate(`/posts/${res.post_id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const togglePlatform = (p: string) =>
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  return (
    <div className="p-6 max-w-xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Generate Content</h1>
        <p className="text-sm text-gray-500 mt-1">
          Describe today's topic and Claude will write platform-native posts for you
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Today's Topic <span className="text-red-500">*</span>
          </label>
          <textarea
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none"
            rows={4}
            placeholder="e.g., The #1 mistake people make when starting a personal brand, my new course launch, how AI is changing content creation…"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">{topic.length} characters</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Platforms</label>
          <div className="flex gap-3">
            {[
              { id: 'instagram', label: 'Instagram', Icon: Instagram },
              { id: 'tiktok', label: 'TikTok', Icon: Video },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => togglePlatform(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                  platforms.includes(id)
                    ? 'bg-brand-50 border-brand-500 text-brand-700'
                    : 'bg-white border-gray-300 text-gray-600 hover:border-gray-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Tone Override{' '}
            <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            placeholder="e.g., More urgent, storytelling format, educational…"
            value={toneOverride}
            onChange={(e) => setToneOverride(e.target.value)}
          />
          <p className="text-xs text-gray-400 mt-1">Overrides your brand voice for this post only</p>
        </div>

        <button
          onClick={() => generate.mutate()}
          disabled={generate.isPending || !topic.trim() || platforms.length === 0}
          className="w-full flex items-center justify-center gap-2 bg-brand-600 text-white py-3 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          {generate.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating with Claude…
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate {platforms.length} Platform{platforms.length > 1 ? 's' : ''}
            </>
          )}
        </button>

        {generate.isPending && (
          <div className="bg-brand-50 border border-brand-200 rounded-lg p-4">
            <p className="text-sm text-brand-700 font-medium mb-2">Claude is writing…</p>
            <div className="space-y-1">
              <p className="text-xs text-brand-600">✓ Loading your business profile</p>
              {platforms.includes('instagram') && (
                <p className="text-xs text-brand-600 animate-pulse">⟳ Generating Instagram caption…</p>
              )}
              {platforms.includes('tiktok') && (
                <p className="text-xs text-brand-600 animate-pulse">⟳ Generating TikTok hook &amp; caption…</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
