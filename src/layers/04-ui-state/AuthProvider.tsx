import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AuthUseCases, ProfileUseCases } from '../07-application';
import type {
  ActiveSessionItem,
  BioDraft,
  ProfileUpdatePayload,
  SessionState,
  UserProfile,
} from '../08-domain';

interface AuthContextValue {
  readonly session: SessionState;
  readonly myProfile: UserProfile | null;
  readonly authError: string | null;
  readonly clearAuthError: () => void;
  readonly refreshUser: () => Promise<void>;
  readonly register: (input: {
    email: string;
    password: string;
    username: string;
    displayName: string;
  }) => Promise<{ requiresEmailVerification: boolean; demoVerificationToken?: string }>;
  readonly verifyEmail: (token: string, type?: 'signup' | 'email') => Promise<boolean>;
  readonly resendVerification: (email: string) => Promise<{ message: string }>;
  readonly establishSessionFromTokens: (accessToken: string, refreshToken?: string) => Promise<void>;
  readonly completeOAuthHandoff: (handoffToken: string) => Promise<void>;
  readonly login: (input: { email: string; password: string }) => Promise<void>;
  readonly logout: () => Promise<void>;
  readonly requestPasswordReset: (
    email: string,
  ) => Promise<{ message: string; demoResetToken?: string }>;
  readonly confirmPasswordReset: (
    token: string,
    newPassword: string,
    accessToken?: string,
  ) => Promise<void>;
  readonly getPublicProfile: (username: string) => Promise<UserProfile | null>;
  readonly updateMyProfile: (payload: ProfileUpdatePayload) => Promise<UserProfile>;
  readonly uploadMyAvatar: (file: File) => Promise<{ avatarUrl: string; signedUrl: string }>;
  readonly changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  readonly changeEmail: (newEmail: string) => Promise<{ pendingConfirmation: boolean }>;
  readonly listSessions: () => Promise<readonly ActiveSessionItem[]>;
  readonly revokeSession: (sessionId: string) => Promise<void>;
  readonly deleteMyAccount: () => Promise<void>;
  readonly loadOfflineBioDraft: () => BioDraft | null;
  readonly saveOfflineBioDraft: (bio: string) => void;
  readonly clearOfflineBioDraft: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUserFacingError(err: unknown): string {
  if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
    return 'تعذر الاتصال. تحقق من الإنترنت';
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'حدث خطأ غير متوقع';
}

export const AuthProvider: React.FC<{
  readonly authUseCases: AuthUseCases;
  readonly profileUseCases: ProfileUseCases;
  readonly children: React.ReactNode;
}> = ({ authUseCases, profileUseCases, children }) => {
  const [session, setSession] = useState<SessionState>({
    isAuthenticated: false,
    user: null,
    loading: true,
  });
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const handledHandoffsRef = useRef<Set<string>>(new Set());

  const loadSessionAndProfile = useCallback(async () => {
    try {
      let user = await authUseCases.getCurrentUser();
      if (!user) {
        const refreshed = await authUseCases.refreshSession().catch(() => ({ refreshed: false }));
        if (refreshed.refreshed) {
          user = await authUseCases.getCurrentUser();
        }
      }
      if (user) {
        setSession({ isAuthenticated: true, user, loading: false });
        const profile = await profileUseCases.getProfileById(user.id).catch(() => null);
        setMyProfile(profile);
      } else {
        setSession({ isAuthenticated: false, user: null, loading: false });
        setMyProfile(null);
      }
    } catch {
      setSession({ isAuthenticated: false, user: null, loading: false });
      setMyProfile(null);
    }
  }, [authUseCases, profileUseCases]);

  useEffect(() => {
    void loadSessionAndProfile();
  }, [loadSessionAndProfile]);

  useEffect(() => {
    if (session.loading || session.isAuthenticated) {
      return;
    }

    let lastSyncAt = 0;
    const handleFocusSync = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncAt < 2000) return;
      lastSyncAt = now;
      void loadSessionAndProfile();
    };

    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, [loadSessionAndProfile, session.isAuthenticated, session.loading]);

