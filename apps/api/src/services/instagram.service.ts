import { decrypt } from '../lib/tokenStore';

const GRAPH_BASE = 'https://graph.facebook.com/v19.0';

export interface IgPublishOptions {
  ig_user_id: string;
  encrypted_access_token: string;
  image_url: string;
  caption: string;
}

async function graphPost(path: string, body: Record<string, string>): Promise<{ id: string }> {
  const res = await fetch(`${GRAPH_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { id?: string; error?: { message: string } };
  if (!res.ok || data.error) throw new Error(data.error?.message ?? 'Instagram API error');
  return { id: data.id! };
}

export async function publishToInstagram(opts: IgPublishOptions): Promise<string> {
  const token = decrypt(opts.encrypted_access_token);

  // Step 1: create media container
  const container = await graphPost(`/${opts.ig_user_id}/media`, {
    image_url: opts.image_url,
    caption: opts.caption,
    access_token: token,
  });

  // Step 2: publish container
  const published = await graphPost(`/${opts.ig_user_id}/media_publish`, {
    creation_id: container.id,
    access_token: token,
  });

  return published.id;
}

export async function exchangeForLongLivedToken(shortToken: string): Promise<{
  access_token: string;
  expires_in: number;
}> {
  const config = await import('../config').then((m) => m.getConfig());
  const url = new URL(`${GRAPH_BASE}/oauth/access_token`);
  url.searchParams.set('grant_type', 'fb_exchange_token');
  url.searchParams.set('client_id', config.META_APP_ID);
  url.searchParams.set('client_secret', config.META_APP_SECRET);
  url.searchParams.set('fb_exchange_token', shortToken);

  const res = await fetch(url.toString());
  const data = (await res.json()) as { access_token?: string; expires_in?: number; error?: { message: string } };
  if (!res.ok || data.error) throw new Error(data.error?.message ?? 'Token exchange failed');
  return { access_token: data.access_token!, expires_in: data.expires_in ?? 5184000 };
}
