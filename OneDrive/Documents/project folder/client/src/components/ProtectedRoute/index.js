import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '../../store/authStore';

export default function ProtectedRoute({ children }) {
  const router = useRouter();
  const { isAuthenticated, initAuth } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    // Check if token exists in localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('agentflow_auth');
      if (!stored) {
        router.replace('/login');
      }
    }
  }, [isAuthenticated, router]);

  return <>{children}</>;
}