  const runWithSessionRetry = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      try {
        return await action();
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status === 401) {
          const refreshed = await authUseCases
            .refreshSession()
            .catch(() => ({ refreshed: false }));
          if (refreshed.refreshed) {
            return await action();
          }
          setSession({ isAuthenticated: false, user: null, loading: false });
          setMyProfile(null);
        }
        throw err;
      }
    },
    [authUseCases],
  );

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      username: string;
      displayName: string;
    }) => {
      setAuthError(null);
      try {
        const result = await authUseCases.register(input);
        if (!result.requiresEmailVerification) {
          await loadSessionAndProfile();
        }
        return {
          requiresEmailVerification: result.requiresEmailVerification,
          demoVerificationToken: result.demoVerificationToken,
        };
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases, loadSessionAndProfile],
  );

  const verifyEmail = useCallback(
    async (token: string, type?: 'signup' | 'email') => {
      setAuthError(null);
      try {
        const res = await authUseCases.verifyEmail(token, type);
        if (res.verified && res.user) {
          await loadSessionAndProfile();
        }
        return res.verified;
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases, loadSessionAndProfile],
  );

  const resendVerification = useCallback(
    async (email: string) => {
      setAuthError(null);
      try {
        return await authUseCases.resendVerification(email);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases],
  );

  const establishSessionFromTokens = useCallback(
    async (accessToken: string, refreshToken?: string) => {
      setAuthError(null);
      try {
        const result = await authUseCases.establishSessionFromTokens(accessToken, refreshToken);
        setSession({ isAuthenticated: true, user: result.user, loading: false });
        const profile = await profileUseCases
          .getProfileById(result.user.id)
          .catch(() => null);
        setMyProfile(profile);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases, profileUseCases],
  );

  const completeOAuthHandoff = useCallback(
    async (handoffToken: string) => {
      if (!handoffToken || handledHandoffsRef.current.has(handoffToken)) {
        return;
      }
      handledHandoffsRef.current.add(handoffToken);
      setAuthError(null);
      try {
        const result = await authUseCases.completeOAuthHandoff(handoffToken);
        setSession({ isAuthenticated: true, user: result.user, loading: false });
        const profile = await profileUseCases
          .getProfileById(result.user.id)
          .catch(() => null);
        setMyProfile(profile);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases, profileUseCases],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBridgePayload = (raw: unknown) => {
      if (!raw || typeof raw !== 'object') return;
      const msg = raw as { type?: unknown; handoffToken?: unknown; reason?: unknown };
      if (msg.type === 'ydc-oauth-handoff' && typeof msg.handoffToken === 'string') {
        void completeOAuthHandoff(msg.handoffToken).catch(() => undefined);
      } else if (msg.type === 'ydc-oauth-error') {
        const reason = typeof msg.reason === 'string' && msg.reason.trim()
          ? msg.reason.trim()
          : 'تعذر إكمال المصادقة عبر المزود الخارجي.';
        setAuthError(reason);
      }
    };

    const onWindowMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      handleBridgePayload(event.data);
    };

    window.addEventListener('message', onWindowMessage);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('ydc_auth_channel');
        channel.onmessage = (event) => handleBridgePayload(event.data);
      }
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener('message', onWindowMessage);
      try {
        channel?.close();
      } catch {
        // ignore close errors
      }
    };
  }, [completeOAuthHandoff]);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      setAuthError(null);
      try {
        const result = await authUseCases.login(input);
        setSession({ isAuthenticated: true, user: result.user, loading: false });
        const profile = await profileUseCases
          .getProfileById(result.user.id)
          .catch(() => null);
        setMyProfile(profile);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases, profileUseCases],
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    await authUseCases.logout().catch(() => undefined);
    setSession({ isAuthenticated: false, user: null, loading: false });
    setMyProfile(null);
  }, [authUseCases]);

  const requestPasswordReset = useCallback(
    async (email: string) => {
      setAuthError(null);
      try {
        return await authUseCases.requestPasswordReset(email);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases],
  );

  const confirmPasswordReset = useCallback(
    async (token: string, newPassword: string, accessToken?: string) => {
      setAuthError(null);
      try {
        await authUseCases.confirmPasswordReset(token, newPassword, accessToken);
      } catch (err) {
        const msg = normalizeUserFacingError(err);
        setAuthError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [authUseCases],
  );

  const getPublicProfile = useCallback(
    async (username: string) => {
      return profileUseCases.getPublicProfile(username);
    },
    [profileUseCases],
  );

  const updateMyProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<UserProfile> => {
      if (!session.user) {
        throw new Error('يجب تسجيل الدخول أولاً');
      }
      const updated = await runWithSessionRetry(() =>
        profileUseCases.updateProfile(session.user!.id, payload),
      );
      setMyProfile(updated);
      setSession((prev) =>
        prev.user
          ? {
              ...prev,
              user: { ...prev.user, displayName: updated.displayName },
            }
          : prev,
      );
      return updated;
    },
    [profileUseCases, runWithSessionRetry, session.user],
  );

  const uploadMyAvatar = useCallback(
    async (file: File) => {
      if (!session.user) {
        throw new Error('يجب تسجيل الدخول أولاً');
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const uploaded = await runWithSessionRetry(() =>
        profileUseCases.uploadAvatar(session.user!.id, {
          bytes,
          fileName: file.name,
          mimeType: file.type,
        }),
      );
      setMyProfile((prev) => (prev ? { ...prev, avatarUrl: uploaded.signedUrl } : prev));
      setSession((prev) =>
        prev.user
          ? { ...prev, user: { ...prev.user, avatarUrl: uploaded.signedUrl } }
          : prev,
      );
      return uploaded;
    },
    [profileUseCases, runWithSessionRetry, session.user],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await runWithSessionRetry(() =>
        authUseCases.changePassword(currentPassword, newPassword),
      );
    },
    [authUseCases, runWithSessionRetry],
  );

  const changeEmail = useCallback(
    async (newEmail: string) => {
      return runWithSessionRetry(() => authUseCases.changeEmail(newEmail));
    },
    [authUseCases, runWithSessionRetry],
  );

  const listSessions = useCallback(async () => {
    return runWithSessionRetry(() => authUseCases.listActiveSessions());
  }, [authUseCases, runWithSessionRetry]);

  const revokeSession = useCallback(
    async (sessionId: string) => {
      await runWithSessionRetry(() => authUseCases.revokeSession(sessionId));
    },
    [authUseCases, runWithSessionRetry],
  );

  const deleteMyAccount = useCallback(async () => {
    await runWithSessionRetry(() => authUseCases.softDeleteAccount());
    setSession({ isAuthenticated: false, user: null, loading: false });
    setMyProfile(null);
  }, [authUseCases, runWithSessionRetry]);

  const value: AuthContextValue = {
    session,
    myProfile,
    authError,
    clearAuthError: () => setAuthError(null),
    refreshUser: loadSessionAndProfile,
    register,
    verifyEmail,
    resendVerification,
    establishSessionFromTokens,
    completeOAuthHandoff,
    login,
    logout,
    requestPasswordReset,
    confirmPasswordReset,
    getPublicProfile,
    updateMyProfile,
    uploadMyAvatar,
    changePassword,
    changeEmail,
    listSessions,
    revokeSession,
    deleteMyAccount,
    loadOfflineBioDraft: () => profileUseCases.loadOfflineBioDraft(),
    saveOfflineBioDraft: (bio: string) => profileUseCases.saveOfflineBioDraft(bio),
    clearOfflineBioDraft: () => profileUseCases.clearOfflineBioDraft(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
