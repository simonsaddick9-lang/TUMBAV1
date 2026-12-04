import { useEffect, useState, useCallback } from 'react';
import {
  ShoppingBag, Plus, Search, Flame, Shirt, Footprints, Bed, Laptop, BookOpen, Package, Hammer, House, UtensilsCrossed,
  LogOut, Tag, Loader2, User as UserIcon, Settings, Megaphone, X, Sparkles, Users, LifeBuoy,
} from 'lucide-react';
import { supabase, CATEGORIES, CATEGORY_IMAGES, getSiteImages, getSiteContacts, getActiveAnnouncement, getActiveFeaturedProducts, HERO_IMAGE, TRUSTED_SELLER_THRESHOLD, type ProductWithProfile, type SiteImages, type SiteContacts, type Announcement, type FeaturedProductWithProduct } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import SellModal from '@/components/SellModal';
import EditModal from '@/components/EditModal';
import ProductDetail from '@/components/ProductDetail';
import ProductCard from '@/components/ProductCard';
import SellerDashboard from '@/components/SellerDashboard';
import AdminImageManager from '@/components/AdminImageManager';
import AdminAnnouncementManager from '@/components/AdminAnnouncementManager';
import AdminFeaturedManager from '@/components/AdminFeaturedManager';
import AdminUserManager from '@/components/AdminUserManager';
import AdminContactManager from '@/components/AdminContactManager';
import SiteFooter from '@/components/SiteFooter';
import FeaturedCarousel from '@/components/FeaturedCarousel';
import type { Product } from '@/lib/supabase';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Flame, Shirt, Footprints, Bed, Laptop, BookOpen, Package, Hammer, House, UtensilsCrossed,
};

type Tab = 'browse' | 'my-listings';

type Props = {
  onRequireAuth: () => void;
};

