import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export type Profile = {
  id: string;
  full_name: string;
  phone: string;
  campus: string;
  avatar_url: string;
  created_at: string;
};

export type Product = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  image_url: string;
  image_urls: string[];
  preferred_contact: string;
  contact_value: string | null;
  status: string;
  location: string | null;
  created_at: string;
};

export const CONTACT_METHODS = [
  { key: 'phone', label: 'Phone call', hint: 'Leave your phone number' },
  { key: 'whatsapp', label: 'WhatsApp', hint: 'Leave your WhatsApp number' },
  { key: 'instagram', label: 'Instagram', hint: 'Leave your Instagram profile link' },
  { key: 'tiktok', label: 'TikTok', hint: 'Leave your TikTok profile link' },
] as const;

export type ContactMethodKey = (typeof CONTACT_METHODS)[number]['key'];

export async function uploadProductImage(userId: string, file: File): Promise<{ url: string; error: string | null }> {
  const extension = file.type.split('/')[1].replace('jpeg', 'jpg');
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    console.error('product image upload failed', uploadError);
    return { url: '', error: 'Could not upload the image. Please try again.' };
  }
  const { data } = supabase.storage.from('product-images').getPublicUrl(path);
  return { url: data.publicUrl, error: null };
}

export function validateImageFile(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return 'Please choose JPG, PNG, or WebP images.';
  }
  if (file.size > 5 * 1024 * 1024) {
    return 'Each image must be smaller than 5 MB.';
  }
  return null;
}

export type ProductWithProfile = Product & {
  profiles: Pick<Profile, 'full_name' | 'campus' | 'phone'> | null;
};

export const CATEGORIES = [
  { key: 'kitchen', label: 'Kitchen & Gas', icon: 'Flame' },
  { key: 'clothing', label: 'Clothing', icon: 'Shirt' },
  { key: 'shoes', label: 'Shoes', icon: 'Footprints' },
  { key: 'furniture', label: 'Furniture & Mattress', icon: 'Bed' },
  { key: 'electronics', label: 'Electronics', icon: 'Laptop' },
  { key: 'books', label: 'Books', icon: 'BookOpen' },
  { key: 'food-service', label: 'Food & Service', icon: 'UtensilsCrossed' },
  { key: 'home-materials', label: 'Home Materials', icon: 'Hammer' },
  { key: 'house-for-rent', label: 'House for Rent', icon: 'House' },
  { key: 'other', label: 'Other', icon: 'Package' },
] as const;

export const CONDITIONS = [
  { key: 'new', label: 'New' },
  { key: 'like-new', label: 'Like New' },
  { key: 'good', label: 'Good' },
  { key: 'fair', label: 'Fair' },
] as const;

export const CATEGORY_IMAGES: Record<string, string> = {
  kitchen: 'https://images.pexels.com/photos/16927367/pexels-photo-16927367.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  clothing: 'https://images.pexels.com/photos/18533669/pexels-photo-18533669.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  shoes: 'https://images.pexels.com/photos/19845610/pexels-photo-19845610.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  furniture: 'https://images.pexels.com/photos/34277682/pexels-photo-34277682.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  electronics: 'https://images.pexels.com/photos/12200696/pexels-photo-12200696.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  books: 'https://images.pexels.com/photos/2002217/pexels-photo-2002217.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'food-service': 'https://images.pexels.com/photos/28736731/pexels-photo-28736731.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'home-materials': 'https://images.pexels.com/photos/10284048/pexels-photo-10284048.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  'house-for-rent': 'https://images.pexels.com/photos/8963083/pexels-photo-8963083.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
  other: 'https://images.pexels.com/photos/30559968/pexels-photo-30559968.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
};

export type Review = {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
};

export type ReviewWithProfile = Review & {
  profiles: Pick<Profile, 'full_name'> | null;
};

export const TRUSTED_SELLER_THRESHOLD = 5;

export async function getSellerSoldCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'sold');
  if (error) return 0;
  return count || 0;
}

export async function getProductReviews(productId: string): Promise<ReviewWithProfile[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*, profiles:profiles(full_name)')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as ReviewWithProfile[]) || [];
}

export type Announcement = {
  id: string;
  title: string;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export async function getActiveAnnouncement(): Promise<Announcement | null> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return (data as Announcement) || null;
}

export type FeaturedProduct = {
  id: string;
  product_id: string;
  feature_type: string;
  badge_label: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type FeaturedProductWithProduct = FeaturedProduct & {
  product: ProductWithProfile | null;
};

export async function getActiveFeaturedProducts(): Promise<FeaturedProductWithProduct[]> {
  const { data, error } = await supabase
    .from('featured_products')
    .select('*, product:products(*, profiles:profiles(full_name, phone))')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('getActiveFeaturedProducts error', error);
    return [];
  }
  const rows = (data || []) as unknown as Array<FeaturedProduct & { product: ProductWithProfile | null }>;
  return rows.filter((row) => row.product !== null);
}

export async function getAllFeaturedProducts(): Promise<FeaturedProductWithProduct[]> {
  const { data, error } = await supabase
    .from('featured_products')
    .select('*, product:products(*, profiles:profiles(full_name, phone))')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    console.error('getAllFeaturedProducts error', error);
    return [];
  }
  return (data || []) as unknown as Array<FeaturedProduct & { product: ProductWithProfile | null }>;
}

export async function getAllAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data as Announcement[]) || [];
}

export type SiteImages = {
  authImageUrl: string;
  heroImageUrl: string;
};

export type SiteContacts = {
  supportEmail: string;
  supportPhone: string;
};

export const HERO_IMAGE = 'https://images.pexels.com/photos/7972324/pexels-photo-7972324.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

export async function getSiteImages(): Promise<SiteImages> {
  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', ['auth_image_url', 'hero_image_url']);

  const values = Object.fromEntries((data || []).map((setting: { key: string; value: string }) => [setting.key, setting.value]));
  return {
    authImageUrl: values.auth_image_url || HERO_IMAGE,
    heroImageUrl: values.hero_image_url || HERO_IMAGE,
  };
}

export async function getSiteContacts(): Promise<SiteContacts> {
  const { data } = await supabase
    .from('site_settings')
    .select('key, value')
    .in('key', ['support_email', 'support_phone']);

  const values = Object.fromEntries((data || []).map((setting: { key: string; value: string }) => [setting.key, setting.value]));
  return {
    supportEmail: values.support_email || '',
    supportPhone: values.support_phone || '',
  };
}

export async function saveSupportContacts(contacts: SiteContacts): Promise<{ error: string | null }> {
  const rows = [
    { key: 'support_email', value: contacts.supportEmail.trim() },
    { key: 'support_phone', value: contacts.supportPhone.trim() },
  ];
  const { error } = await supabase.from('site_settings').upsert(
    rows.map((row) => ({ ...row, updated_at: new Date().toISOString() })),
  );
  if (error) return { error: 'Could not save the support contacts. Please try again.' };
  return { error: null };
}

