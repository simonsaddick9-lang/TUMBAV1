import { useEffect, useState, useCallback } from 'react';
import { X, Loader2, Plus, Trash2, Power, Search, TrendingUp, Percent, GripVertical } from 'lucide-react';
import { supabase, getAllFeaturedProducts, type FeaturedProductWithProduct, type ProductWithProfile } from '@/lib/supabase';

type Props = {
  onClose: () => void;
  onChanged: () => void;
};

export default function AdminFeaturedManager({ onClose, onChanged }: Props) {
  const [featured, setFeatured] = useState<FeaturedProductWithProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ProductWithProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithProfile | null>(null);
  const [featureType, setFeatureType] = useState<'trending' | 'discounted'>('trending');
  const [badgeLabel, setBadgeLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await getAllFeaturedProducts();
    setFeatured(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      supabase
        .from('products')
        .select('*, profiles:profiles(full_name, phone)')
        .ilike('title', `%${searchQuery.trim()}%`)
        .order('created_at', { ascending: false })
        .limit(10)
        .then(({ data }) => {
          setSearchResults((data as ProductWithProfile[]) || []);
          setSearching(false);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!selectedProduct) {
      setError('Search and select a product to feature.');
      return;
    }
    if (featured.some((f) => f.product_id === selectedProduct.id)) {
      setError('That product is already featured.');
      return;
    }
    setSubmitting(true);
    const maxSort = featured.reduce((max, f) => Math.max(max, f.sort_order), -1);
    const { error: insertError } = await supabase.from('featured_products').insert({
      product_id: selectedProduct.id,
      feature_type: featureType,
      badge_label: badgeLabel.trim(),
      sort_order: maxSort + 1,
      is_active: true,
    });
    setSubmitting(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setSelectedProduct(null);
    setSearchQuery('');
    setBadgeLabel('');
    setFeatureType('trending');
    await load();
    onChanged();
  }

  async function toggleActive(id: string, currentValue: boolean) {
    const { error: updateError } = await supabase
      .from('featured_products')
      .update({ is_active: !currentValue, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await load();
    onChanged();
  }

  async function moveSort(id: string, direction: -1 | 1) {
    const sorted = [...featured].sort((a, b) => a.sort_order - b.sort_order);
    const index = sorted.findIndex((f) => f.id === id);
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= sorted.length) return;
    const a = sorted[index];
    const b = sorted[swapIndex];
    const updates = [
      supabase.from('featured_products').update({ sort_order: b.sort_order }).eq('id', a.id),
      supabase.from('featured_products').update({ sort_order: a.sort_order }).eq('id', b.id),
    ];
    await Promise.all(updates);
    await load();
    onChanged();
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this product from Hot Deals?')) return;
    const { error: deleteError } = await supabase.from('featured_products').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    await load();
    onChanged();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Admin</p>
            <h2 className="text-xl font-bold text-gray-900">Hot deals</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          <p className="text-sm text-gray-500">
            Promote a product to Hot Deals and its photo will slide across the top of the home page for everyone to see.
          </p>

          {/* Create form */}
          <form onSubmit={handleCreate} className="bg-blue-50 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-gray-900">Promote a product to Hot Deals</h3>

            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Search for a product</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedProduct(null);
                  }}
                  placeholder="Type a product title..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 animate-spin" />}
              </div>
              {searchResults.length > 0 && !selectedProduct && (
                <div className="mt-2 border border-gray-200 rounded-lg overflow-hidden divide-y divide-gray-100 max-h-52 overflow-y-auto">
                  {searchResults.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setSelectedProduct(p); setSearchQuery(p.title); setSearchResults([]); }}
                      className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors flex items-center gap-3"
                    >
                      {p.image_url ? (
                        <img src={p.image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{p.title}</p>
                        <p className="text-xs text-gray-400">{Number(p.price).toLocaleString()} RWF</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {selectedProduct && (
                <div className="mt-2 flex items-center gap-3 bg-white border border-emerald-200 rounded-lg px-3 py-2">
                  {selectedProduct.image_url ? (
                    <img src={selectedProduct.image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-gray-100 shrink-0" />
                  )}
                  <p className="text-sm font-medium text-gray-900 truncate flex-1">{selectedProduct.title}</p>
                  <button type="button" onClick={() => { setSelectedProduct(null); setSearchQuery(''); }} className="text-xs text-gray-400 hover:text-gray-600">
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Type + badge */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
                <div className="flex gap-2">
                  <TypeButton active={featureType === 'trending'} onClick={() => setFeatureType('trending')} icon={<TrendingUp className="w-4 h-4" />} label="Trending" />
                  <TypeButton active={featureType === 'discounted'} onClick={() => setFeatureType('discounted')} icon={<Percent className="w-4 h-4" />} label="Discounted" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Badge label <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={badgeLabel}
                  onChange={(e) => setBadgeLabel(e.target.value)}
                  placeholder={featureType === 'discounted' ? 'e.g. -20%' : 'e.g. Hot'}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
              </div>
            </div>

            {error && <p className="text-red-600 text-xs">{error}</p>}

            <button
              type="submit"
              disabled={submitting || !selectedProduct}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Add to Hot Deals
            </button>
          </form>

          {/* Existing featured */}
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
            </div>
          ) : featured.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No hot deals yet. Promote a product above.</p>
          ) : (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-gray-900">Current Hot Deals ({featured.length})</h3>
              {featured.map((f, idx) => (
                <div
                  key={f.id}
                  className={`rounded-xl p-3 border flex items-center gap-3 ${f.is_active ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-gray-50'}`}
                >
                  <div className="flex flex-col items-center gap-0.5 shrink-0">
                    <GripVertical className="w-4 h-4 text-gray-300" />
                    <div className="flex flex-col">
                      <button
                        onClick={() => moveSort(f.id, -1)}
                        disabled={idx === 0}
                        className="text-[10px] text-gray-400 hover:text-gray-700 disabled:opacity-30 leading-none"
                      >▲</button>
                      <button
                        onClick={() => moveSort(f.id, 1)}
                        disabled={idx === featured.length - 1}
                        className="text-[10px] text-gray-400 hover:text-gray-700 disabled:opacity-30 leading-none"
                      >▼</button>
                    </div>
                  </div>
                  {f.product?.image_url ? (
                    <img src={f.product.image_url} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-gray-100 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{f.product?.title || 'Missing product'}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${f.feature_type === 'discounted' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                        {f.feature_type === 'discounted' ? <Percent className="w-2.5 h-2.5" /> : <TrendingUp className="w-2.5 h-2.5" />}
                        {f.feature_type}
                      </span>
                      {f.badge_label && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{f.badge_label}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => toggleActive(f.id, f.is_active)}
                      className={`p-2 rounded-lg transition-colors ${f.is_active ? 'text-blue-600 hover:bg-blue-100' : 'text-gray-400 hover:bg-gray-200'}`}
                      title={f.is_active ? 'Hide from Hot Deals' : 'Show on Hot Deals'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(f.id)}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TypeButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${active ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}
    >
      {icon}
      {label}
    </button>
  );
}