export default function Marketplace({ onRequireAuth }: Props) {
  const { session, profile, signOut } = useAuthSafe();
  const [tab, setTab] = useState<Tab>('browse');
  const [products, setProducts] = useState<ProductWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [showSellModal, setShowSellModal] = useState(false);
  const [selected, setSelected] = useState<ProductWithProfile | null>(null);
  const [sellerView, setSellerView] = useState<ProductWithProfile | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [editing, setEditing] = useState<Product | null>(null);
  const [trustedSellers, setTrustedSellers] = useState<Set<string>>(new Set());
  const [productRatings, setProductRatings] = useState<Record<string, { avg: number; count: number }>>({});
  const [siteImages, setSiteImages] = useState<SiteImages>({ authImageUrl: HERO_IMAGE, heroImageUrl: HERO_IMAGE });
  const [siteContacts, setSiteContacts] = useState<SiteContacts>({ supportEmail: '', supportPhone: '' });
  const [showAdminContacts, setShowAdminContacts] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminImages, setShowAdminImages] = useState(false);
  const [showAdminAnnouncements, setShowAdminAnnouncements] = useState(false);
  const [showAdminFeatured, setShowAdminFeatured] = useState(false);
  const [showAdminUsers, setShowAdminUsers] = useState(false);
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProductWithProduct[]>([]);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [showAnnouncementBanner, setShowAnnouncementBanner] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('products')
      .select('*, profiles:profiles(full_name, phone)')
      .order('created_at', { ascending: false });

    if (tab === 'my-listings' && session?.user?.id) {
      query = query.eq('user_id', session.user.id);
    }
    if (activeCategory !== 'all') {
      query = query.eq('category', activeCategory);
    }
    if (search.trim()) {
      query = query.ilike('title', `%${search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      console.error(error);
    }
    setProducts((data as ProductWithProfile[]) || []);
    setLoading(false);

    // Batch fetch trusted-seller status + review ratings for displayed products
    const items = (data as ProductWithProfile[]) || [];
    const sellerIds = [...new Set(items.map((p) => p.user_id))];
    const productIds = items.map((p) => p.id);

    if (sellerIds.length > 0) {
      const { data: soldData } = await supabase
        .from('products')
        .select('user_id')
        .in('user_id', sellerIds)
        .eq('status', 'sold');
      const counts: Record<string, number> = {};
      (soldData || []).forEach((row: { user_id: string }) => {
        counts[row.user_id] = (counts[row.user_id] || 0) + 1;
      });
      setTrustedSellers(new Set(sellerIds.filter((id) => (counts[id] || 0) >= TRUSTED_SELLER_THRESHOLD)));
    } else {
      setTrustedSellers(new Set());
    }

    if (productIds.length > 0) {
      const { data: reviewData } = await supabase
        .from('reviews')
        .select('product_id, rating')
        .in('product_id', productIds);
      const ratings: Record<string, { avg: number; count: number }> = {};
      (reviewData || []).forEach((row: { product_id: string; rating: number }) => {
        if (!ratings[row.product_id]) ratings[row.product_id] = { avg: 0, count: 0 };
        ratings[row.product_id].avg += row.rating;
        ratings[row.product_id].count += 1;
      });
      Object.keys(ratings).forEach((pid) => {
        ratings[pid].avg = ratings[pid].avg / ratings[pid].count;
      });
      setProductRatings(ratings);
    } else {
      setProductRatings({});
    }
  }, [tab, activeCategory, search, session?.user?.id]);

  useEffect(() => {
    const debounce = setTimeout(() => loadProducts(), 200);
    return () => clearTimeout(debounce);
  }, [loadProducts]);

  useEffect(() => {
    Promise.all([
      getSiteImages(),
      getSiteContacts(),
      supabase.rpc('is_tumba_admin'),
      getActiveAnnouncement(),
      getActiveFeaturedProducts(),
    ]).then(([images, contacts, adminResult, ann, featured]) => {
      setSiteImages(images);
      setSiteContacts(contacts);
      setIsAdmin(adminResult.data === true);
      setAnnouncement(ann);
      setFeaturedProducts(featured);
    });
  }, []);

  function refreshAnnouncement() {
    getActiveAnnouncement().then(setAnnouncement);
    setShowAnnouncementBanner(true);
  }

  function refreshFeatured() {
    getActiveFeaturedProducts().then(setFeaturedProducts);
  }

  async function handleDelete(product: Product) {
    if (!confirm('Delete this listing permanently?')) return;
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    if (error) {
      alert('Failed to delete: ' + error.message);
      return;
    }
    setSelected(null);
    setDataVersion((v) => v + 1);
    loadProducts();
  }

  return (
    <div className="min-h-screen min-w-0 w-full overflow-x-hidden bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-[1600px] min-w-0 w-full mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-gray-900 hidden xs:block sm:block">TUMBA SHOP</span>
          </div>

          {/* Search bar — inline on desktop */}
          <div className="hidden md:flex flex-1 max-w-xl relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for items..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent focus:bg-white text-sm transition-all"
            />
          </div>

          {/* Tabs */}
          <div className="hidden lg:flex items-center gap-1 bg-gray-100 rounded-xl p-1 shrink-0">
            <TabButton active={tab === 'browse'} onClick={() => setTab('browse')}>Browse</TabButton>
            <TabButton active={tab === 'my-listings'} onClick={() => session ? setTab('my-listings') : onRequireAuth()}>My Listings</TabButton>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => session ? setShowSellModal(true) : onRequireAuth()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl flex items-center gap-1.5 sm:gap-2 transition-colors text-sm shrink-0"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> <span className="hidden sm:inline">Sell item</span>
            </button>
            <div className="flex items-center gap-1 sm:gap-2">
              {session ? (
                <>
                  <div className="hidden sm:flex w-9 h-9 rounded-full bg-emerald-100 items-center justify-center text-emerald-700 font-semibold text-sm">
                    {profile?.full_name?.charAt(0).toUpperCase() || <UserIcon className="w-5 h-5" />}
                  </div>
                  {isAdmin && (
                    <button onClick={() => setShowAdminImages(true)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-600" title="Manage public images">
                      <Settings className="w-5 h-5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button onClick={() => setShowAdminFeatured(true)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-600" title="Manage hot deals">
                      <Sparkles className="w-5 h-5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button onClick={() => setShowAdminUsers(true)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-600" title="Manage admins">
                      <Users className="w-5 h-5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button onClick={() => setShowAdminAnnouncements(true)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-600" title="Manage announcements">
                      <Megaphone className="w-5 h-5" />
                    </button>
                  )}
                  {isAdmin && (
                    <button onClick={() => setShowAdminContacts(true)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-600" title="Manage support contacts">
                      <LifeBuoy className="w-5 h-5" />
                    </button>
                  )}
                  <button onClick={signOut} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500" title="Sign out">
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button onClick={onRequireAuth} className="px-3 py-2 rounded-lg text-sm font-semibold text-emerald-700 hover:bg-emerald-50">
                  Sign in
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile search + tabs */}
        <div className="md:hidden min-w-0 border-t border-gray-100 px-3 py-2 flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            />
          </div>
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5 shrink-0">
            <button
              onClick={() => setTab('browse')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${tab === 'browse' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500'}`}
            >Browse</button>
            <button
              onClick={() => session ? setTab('my-listings') : onRequireAuth()}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${tab === 'my-listings' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500'}`}
            >My Items</button>
          </div>
        </div>
      </header>

      {/* Announcement banner */}
      {announcement && showAnnouncementBanner && (
        <div className="bg-blue-600 text-white">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-2.5 flex items-center gap-3">
            <Megaphone className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <div className="flex-1 min-w-0 text-sm">
              {announcement.title && <span className="font-semibold">{announcement.title}</span>}
              {announcement.title && announcement.body && <span className="hidden sm:inline"> — </span>}
              {announcement.body && <span className="text-blue-50">{announcement.body}</span>}
            </div>
            <button
              onClick={() => setShowAnnouncementBanner(false)}
              className="p-1 rounded hover:bg-blue-500 shrink-0"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hero (browse only) */}
      {tab === 'browse' && (
        <div className="relative h-44 sm:h-56 md:h-64 lg:h-72 xl:h-80 overflow-hidden">
          <img src={siteImages.heroImageUrl} alt="Campus" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/85 via-emerald-900/60 to-teal-800/40" />
          <div className="absolute inset-0 flex items-center">
            <div className="max-w-[1600px] mx-auto px-4 lg:px-6 xl:px-8 w-full">
              <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1.5 sm:mb-2 max-w-lg leading-tight">
                Buy and sell with fellow students
              </h1>
              <p className="text-emerald-50 text-sm sm:text-base lg:text-lg max-w-md leading-relaxed">
                Stoves, clothes, shoes, mattresses, electronics and more — all on campus.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Featured slider (browse only) */}
      {tab === 'browse' && featuredProducts.length > 0 && (
        <FeaturedCarousel items={featuredProducts} onSelect={setSelected} />
      )}

      {/* Categories — shown on all sizes (search is in header) */}
      <div className="max-w-[1600px] min-w-0 w-full mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 pt-4 sm:pt-5">
        {tab === 'browse' && (
          <div className="flex gap-2 sm:gap-2.5 overflow-x-auto pb-2 mb-1 -mx-3 px-3 sm:-mx-4 sm:px-4 lg:mx-0 lg:px-0 snap-x snap-mandatory scroll-px-3 lg:scroll-px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <CategoryChip label="All" active={activeCategory === 'all'} onClick={() => setActiveCategory('all')} />
            {CATEGORIES.map((cat) => {
              const Icon = ICONS[cat.icon];
              return (
                <CategoryChip
                  key={cat.key}
                  label={cat.label}
                  icon={<Icon className="w-4 h-4" />}
                  active={activeCategory === cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="max-w-[1600px] min-w-0 w-full mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 pb-8 sm:pb-10 flex-1">
        {loading ? (
          <div className="flex justify-center py-20 sm:py-24">
            <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-emerald-600 animate-spin" />
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 sm:py-24">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Tag className="w-7 h-7 sm:w-8 sm:h-8 text-gray-300" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">
              {tab === 'my-listings' ? 'You have no listings yet' : 'No items found'}
            </h3>
            <p className="text-sm sm:text-base text-gray-500 mb-4">
              {tab === 'my-listings'
                ? 'Start selling by listing your first item.'
                : 'Try a different search or category.'}
            </p>
            {tab === 'my-listings' && (
              <button
                onClick={() => session ? setShowSellModal(true) : onRequireAuth()}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl transition-colors text-sm sm:text-base"
              >
                <Plus className="w-5 h-5" /> Sell your first item
              </button>
            )}
          </div>
        ) : (
          <div className="min-w-0 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5 sm:gap-3 md:gap-4 lg:gap-5">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isTrusted={trustedSellers.has(product.user_id)}
                ratingInfo={productRatings[product.id]}
                onClick={() => setSelected(product)}
              />
            ))}
          </div>
        )}
      </div>

      <SiteFooter contacts={siteContacts} />

      {/* Modals */}
      {showSellModal && (
        <SellModal
          onClose={() => setShowSellModal(false)}
          onCreated={() => { loadProducts(); if (tab !== 'my-listings') setTab('my-listings'); }}
        />
      )}
      {sellerView && (
        <SellerDashboard
          sellerId={sellerView.user_id}
          sellerName={sellerView.profiles?.full_name || 'Anonymous seller'}
          sellerContact={
            sellerView.contact_value
              ? { method: sellerView.preferred_contact, value: sellerView.contact_value }
              : sellerView.profiles?.phone
                ? { method: 'phone', value: sellerView.profiles.phone }
                : null
          }
          refreshKey={dataVersion}
          onClose={() => setSellerView(null)}
          onSelectProduct={setSelected}
        />
      )}
      {selected && (
        <ProductDetail
          product={selected}
          isOwner={session?.user?.id === selected.user_id}
          isAdmin={isAdmin}
          onRequireAuth={onRequireAuth}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); }}
          onDelete={() => handleDelete(selected)}
          onViewSeller={() => { setSellerView(selected); setSelected(null); }}
        />
      )}
      {editing && (
        <EditModal
          product={editing}
          onClose={() => setEditing(null)}
          onUpdated={() => { setDataVersion((v) => v + 1); loadProducts(); }}
        />
      )}
      {showAdminImages && (
        <AdminImageManager
          images={siteImages}
          onClose={() => setShowAdminImages(false)}
          onSaved={setSiteImages}
        />
      )}
      {showAdminAnnouncements && (
        <AdminAnnouncementManager
          onClose={() => setShowAdminAnnouncements(false)}
          onChanged={refreshAnnouncement}
        />
      )}
      {showAdminFeatured && (
        <AdminFeaturedManager
          onClose={() => setShowAdminFeatured(false)}
          onChanged={refreshFeatured}
        />
      )}
      {showAdminUsers && (
        <AdminUserManager
          onClose={() => setShowAdminUsers(false)}
        />
      )}
      {showAdminContacts && (
        <AdminContactManager
          contacts={siteContacts}
          onClose={() => setShowAdminContacts(false)}
          onSaved={setSiteContacts}
        />
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
        active ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      {children}
    </button>
  );
}

function CategoryChip({
  label, icon, active, onClick,
}: {
  label: string;
  icon?: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 snap-start flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs sm:text-sm font-medium transition-all border ${
        active
          ? 'bg-emerald-600 text-white border-emerald-600'
          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function useAuthSafe() {
  const ctx = useAuth();
  return {
    ...ctx,
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };
}
