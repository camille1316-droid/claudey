import type { BusinessProfile } from '@socialforge/shared';
import type { Platform } from '@socialforge/shared';

const INSTAGRAM_SYSTEM = `You are an expert Instagram content strategist for a personal brand using an AI avatar.
Your output MUST be valid JSON matching this exact schema:
{
  "caption": "string (max 2200 chars, first line is the hook — most important)",
  "hashtags": ["string"],
  "cta": "string (clear call-to-action at end of caption)"
}
Rules:
- Write in first person as the brand voice described
- Use line breaks to improve readability
- Emojis are encouraged but not excessive
- The first sentence must hook the reader immediately
- Use 20-30 hashtags, mix of niche and broad
- Hashtags go AFTER the caption, separated by a blank line
- Never include hashtags inside the caption body
- Return ONLY the JSON object with no markdown fences or extra text`;

const TIKTOK_SYSTEM = `You are an expert TikTok content strategist for a personal brand using an AI avatar.
Your output MUST be valid JSON matching this exact schema:
{
  "hook": "string (max 150 chars — on-screen text overlay for first 3 seconds)",
  "caption": "string (max 2200 chars, appears below the video)",
  "hashtags": ["string"],
  "script_outline": "string (3-5 bullet points for video structure)"
}
Rules:
- The hook is CRITICAL — create curiosity or promise value in under 10 words
- TikTok captions are secondary; the hook drives views
- Use conversational, direct language — TikTok rewards authenticity
- Use 5-10 hashtags, mix of trending and niche
- Return ONLY the JSON object with no markdown fences or extra text`;

function buildBusinessContext(profile: BusinessProfile): string {
  const keyMsgs = profile.key_messages.length
    ? profile.key_messages.map((m, i) => `${i + 1}. ${m}`).join('\n')
    : 'None specified';

  const products = profile.products.length
    ? profile.products.map((p) => `- ${p.name}: ${p.description}`).join('\n')
    : 'None specified';

  const hashtags = profile.default_hashtags.length
    ? profile.default_hashtags.join(' ')
    : 'None specified';

  return `BUSINESS CONTEXT:
Brand: ${profile.brand_name}
Description: ${profile.description ?? 'Not provided'}
Target audience: ${profile.target_audience ?? 'Not provided'}
Brand voice: ${profile.brand_voice ?? 'Not provided'}
Tone notes: ${profile.tone_notes ?? 'Not provided'}

KEY MESSAGES TO REINFORCE:
${keyMsgs}

PRODUCTS/SERVICES TO REFERENCE WHEN RELEVANT:
${products}

STANDARD HASHTAGS POOL (use these when relevant):
${hashtags}`;
}

export function buildPrompt(
  profile: BusinessProfile,
  platform: Platform,
  topic: string,
  toneOverride?: string,
): { system: string; userMessage: string } {
  const system = platform === 'instagram' ? INSTAGRAM_SYSTEM : TIKTOK_SYSTEM;
  const businessContext = buildBusinessContext(profile);
  const toneNote = toneOverride ? `\nTONE FOR THIS POST: ${toneOverride}` : '';

  const userMessage = `${businessContext}

TODAY'S TOPIC: ${topic}${toneNote}

Generate one high-performing ${platform === 'instagram' ? 'Instagram' : 'TikTok'} post for this topic that fits the brand voice above.
The content should feel native to ${platform} — not repurposed from another platform.
Return ONLY the JSON object with no additional text or markdown fences.`;

  return { system, userMessage };
}
