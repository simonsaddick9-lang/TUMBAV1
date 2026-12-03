import { useEffect, useState } from 'react';
import { X, Loader2, User, Tag, AlertCircle, Phone, MessageCircle, Instagram, Music2 } from 'lucide-react';
import { supabase, TRUSTED_SELLER_THRESHOLD, type ProductWithProfile } from '@/lib/supabase';
import TrustedBadge from '@/components/TrustedBadge';
import ProductCard from '@/components/ProductCard';

type Props = {
  sellerId: string;
  sellerName: string;
  sellerContact?: { method: string; value: string } | null;
  refreshKey: number;
  onClose: () => void;
  onSelectProduct: (product: ProductWithProfile) => void;
};

function ContactBadge({ method }: { method: string }) {
  const cls = 'w-4 h-4';
  switch (method) {
    case 'whatsapp': return <MessageCircle className={cls} />;
    case 'instagram': return <Instagram className={cls} />;
    case 'tiktok': return <Music2 className={cls} />;
    default: return <Phone className={cls} />;
  }
}

export default function SellerDashboard({ sellerId, sellerName, sellerContact, refreshKey, onClose, onSelectProduct }: Props) {
  const [products, setProducts] = useState<ProductWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    supabase
      .from('products')
      .select('*, profiles:profiles(full_name, phone)')
      .eq('user_id', sellerId)
      .order('created_at', { ascending: false })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
          setProducts([]);
        } else {
          setProducts((data as ProductWithProfile[]) || []);
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sellerId, refreshKey]);

  const soldCount = products.filter((p) => p.status === 'sold').length;
  const availableCount = products.length - soldCount;
  const isTrusted = soldCount >= TRUSTED_SELLER_THRESHOLD;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-gray-50 rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-5xl max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Seller dashboard</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500" title="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <User className="w-7 h-7 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-gray-900 break-words">{sellerName}</h3>
                {isTrusted && <TrustedBadge size="md" />}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">Items from this seller on Tumba Shop</p>
              {sellerContact && (
                <p className="flex items-center gap-1.5 text-sm text-gray-600 mt-1.5">
                  <ContactBadge method={sellerContact.method} />
                  <span className="truncate">{sellerContact.value}</span>
                </p>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <Stat label="Listings" value={products.length} />
              <Stat label="Available" value={availableCount} />
              <Stat label="Sold" value={soldCount} />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" />
            </div>
          ) : error ? (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Could not load this seller's items: {error}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                <Tag className="w-7 h-7 text-gray-300" />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">No items yet</h4>
              <p className="text-sm text-gray-500">This seller has not listed anything.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3 md:gap-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isTrusted={isTrusted}
                  onClick={() => onSelectProduct(product)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-emerald-50 rounded-xl px-3 sm:px-4 py-2.5 text-center min-w-[72px]">
      <div className="text-lg sm:text-xl font-bold text-emerald-700">{value}</div>
      <div className="text-[11px] sm:text-xs font-medium text-emerald-800">{label}</div>
    </div>
  );
}
