import { useEffect, useState } from 'react';
import { X, Phone, User, Tag, Pencil, Trash2, Star, Loader2, Send, MapPin, Store, ShieldAlert, MessageCircle, Instagram, Music2, Link as LinkIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase, CATEGORIES, CONDITIONS, getSellerSoldCount, getProductReviews, TRUSTED_SELLER_THRESHOLD, type ProductWithProfile, type ReviewWithProfile } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import TrustedBadge from '@/components/TrustedBadge';

type Props = {
  product: ProductWithProfile;
  isOwner: boolean;
  isAdmin: boolean;
  onRequireAuth: () => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onViewSeller: () => void;
};

const CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  CONDITIONS.map((c) => [c.key, c.label])
);
const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label])
);

export default function ProductDetail({ product, isOwner, isAdmin, onRequireAuth, onClose, onEdit, onDelete, onViewSeller }: Props) {
  const { session } = useAuth();
  const [trusted, setTrusted] = useState(false);
  const [soldCount, setSoldCount] = useState(0);
  const [reviews, setReviews] = useState<ReviewWithProfile[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);

  const allPhotos = [
    product.image_url,
    ...(Array.isArray(product.image_urls) ? product.image_urls : []),
  ].filter((url, idx, arr): url is string => Boolean(url) && arr.indexOf(url) === idx);
  const currentPhoto = allPhotos[Math.min(photoIndex, allPhotos.length - 1)] || '';

  useEffect(() => {
    setPhotoIndex(0);
    getSellerSoldCount(product.user_id).then((count) => {
      setSoldCount(count);
      setTrusted(count >= TRUSTED_SELLER_THRESHOLD);
    });
    setLoadingReviews(true);
    getProductReviews(product.id).then((data) => {
      setReviews(data);
      setLoadingReviews(false);
    });
  }, [product.user_id, product.id]);

  function contactHref(method: string, value: string): string {
    switch (method) {
      case 'whatsapp': {
        const digits = value.replace(/[^0-9]/g, '');
        return `https://wa.me/${digits}`;
      }
      case 'instagram':
        return value.startsWith('http') ? value : `https://instagram.com/${value.replace('@', '')}`;
      case 'tiktok':
        return value.startsWith('http') ? value : `https://tiktok.com/@${value.replace('@', '')}`;
      default:
        return `tel:${value}`;
    }
  }

  function contactLabel(method: string): string {
    switch (method) {
      case 'whatsapp': return 'Chat on WhatsApp';
      case 'instagram': return 'Open Instagram';
      case 'tiktok': return 'Open TikTok';
      default: return 'Call seller';
    }
  }

  function ContactIcon({ method }: { method: string }) {
    switch (method) {
      case 'whatsapp': return <MessageCircle className="w-5 h-5" />;
      case 'instagram': return <Instagram className="w-5 h-5" />;
      case 'tiktok': return <Music2 className="w-5 h-5" />;
      default: return <Phone className="w-5 h-5" />;
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReviewError('');
    setSubmitting(true);

    const { data: existing } = await supabase
      .from('reviews')
      .select('id')
      .eq('product_id', product.id)
      .eq('user_id', session?.user?.id)
      .maybeSingle();

    if (existing) {
      const { error: updateError } = await supabase
        .from('reviews')
        .update({ rating, comment })
        .eq('id', existing.id);
      if (updateError) setReviewError(updateError.message);
    } else {
      const { error: insertError } = await supabase.from('reviews').insert({
        product_id: product.id,
        user_id: session?.user?.id,
        rating,
        comment,
      });
      if (insertError) setReviewError(insertError.message);
    }

    setSubmitting(false);
    if (!reviewError) {
      setComment('');
      setRating(5);
      getProductReviews(product.id).then(setReviews);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    if (!error) {
      getProductReviews(product.id).then(setReviews);
    }
  }

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="relative h-48 sm:h-72 rounded-t-2xl overflow-hidden bg-gray-100">
          {currentPhoto ? (
            <img src={currentPhoto} alt={product.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-300">
              <Tag className="w-16 h-16" />
            </div>
          )}
          {allPhotos.length > 1 && (
            <>
              <button
                onClick={() => setPhotoIndex((i) => (i - 1 + allPhotos.length) % allPhotos.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white text-gray-700 shadow-sm transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => setPhotoIndex((i) => (i + 1) % allPhotos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 hover:bg-white text-gray-700 shadow-sm transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {allPhotos.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPhotoIndex(i)}
                    className={`h-1.5 rounded-full transition-all ${i === photoIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`}
                    aria-label={`Photo ${i + 1}`}
                  />
                ))}
              </div>
            </>
          )}
          <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-lg bg-white/80 backdrop-blur-sm hover:bg-white text-gray-700 shadow-sm">
            <X className="w-5 h-5" />
          </button>
          {product.status === 'sold' && (
            <div className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-4 py-1.5 rounded-full shadow-lg">
              SOLD
            </div>
          )}
        </div>

        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4 mb-2">
            <div>
              <span className="inline-block text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2">
                {CATEGORY_LABELS[product.category] || product.category}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">{product.title}</h2>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl sm:text-2xl font-bold text-emerald-600 whitespace-nowrap">
                {Number(product.price).toLocaleString()} <span className="text-sm font-medium">RWF</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              product.condition === 'new' || product.condition === 'like-new'
                ? 'bg-green-50 text-green-700'
                : 'bg-amber-50 text-amber-700'
            }`}>
              {CONDITION_LABELS[product.condition] || product.condition}
            </span>
            {avgRating && (
              <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-yellow-50 text-yellow-700">
                <Star className="w-3.5 h-3.5 fill-current" /> {avgRating} ({reviews.length})
              </span>
            )}
          </div>

          <p className="text-gray-600 leading-relaxed mb-4">{product.description}</p>

          {product.location && (
            <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-4">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{product.location}</span>
            </div>
          )}

          {/* Seller info */}
          <div className="border-t border-gray-100 pt-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Seller information</h3>
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900">
                    {product.profiles?.full_name || 'Anonymous seller'}
                  </span>
                  {trusted && <TrustedBadge size="sm" />}
                </div>
                {product.contact_value && product.preferred_contact !== 'phone' && (
                  <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                    <ContactIcon method={product.preferred_contact} />
                    <span className="truncate">{product.contact_value}</span>
                  </div>
                )}
                {product.preferred_contact === 'phone' && product.profiles?.phone && (
                  <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                    <Phone className="w-4 h-4" /> {product.profiles.phone}
                  </div>
                )}
                <div className="text-xs text-gray-400 pt-0.5">{soldCount} item{soldCount !== 1 ? 's' : ''} sold</div>
                <button
                  onClick={onViewSeller}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900 transition-colors"
                >
                  <Store className="w-4 h-4" /> View all items from this seller
                </button>
              </div>
            </div>
          </div>

          {/* Reviews section */}
          <div className="border-t border-gray-100 pt-5 mt-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Reviews {reviews.length > 0 && <span className="text-gray-400 font-normal">({reviews.length})</span>}
            </h3>

            {/* Review form — only for non-owners */}
            {!isOwner && session?.user?.id !== product.user_id && session && (
              <form onSubmit={handleReviewSubmit} className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-2 mb-3 min-w-0">
                  <span className="text-sm text-gray-600 mr-1">Your rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          (hoverRating || rating) >= star
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  placeholder="Share your experience with this product or seller..."
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none text-sm"
                />
                {reviewError && (
                  <p className="text-red-600 text-xs mt-2">{reviewError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Submit review
                </button>
              </form>
            )}

            {!session && !isOwner && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 mb-4">
                <p className="text-sm text-emerald-800 mb-3">Sign in to leave a review for this product.</p>
                <button onClick={onRequireAuth} className="text-sm font-semibold text-emerald-700 hover:text-emerald-900">
                  Sign in to review
                </button>
              </div>
            )}

            {isOwner && (
              <p className="text-sm text-gray-400 mb-4">You can't review your own listing.</p>
            )}

            {/* Reviews list */}
            {loadingReviews ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-6 h-6 text-gray-300 animate-spin" />
              </div>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No reviews yet. Be the first to review!</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold text-xs">
                          {review.profiles?.full_name?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <span className="text-sm font-semibold text-gray-900">
                          {review.profiles?.full_name || 'Anonymous'}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
                    )}
                    {review.user_id === session?.user?.id && (
                      <button
                        onClick={() => handleDeleteReview(review.id)}
                        className="text-xs text-red-500 hover:text-red-600 mt-2 font-medium"
                      >
                        Delete my review
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {isOwner ? (
            <div className="flex flex-col sm:flex-row gap-3 mt-6 pt-5 border-t border-gray-100">
              <button
                onClick={onEdit}
                className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <Pencil className="w-4 h-4" /> Edit
              </button>
              <button
                onClick={onDelete}
                className="flex-1 py-3 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          ) : (
            <>
              {(product.contact_value || product.profiles?.phone) && (
                session ? (
                  <a
                    href={contactHref(product.preferred_contact, product.contact_value || product.profiles?.phone || '')}
                    target={product.preferred_contact === 'phone' ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className="mt-6 flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-center transition-colors"
                  >
                    <ContactIcon method={product.preferred_contact} />
                    {contactLabel(product.preferred_contact)}
                  </a>
                ) : (
                  <button
                    onClick={onRequireAuth}
                    className="mt-6 block w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-center transition-colors"
                  >
                    Sign in to contact seller
                  </button>
                )
              )}
              {isAdmin && (
                <div className="mt-6 pt-5 border-t border-gray-100">
                  <p className="text-xs text-gray-400 mb-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" /> Admin tools
                  </p>
                  <button
                    onClick={onDelete}
                    className="w-full py-3 rounded-xl bg-red-50 text-red-600 font-semibold hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Delete this listing
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
