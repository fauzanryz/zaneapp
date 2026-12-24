import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { signInWithGoogle } from '@/lib/auth';
import { getSupabaseClient } from '@/lib/supabase';
import { AuthContext } from '@/contexts/auth-state';
import type { AuthContextValue } from '@/contexts/auth-state';
import { unregisterTaskReminderDevice } from '@/features/planner/reminder-device';

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Terjadi kesalahan yang tidak diketahui.';
}

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let unsubscribe: (() => void) | undefined;

    void Promise.resolve()
      .then(() => getSupabaseClient())
      .then(async (supabase) => {
        if (!isMounted) {
          return;
        }

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (isMounted) {
            setSession(nextSession);
          }
        });
        unsubscribe = () => subscription.unsubscribe();

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!isMounted) {
          return;
        }

        if (sessionError) {
          setError(sessionError.message);
        } else {
          setSession(data.session);
        }
        setIsLoading(false);
      })
      .catch((initializationError: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(initializationError));
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      unsubscribe?.();
    };
  }, []);

  const signIn = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (signInError) {
      setError(getErrorMessage(signInError));
    } finally {
      setIsBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsBusy(true);
    setError(null);
    try {
      try {
        await unregisterTaskReminderDevice();
      } catch {
        // best-effort; logout must still proceed
      }
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        throw signOutError;
      }
    } catch (signOutError) {
      setError(getErrorMessage(signOutError));
    } finally {
      setIsBusy(false);
    }
  }, []);

  const value: AuthContextValue = useMemo(
    () => ({ session, isLoading, isBusy, error, signIn, signOut }),
    [session, isLoading, isBusy, error, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
