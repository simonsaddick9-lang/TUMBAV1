import { useEffect, useState, useRef } from 'react';
import { TrendingUp, Percent, ChevronLeft, ChevronRight } from 'lucide-react';
import type { FeaturedProductWithProduct } from '@/lib/supabase';

type Props = {
  items: FeaturedProductWithProduct[];
  onSelect: (product: FeaturedProductWithProduct['product']) => void;
};

export default function FeaturedCarousel({ items, onSelect }: Props) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const count = items.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 4000);
    return () => clearInterval(timer);
  }, [count, paused]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;

  const go = (dir: -1 | 1) => setIndex((i) => (i + dir + count) % count);

  return (
    <div
      className="relative w-full min-w-0 overflow-hidden bg-gray-900"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        className="flex min-w-0 transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {items.map((featured) => {
          const product = featured.product;
          if (!product) return null;
          const isDiscounted = featured.feature_type === 'discounted';
          return (
            <div key={featured.id} className="w-full shrink-0 relative">
              <button
                onClick={() => onSelect(product)}
                className="relative block w-full min-w-0 h-44 sm:h-56 md:h-64 lg:h-72 text-left"
              >
                {product.image_url ? (
                  <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-emerald-800 to-teal-700" />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
                {/* Badge */}
                {(featured.badge_label || isDiscounted || featured.feature_type === 'trending') && (
                  <div className="absolute top-3 left-3 sm:top-4 sm:left-4 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${isDiscounted ? 'bg-red-500 text-white' : 'bg-orange-500 text-white'}`}>
                      {isDiscounted ? <Percent className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                      {isDiscounted ? 'Hot Deal' : 'Trending'}
                    </span>
                    {featured.badge_label && (
                      <span className="inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full bg-white/90 text-gray-900">
                        {featured.badge_label}
                      </span>
                    )}
                  </div>
                )}
                {/* Text */}
                <div className="absolute inset-0 flex items-end">
                  <div className="p-3 sm:p-5 md:p-6 w-full">
                    <h3 className="text-white font-bold text-base sm:text-xl md:text-2xl line-clamp-1 mb-1 drop-shadow-lg">
                      {product.title}
                    </h3>
                    <p className="text-gray-100 text-xs sm:text-sm line-clamp-1 mb-2 max-w-md drop-shadow">
                      {product.description}
                    </p>
                    <span className="inline-flex items-baseline gap-1">
                      <span className="text-emerald-400 font-bold text-lg sm:text-2xl drop-shadow-lg">
                        {Number(product.price).toLocaleString()}
                      </span>
                      <span className="text-emerald-300 text-xs sm:text-sm font-medium">RWF</span>
                    </span>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Arrows */}
      {count > 1 && (
        <>
          <button
            onClick={() => go(-1)}
            className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white transition-colors"
            aria-label="Previous"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => go(1)}
            className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-sm text-white transition-colors"
            aria-label="Next"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Dots */}
      {count > 1 && (
        <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
