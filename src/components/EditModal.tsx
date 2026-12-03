import { useState, useRef } from 'react';
import { X, Flame, Shirt, Footprints, Bed, Laptop, BookOpen, Package, Hammer, House, UtensilsCrossed, MapPin, Loader2, ImagePlus, Trash2, Phone, MessageCircle, Instagram, Music2 } from 'lucide-react';
import { supabase, CATEGORIES, CONDITIONS, CATEGORY_IMAGES, CONTACT_METHODS, uploadProductImage, validateImageFile, type Product, type ContactMethodKey } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Flame, Shirt, Footprints, Bed, Laptop, BookOpen, Package, Hammer, House, UtensilsCrossed,
};

const CONTACT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  phone: Phone,
  whatsapp: MessageCircle,
  instagram: Instagram,
  tiktok: Music2,
};

const MAX_PHOTOS = 5;

type Props = {
  product: Product;
  onClose: () => void;
  onUpdated: () => void;
};

export default function EditModal({ product, onClose, onUpdated }: Props) {
  const { session } = useAuth();
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description);
  const [price, setPrice] = useState(String(product.price));
  const [category, setCategory] = useState(product.category);
  const [condition, setCondition] = useState(product.condition);
  const [photos, setPhotos] = useState<string[]>(
    Array.isArray(product.image_urls) ? product.image_urls : []
  );
  const [uploading, setUploading] = useState(false);
  const [preferredContact, setPreferredContact] = useState<ContactMethodKey>(
    (CONTACT_METHODS.some((m) => m.key === product.preferred_contact) ? product.preferred_contact : 'phone') as ContactMethodKey
  );
  const [contactValue, setContactValue] = useState(product.contact_value || '');
  const [status, setStatus] = useState(product.status);
  const [location, setLocation] = useState(product.location || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError('');
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setError(`You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const toUpload = Array.from(files).slice(0, room);
    setUploading(true);
    const uploaded: string[] = [];
    for (const file of toUpload) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setError(validationError);
        continue;
      }
      if (!session?.user?.id) {
        setError('You must be signed in to upload photos.');
        break;
      }
      const { url, error: uploadError } = await uploadProductImage(session.user.id, file);
      if (uploadError) {
        setError(uploadError);
        continue;
      }
      uploaded.push(url);
    }
    setPhotos((prev) => [...prev, ...uploaded]);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const allUrls = [...photos];
    const mainImage = allUrls[0] || CATEGORY_IMAGES[category] || '';

    const { error: updateError } = await supabase
      .from('products')
      .update({
        title,
        description,
        price: parseFloat(price) || 0,
        category,
        condition,
        image_url: mainImage,
        image_urls: allUrls,
        preferred_contact: preferredContact,
        contact_value: contactValue.trim() || null,
        status,
        location: location.trim() || null,
      })
      .eq('id', product.id);

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    onUpdated();
    onClose();
  }

  const contactPlaceholder = CONTACT_METHODS.find((m) => m.key === preferredContact)?.hint || '';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900">Edit listing</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((cat) => {
                const Icon = ICONS[cat.icon];
                const active = category === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setCategory(cat.key)}
                    className={`flex flex-col items-center gap-1 p-2.5 sm:p-3 rounded-xl border-2 transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] font-medium text-center leading-tight">{cat.label.split(' & ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Photos */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Photos <span className="text-gray-400 font-normal">(up to {MAX_PHOTOS}, first one is the cover)</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {photos.map((url, idx) => (
                <div key={url} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200">
                  <img src={url} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                      Cover
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setPhotos((prev) => prev.filter((p) => p !== url))}
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-white/90 text-red-500 hover:bg-white shadow-sm"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {photos.length < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="aspect-square rounded-xl border-2 border-dashed border-gray-300 text-gray-400 hover:border-emerald-400 hover:text-emerald-600 transition-colors flex flex-col items-center justify-center gap-1"
                >
                  {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
                  <span className="text-[11px] font-medium">{uploading ? 'Uploading' : 'Add photo'}</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <p className="text-xs text-gray-400 mt-1.5">JPG, PNG, or WebP, up to 5 MB each.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Price (RWF)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min="0"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
              >
                {CONDITIONS.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white"
            >
              <option value="available">Available</option>
              <option value="sold">Sold</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Location <span className="text-gray-400 font-normal">(where the item is)</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Gikondo, Kigali or Campus B, Block 3"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Preferred contact */}
          <div className="bg-emerald-50 rounded-xl p-4 space-y-3">
            <label className="block text-sm font-semibold text-gray-900">How should buyers contact you?</label>
            <div className="grid grid-cols-2 gap-2">
              {CONTACT_METHODS.map((m) => {
                const Icon = CONTACT_ICONS[m.key];
                const active = preferredContact === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setPreferredContact(m.key)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
                      active
                        ? 'border-emerald-500 bg-white text-emerald-700'
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" /> {m.label}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              placeholder={contactPlaceholder}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500">Shown to buyers so they can reach you about this item.</p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
