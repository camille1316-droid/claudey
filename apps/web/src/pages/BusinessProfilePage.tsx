import { useEffect, useState, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';
import { queryClient } from '../lib/queryClient';
import { toast } from 'sonner';
import { Save, Plus, X } from 'lucide-react';

type Tab = 'brand' | 'messaging' | 'preferences';

export function BusinessProfilePage() {
  const [activeTab, setActiveTab] = useState<Tab>('brand');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    brand_name: '',
    description: '',
    target_audience: '',
    brand_voice: '',
    tone_notes: '',
    key_messages: [] as string[],
    products: [] as Array<{ name: string; description: string }>,
    default_hashtags: [] as string[],
  });
  const [newMessage, setNewMessage] = useState('');
  const [newHashtag, setNewHashtag] = useState('');
  const [newProduct, setNewProduct] = useState({ name: '', description: '' });

  const { data } = useQuery({
    queryKey: ['business'],
    queryFn: api.business.get,
    retry: false,
  });

  useEffect(() => {
    if (data) {
      const d = data as typeof form & Record<string, unknown>;
      setForm({
        brand_name: d.brand_name ?? '',
        description: (d.description as string) ?? '',
        target_audience: (d.target_audience as string) ?? '',
        brand_voice: (d.brand_voice as string) ?? '',
        tone_notes: (d.tone_notes as string) ?? '',
        key_messages: (d.key_messages as string[]) ?? [],
        products: (d.products as Array<{ name: string; description: string }>) ?? [],
        default_hashtags: (d.default_hashtags as string[]) ?? [],
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => api.business.save(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['business'] });
      toast.success('Business profile saved');
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => setSaving(false),
  });

  const handleSave = useCallback(() => {
    setSaving(true);
    saveMutation.mutate();
  }, [saveMutation]);

  const field = (key: keyof typeof form) => ({
    value: form[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const tabs: { id: Tab; label: string }[] = [
    { id: 'brand', label: 'Brand Identity' },
    { id: 'messaging', label: 'Messaging' },
    { id: 'preferences', label: 'Content Prefs' },
  ];

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Profile</h1>
          <p className="text-sm text-gray-500 mt-1">
            This info powers every piece of AI-generated content
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50 transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 mb-6 w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === t.id
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        {activeTab === 'brand' && (
          <>
            <FormField label="Brand Name *">
              <input className={inputCls} placeholder="Your Brand Name" {...field('brand_name')} />
            </FormField>
            <FormField label="Brand Description">
              <textarea
                className={textareaCls}
                rows={3}
                placeholder="What does your brand do? What's your mission?"
                {...field('description')}
              />
            </FormField>
            <FormField label="Target Audience">
              <textarea
                className={textareaCls}
                rows={2}
                placeholder="Who are you talking to? Age, interests, pain points…"
                {...field('target_audience')}
              />
            </FormField>
            <FormField label="Brand Voice">
              <input
                className={inputCls}
                placeholder="e.g., Bold, witty, inspirational, professional"
                {...field('brand_voice')}
              />
            </FormField>
            <FormField label="Tone Notes">
              <textarea
                className={textareaCls}
                rows={2}
                placeholder="Extra tone guidance, things to avoid, style notes…"
                {...field('tone_notes')}
              />
            </FormField>
          </>
        )}

        {activeTab === 'messaging' && (
          <>
            <FormField label="Key Messages">
              <p className="text-xs text-gray-500 mb-2">
                Core things you want every post to reinforce
              </p>
              <div className="space-y-2">
                {form.key_messages.map((msg, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="flex-1 text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                      {msg}
                    </span>
                    <button
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          key_messages: f.key_messages.filter((_, j) => j !== i),
                        }))
                      }
                      className="text-gray-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    className={`${inputCls} flex-1`}
                    placeholder="Add a key message…"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newMessage.trim()) {
                        setForm((f) => ({ ...f, key_messages: [...f.key_messages, newMessage.trim()] }));
                        setNewMessage('');
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (newMessage.trim()) {
                        setForm((f) => ({ ...f, key_messages: [...f.key_messages, newMessage.trim()] }));
                        setNewMessage('');
                      }
                    }}
                    className="bg-gray-100 hover:bg-gray-200 p-2 rounded-lg"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </FormField>

            <FormField label="Products / Services">
              <div className="space-y-2">
                {form.products.map((p, i) => (
                  <div key={i} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.description}</p>
                    </div>
                    <button
                      onClick={() =>
                        setForm((f) => ({ ...f, products: f.products.filter((_, j) => j !== i) }))
                      }
                      className="text-gray-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <div className="p-3 border border-dashed border-gray-300 rounded-lg space-y-2">
                  <input
                    className={inputCls}
                    placeholder="Product/Service name"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct((p) => ({ ...p, name: e.target.value }))}
                  />
                  <input
                    className={inputCls}
                    placeholder="Brief description"
                    value={newProduct.description}
                    onChange={(e) => setNewProduct((p) => ({ ...p, description: e.target.value }))}
                  />
                  <button
                    onClick={() => {
                      if (newProduct.name.trim()) {
                        setForm((f) => ({ ...f, products: [...f.products, newProduct] }));
                        setNewProduct({ name: '', description: '' });
                      }
                    }}
                    className="flex items-center gap-1 text-sm text-brand-600 hover:text-brand-700 font-medium"
                  >
                    <Plus className="w-3 h-3" /> Add product
                  </button>
                </div>
              </div>
            </FormField>
          </>
        )}

        {activeTab === 'preferences' && (
          <FormField label="Default Hashtag Bank">
            <p className="text-xs text-gray-500 mb-2">
              Hashtags Claude will draw from when generating content
            </p>
            <div className="flex flex-wrap gap-2 mb-2">
              {form.default_hashtags.map((tag, i) => (
                <span
                  key={i}
                  className="flex items-center gap-1 bg-brand-50 text-brand-700 text-xs px-2 py-1 rounded-full"
                >
                  {tag.startsWith('#') ? tag : `#${tag}`}
                  <button
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        default_hashtags: f.default_hashtags.filter((_, j) => j !== i),
                      }))
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className={`${inputCls} flex-1`}
                placeholder="#yourhashtag (press Enter to add)"
                value={newHashtag}
                onChange={(e) => setNewHashtag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newHashtag.trim()) {
                    const tag = newHashtag.trim().startsWith('#')
                      ? newHashtag.trim()
                      : `#${newHashtag.trim()}`;
                    setForm((f) => ({ ...f, default_hashtags: [...f.default_hashtags, tag] }));
                    setNewHashtag('');
                  }
                }}
              />
              <button
                onClick={() => {
                  if (newHashtag.trim()) {
                    const tag = newHashtag.trim().startsWith('#')
                      ? newHashtag.trim()
                      : `#${newHashtag.trim()}`;
                    setForm((f) => ({ ...f, default_hashtags: [...f.default_hashtags, tag] }));
                    setNewHashtag('');
                  }
                }}
                className="bg-gray-100 hover:bg-gray-200 p-2 rounded-lg"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </FormField>
        )}
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent';
const textareaCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none';
