import { decrypt } from '../lib/tokenStore';

const TT_BASE = 'https://open.tiktokapis.com/v2';

export interface TikTokPhotoPublishOptions {
  encrypted_access_token: string;
  photo_url: string;
  caption: string;
}

export async function publishPhotoToTikTok(opts: TikTokPhotoPublishOptions): Promise<string> {
  const token = decrypt(opts.encrypted_access_token);

  const res = await fetch(`${TT_BASE}/post/publish/content/init/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      post_info: {
        title: opts.caption.substring(0, 150),
        privacy_level: 'PUBLIC_TO_EVERYONE',
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
      },
      source_info: {
        source: 'PULL_FROM_URL',
        photo_images: [opts.photo_url],
        photo_cover_index: 0,
      },
    }),
  });

  const data = (await res.json()) as {
    data?: { publish_id: string };
    error?: { message: string };
  };

  if (!res.ok || data.error?.message) {
    throw new Error(data.error?.message ?? 'TikTok publish failed');
  }

  return data.data!.publish_id;
}

export async function refreshTikTokToken(encryptedRefreshToken: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
}> {
  const config = await import('../config').then((m) => m.getConfig());
  const refreshToken = decrypt(encryptedRefreshToken);

  const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_key: config.TIKTOK_CLIENT_KEY,
      client_secret: config.TIKTOK_CLIENT_SECRET,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error_description?: string;
  };

  if (!data.access_token) throw new Error(data.error_description ?? 'TikTok token refresh failed');
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token ?? refreshToken,
    expires_in: data.expires_in ?? 86400,
  };
}
