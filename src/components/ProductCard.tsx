import { Tag, Star, MapPin } from 'lucide-react';
import type { ProductWithProfile } from '@/lib/supabase';
import TrustedBadge from '@/components/TrustedBadge';

type Props = {
  product: ProductWithProfile;
  onClick: () => void;
  isTrusted: boolean;
  ratingInfo?: { avg: number; count: number };
};

export default function ProductCard({ product, onClick, isTrusted, ratingInfo }: Props) {
  return (
    <button
      onClick={onClick}
      className="group text-left bg-white rounded-lg sm:rounded-2xl overflow-hidden border border-gray-100 hover:shadow-md sm:hover:shadow-lg hover:border-emerald-200 transition-all duration-200 flex flex-col"
    >
      <div className="relative aspect-square sm:h-44 md:h-48 overflow-hidden bg-gray-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <Tag className="w-10 h-10 sm:w-12 sm:h-12" />
          </div>
        )}
        {product.status === 'sold' && (
          <div className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-red-500 text-white text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">
            SOLD
          </div>
        )}
        {isTrusted && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3">
            <TrustedBadge size="sm" />
          </div>
        )}
      </div>
      <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-900 line-clamp-1 text-xs sm:text-sm md:text-base mb-1">{product.title}</h3>
        <p className="text-xs sm:text-sm text-gray-500 line-clamp-2 mb-2 sm:mb-3 leading-relaxed hidden sm:block">{product.description}</p>
        {product.location && (
          <div className="flex items-center gap-1 text-[10px] sm:text-xs text-gray-400 mb-2 sm:mb-3 line-clamp-1">
            <MapPin className="w-3 h-3 shrink-0 text-emerald-500" />
            <span className="truncate">{product.location}</span>
          </div>
        )}
        <div className="flex items-center justify-between mt-auto">
          <span className="text-sm sm:text-lg font-bold text-emerald-600">
            {Number(product.price).toLocaleString()} <span className="text-[10px] sm:text-xs font-medium">RWF</span>
          </span>
          {ratingInfo && ratingInfo.count > 0 ? (
            <span className="flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs text-gray-500">
              <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-yellow-400 fill-yellow-400" />
              {ratingInfo.avg.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}
