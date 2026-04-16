export type PostStatus = 'draft' | 'approved' | 'scheduled' | 'published' | 'failed';
export type Platform = 'instagram' | 'tiktok';

export interface PostVariant {
  id: string;
  post_id: string;
  platform: Platform;
  caption: string | null;
  hashtags: string[];
  hook: string | null;
  cta: string | null;
  raw_ai_output: string | null;
  edited_caption: string | null;
  edited_hashtags: string[] | null;
  char_count: number;
  platform_post_id: string | null;
  publish_error: string | null;
  approved_at: number | null;
}

export interface Post {
  id: string;
  user_id: string;
  topic: string;
  status: PostStatus;
  created_at: number;
  updated_at: number;
  scheduled_for: number | null;
  published_at: number | null;
  variants: PostVariant[];
}

export interface GenerateRequest {
  topic: string;
  platforms: Platform[];
  tone_override?: string;
}

export interface GenerateResponse {
  post_id: string;
  variants: PostVariant[];
}
