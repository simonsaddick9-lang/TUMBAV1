import { useState } from 'react';
import { X, Upload, Loader2, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { supabase, type SiteImages } from '@/lib/supabase';

type Props = {
  images: SiteImages;
  onClose: () => void;
  onSaved: (images: SiteImages) => void;
};

type ImageKey = 'authImageUrl' | 'heroImageUrl';

export default function AdminImageManager({ images, onClose, onSaved }: Props) {
  const [currentImages, setCurrentImages] = useState(images);
  const [uploading, setUploading] = useState<ImageKey | null>(null);
  const [saved, setSaved] = useState<ImageKey | null>(null);
  const [error, setError] = useState('');

  async function handleUpload(key: ImageKey, file: File) {
    setError('');
    setSaved(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Each image must be smaller than 5 MB.');
      return;
    }

    setUploading(key);
    const extension = file.type.split('/')[1].replace('jpeg', 'jpg');
    const path = `admin/${key}-${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from('site-images')
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      console.error('site image upload failed', uploadError);
      setError('Could not upload the image. Please try again.');
      setUploading(null);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from('site-images').getPublicUrl(path);
    const publicUrl = publicUrlData.publicUrl;
    const nextImages = { ...currentImages, [key]: publicUrl };
    const settingKey = key === 'authImageUrl' ? 'auth_image_url' : 'hero_image_url';
    const { error: settingError } = await supabase.from('site_settings').upsert({
      key: settingKey,
      value: publicUrl,
      updated_at: new Date().toISOString(),
    });

    if (settingError) {
      console.error('site image setting update failed', settingError);
      setError('The image uploaded but could not be published. Please try again.');
      setUploading(null);
      return;
    }

    setCurrentImages(nextImages);
    onSaved(nextImages);
    setSaved(key);
    setUploading(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-2xl max-h-[calc(100dvh-0.5rem)] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Admin settings</p>
            <h2 className="text-xl font-bold text-gray-900">Manage public images</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          <p className="text-sm text-gray-500">
            Upload the image shown on the sign-up page or the home page. JPG, PNG, and WebP files up to 5 MB are supported.
          </p>

          <ImageUploadCard
            label="Sign-up page photo"
            hint="Recommended: 1200 × 1600 px for the left panel"
            imageUrl={currentImages.authImageUrl}
            loading={uploading === 'authImageUrl'}
            complete={saved === 'authImageUrl'}
            onFile={(file) => handleUpload('authImageUrl', file)}
          />
          <ImageUploadCard
            label="Home page hero photo"
            hint="Recommended: 1880 × 650 px for the wide banner"
            imageUrl={currentImages.heroImageUrl}
            loading={uploading === 'heroImageUrl'}
            complete={saved === 'heroImageUrl'}
            onFile={(file) => handleUpload('heroImageUrl', file)}
          />

          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function ImageUploadCard({
  label, hint, imageUrl, loading, complete, onFile,
}: {
  label: string;
  hint: string;
  imageUrl: string;
  loading: boolean;
  complete: boolean;
  onFile: (file: File) => void;
}) {
  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden">
      <div className="h-44 bg-gray-100 relative">
        <img src={imageUrl} alt={label} className="w-full h-full object-cover" />
        {loading && (
          <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h3 className="font-semibold text-gray-900">{label}</h3>
          <p className="text-xs text-gray-400 mt-1">{hint}</p>
        </div>
        <label className="w-full sm:w-auto justify-center shrink-0 cursor-pointer inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
          {complete ? <CheckCircle2 className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
          {loading ? 'Uploading' : complete ? 'Published' : 'Choose image'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={loading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFile(file);
              event.currentTarget.value = '';
            }}
          />
        </label>
      </div>
      <div className="px-4 pb-4 flex items-center gap-1.5 text-xs text-gray-400">
        <ImageIcon className="w-3.5 h-3.5" /> The image is visible to all visitors.
      </div>
    </div>
  );
}
