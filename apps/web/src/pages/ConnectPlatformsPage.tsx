import { useQuery, useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import { api } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { Instagram, Video, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface Connection {
  platform: string;
  platform_username: string | null;
  token_expires_at: number | null;
  connected_at: number;
}

export function ConnectPlatformsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: connections = [] } = useQuery<Connection[]>({
    queryKey: ['platforms'],
    queryFn: () => api.platforms.list() as Promise<Connection[]>,
  });

  useEffect(() => {
    const success = searchParams.get('success');
    const error = searchParams.get('error');
    if (success) {
      toast.success(`${success.charAt(0).toUpperCase() + success.slice(1)} connected!`);
      queryClient.invalidateQueries({ queryKey: ['platforms'] });
      setSearchParams({});
    }
    if (error) {
      toast.error(`Connection failed: ${error}`);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const disconnectIg = useMutation({
    mutationFn: api.platforms.disconnectInstagram,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platforms'] });
      toast.success('Instagram disconnected');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const disconnectTt = useMutation({
    mutationFn: api.platforms.disconnectTikTok,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platforms'] });
      toast.success('TikTok disconnected');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const igConn = connections.find((c) => c.platform === 'instagram');
  const ttConn = connections.find((c) => c.platform === 'tiktok');

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Connect Platforms</h1>
        <p className="text-sm text-gray-500 mt-1">
          Link your social accounts so SocialForge can publish on your behalf
        </p>
      </div>

      <div className="space-y-4">
        {/* Instagram */}
        <PlatformCard
          icon={<Instagram className="w-6 h-6 text-pink-500" />}
          name="Instagram"
          description="Requires a Professional (Creator or Business) account linked to a Facebook Page"
          connection={igConn}
          onConnect={() => (window.location.href = '/api/v1/platforms/instagram/auth')}
          onDisconnect={() => disconnectIg.mutate()}
          disconnecting={disconnectIg.isPending}
        />

        {/* TikTok */}
        <PlatformCard
          icon={<Video className="w-6 h-6 text-gray-900" />}
          name="TikTok"
          description="Connects via TikTok for Developers. Supports photo posts and video uploads"
          connection={ttConn}
          onConnect={() => (window.location.href = '/api/v1/platforms/tiktok/auth')}
          onDisconnect={() => disconnectTt.mutate()}
          disconnecting={disconnectTt.isPending}
        />
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-blue-800">Setting up developer apps</p>
          <p className="text-sm text-blue-700 mt-1">
            You need to register apps on{' '}
            <a
              href="https://developers.facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Meta for Developers
            </a>{' '}
            and{' '}
            <a
              href="https://developers.tiktok.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              TikTok for Developers
            </a>{' '}
            and add your app credentials to the <code className="font-mono text-xs">.env</code> file.
          </p>
        </div>
      </div>
    </div>
  );
}

function PlatformCard({
  icon,
  name,
  description,
  connection,
  onConnect,
  onDisconnect,
  disconnecting,
}: {
  icon: React.ReactNode;
  name: string;
  description: string;
  connection?: Connection;
  onConnect: () => void;
  onDisconnect: () => void;
  disconnecting: boolean;
}) {
  const isExpired =
    connection?.token_expires_at != null && connection.token_expires_at < Date.now();

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {icon}
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{name}</h3>
            <p className="text-xs text-gray-500 mt-0.5">{description}</p>
          </div>
        </div>

        <div>
          {connection ? (
            <button
              onClick={onDisconnect}
              disabled={disconnecting}
              className="text-xs text-red-500 hover:text-red-700 border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors"
            >
              {disconnecting ? 'Disconnecting…' : 'Disconnect'}
            </button>
          ) : (
            <button
              onClick={onConnect}
              className="flex items-center gap-1.5 text-xs text-white bg-brand-600 hover:bg-brand-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              <ExternalLink className="w-3 h-3" />
              Connect
            </button>
          )}
        </div>
      </div>

      {connection && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
          {isExpired ? (
            <AlertCircle className="w-4 h-4 text-yellow-500" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          )}
          <span className="text-xs text-gray-600">
            {isExpired ? 'Token expired — reconnect' : `Connected as @${connection.platform_username ?? 'unknown'}`}
          </span>
        </div>
      )}
    </div>
  );
}
