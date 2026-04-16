export interface Product {
  name: string;
  description: string;
}

export interface PostingPrefs {
  preferred_times: string[];
  frequency: 'daily' | 'weekdays' | 'custom';
}

export interface BusinessProfile {
  id: string;
  user_id: string;
  brand_name: string;
  description: string | null;
  target_audience: string | null;
  brand_voice: string | null;
  tone_notes: string | null;
  key_messages: string[];
  products: Product[];
  default_hashtags: string[];
  ig_posting_prefs: PostingPrefs | null;
  tt_posting_prefs: PostingPrefs | null;
  updated_at: number;
}
