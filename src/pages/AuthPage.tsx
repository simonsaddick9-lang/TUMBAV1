import { useEffect, useState } from 'react';
import { ShoppingBag, Lock, User, Phone, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { getSiteImages, HERO_IMAGE, supabase } from '@/lib/supabase';

function phoneToAuthEmail(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  return `${digits}@tumba.shop`;
}

function friendlyAuthError(message: string): string {
  if (/weak|easy to guess|leaked|breached/i.test(message)) {
    return 'That password is on a public list of commonly used passwords, so the sign-in service rejects it. Please add more digits or letters to make it unique — for example, add your birthday or a few extra numbers (at least 6 characters total).';
  }
  return message;
}

export default function AuthPage({ onBack }: { onBack?: () => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authImageUrl, setAuthImageUrl] = useState(HERO_IMAGE);

  useEffect(() => {
    getSiteImages().then((images) => setAuthImageUrl(images.authImageUrl));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const authEmail = phoneToAuthEmail(phone);

    if (mode === 'signup') {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: authEmail,
        password,
      });
      if (signUpError) {
        setError(friendlyAuthError(signUpError.message));
        setLoading(false);
        return;
      }
      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: data.user.id,
          full_name: fullName,
          phone,
        });
        if (profileError) {
          setError('Account created but profile setup failed: ' + profileError.message);
        }
      }
      setLoading(false);
    } else {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password,
      });
      if (signInError) {
        setError('Invalid phone number or password.');
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50">
      {/* Left panel — branding */}
      <div className="relative lg:w-1/2 min-h-[38vh] lg:min-h-screen bg-gradient-to-br from-emerald-600 to-teal-800 text-white px-5 py-8 sm:p-10 lg:p-16 flex flex-col justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `url(${authImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="relative z-10 max-w-md mx-auto lg:mx-0 w-full">
          <div className="flex items-center gap-3 mb-5 sm:mb-8">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">TUMBA SHOP</h1>
          </div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold mb-3 sm:mb-4 leading-tight">
            The campus marketplace where students sell what they no longer need.
          </h2>
          <p className="text-emerald-100 text-base sm:text-lg leading-relaxed mb-5 sm:mb-8">
            Stoves, gas cookers, clothes, shoes, mattresses, electronics, books —
            buy and sell directly with fellow students.
          </p>
          <div className="hidden sm:block space-y-3">
            {['List items in under a minute', 'Browse deals by category', 'Contact sellers directly'].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-emerald-50">
                <div className="w-2 h-2 rounded-full bg-emerald-300" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="lg:w-1/2 flex items-center justify-center px-5 py-8 sm:p-10 lg:p-16 bg-gray-50">
        <div className="w-full max-w-md">
          {onBack && (
            <button onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800">
              <ArrowLeft className="w-4 h-4" /> Continue browsing
            </button>
          )}
          <div className="mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {mode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="text-gray-500 mt-2">
              {mode === 'signup'
                ? 'Join the campus marketplace today — just your phone number.'
                : 'Sign in with your phone number and password.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <FormField
                icon={<User className="w-5 h-5 text-gray-400" />}
                label="Full name"
                type="text"
                value={fullName}
                onChange={setFullName}
                placeholder="John Doe"
                required
              />
            )}

            <FormField
              icon={<Phone className="w-5 h-5 text-gray-400" />}
              label="Phone number"
              type="tel"
              value={phone}
              onChange={setPhone}
              placeholder="+250 7XX XXX XXX"
              required
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                  <Lock className="w-5 h-5 text-gray-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="e.g. 123456"
                  required
                  className="w-full pl-11 pr-12 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">At least 6 characters — numbers are fine, like 200812 or 0788998899.</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-5 h-5 animate-spin" />}
              {mode === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 text-center text-gray-500 text-sm">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button onClick={() => { setMode('signin'); setError(''); }} className="text-emerald-600 font-semibold hover:underline">
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don't have an account?{' '}
                <button onClick={() => { setMode('signup'); setError(''); }} className="text-emerald-600 font-semibold hover:underline">
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FormField({
  icon, label, type, value, onChange, placeholder, required, hint,
}: {
  icon: React.ReactNode;
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      <div className="relative">
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2">{icon}</div>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
        />
      </div>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}
