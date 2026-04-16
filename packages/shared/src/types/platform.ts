export type PlatformName = 'instagram' | 'tiktok';

export interface PlatformConnection {
  id: string;
  user_id: string;
  platform: PlatformName;
  platform_user_id: string | null;
  platform_username: string | null;
  token_expires_at: number | null;
  scopes: string[];
  connected_at: number;
}
