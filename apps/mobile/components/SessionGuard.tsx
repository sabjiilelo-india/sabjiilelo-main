import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { toast } from './toast';

/** If the session ends while the app is open (refresh token expired, account blocked), go back to login instead of hanging. */
export function SessionGuard() {
  const { status } = useAuth();
  const wasIn = useRef(false);
  useEffect(() => {
    if (status === 'in') wasIn.current = true;
    else if (status === 'out' && wasIn.current) {
      wasIn.current = false;
      router.replace('/login');
      toast('Please log in again');
    }
  }, [status]);
  return null;
}
