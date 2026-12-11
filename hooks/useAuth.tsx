import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import {
  deleteOwnAccount as deleteOwnAccountService,
  fetchProfile,
  signIn as signInService,
  signOut as signOutService,
  signUp as signUpService,
} from '@/services/auth.service';
import type { SignInInput, SignUpInput } from '@/types/app';
import type { Profile } from '@/types/database';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (input: SignUpInput) => Promise<{ hasSession: boolean }>;
  signIn: (input: SignInInput) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  applyProfile: (next: Profile) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * 認証状態をアプリ全体で共有する Provider
 *
 * - Supabase Auth の onAuthStateChange でセッション変化を監視
 * - ログイン時に profiles テーブルからプロフィールを取得
 * - loading が true の間は Auth ガードがリダイレクトしない（ちらつき防止）
 * - TOKEN_REFRESHED ではプロフィール再取得も画面アンマウントもしない
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileChecked, setProfileChecked] = useState(false);
  const profileRequestId = useRef(0);
  const sessionEpoch = useRef(0);
  const userIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const requestId = ++profileRequestId.current;
    try {
      const data = await fetchProfile(userId);
      if (requestId !== profileRequestId.current) return;
      setProfile(data);
    } catch {
      if (requestId !== profileRequestId.current) return;
      setProfile(null);
    } finally {
      if (requestId === profileRequestId.current) {
        setProfileChecked(true);
      }
    }
  }, []);

  const applyProfile = useCallback((next: Profile) => {
    profileRequestId.current += 1;
    setProfile(next);
    setProfileChecked(true);
  }, []);

  const clearAuthState = useCallback(() => {
    userIdRef.current = null;
    profileRequestId.current += 1;
    setSession(null);
    setUser(null);
    setProfile(null);
    setProfileChecked(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const applySession = (next: Session | null) => {
      sessionEpoch.current += 1;
      const nextId = next?.user?.id ?? null;
      const userChanged = userIdRef.current !== nextId;
      userIdRef.current = nextId;
      setSession(next);
      setUser(next?.user ?? null);

      if (!nextId) {
        profileRequestId.current += 1;
        setProfile(null);
        setProfileChecked(true);
        return;
      }

      if (userChanged) {
        setProfileChecked(false);
        setTimeout(() => {
          if (!cancelled && userIdRef.current === nextId) {
            void loadProfile(nextId);
          }
        }, 0);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (cancelled) return;

      // トークン更新で loading を立てると Stack が外れてログイン画面に戻る
      if (event === 'TOKEN_REFRESHED') {
        if (newSession) {
          setSession(newSession);
          setUser(newSession.user ?? null);
        }
        return;
      }

      applySession(newSession);

      if (event === 'INITIAL_SESSION') {
        setLoading(false);
      }
    });

    const safety = setTimeout(() => setLoading(false), 4000);

    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }) => {
        if (cancelled || sessionEpoch.current > 0) return;
        applySession(currentSession);
        if (currentSession?.user) {
          void loadProfile(currentSession.user.id).finally(() => {
            if (!cancelled) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled && sessionEpoch.current === 0) setLoading(false);
      });

    return () => {
      cancelled = true;
      clearTimeout(safety);
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signUp = useCallback(async (input: SignUpInput) => {
    const data = await signUpService(input);
    return { hasSession: !!data.session };
  }, []);

  const signIn = useCallback(
    async (input: SignInInput) => {
      const data = await signInService(input);
      const nextUser = data.session?.user ?? null;
      userIdRef.current = nextUser?.id ?? null;
      setSession(data.session);
      setUser(nextUser);
      setProfileChecked(false);
      if (nextUser) {
        await loadProfile(nextUser.id);
      } else {
        setProfileChecked(true);
      }
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    await signOutService();
    clearAuthState();
  }, [clearAuthState]);

  const deleteAccount = useCallback(async () => {
    await deleteOwnAccountService();
    clearAuthState();
  }, [clearAuthState]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfile(user.id);
    }
  }, [user, loadProfile]);

  const ready = loading || (!!session && !profileChecked);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      loading: ready,
      signUp,
      signIn,
      signOut,
      deleteAccount,
      refreshProfile,
      applyProfile,
    }),
    [
      session,
      user,
      profile,
      ready,
      signUp,
      signIn,
      signOut,
      deleteAccount,
      refreshProfile,
      applyProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
