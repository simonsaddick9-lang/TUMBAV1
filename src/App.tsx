import { useState } from 'react';
import { Loader2, ShoppingBag } from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import AuthPage from '@/pages/AuthPage';
import Marketplace from '@/pages/Marketplace';

function AppContent() {
  const { session, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center">
          <ShoppingBag className="w-8 h-8 text-white" />
        </div>
        <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (session) {
    return <Marketplace onRequireAuth={() => setShowAuth(true)} />;
  }

  return showAuth
    ? <AuthPage onBack={() => setShowAuth(false)} />
    : <Marketplace onRequireAuth={() => setShowAuth(true)} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
