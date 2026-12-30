import React, { createContext, useState, useEffect, useCallback } from "react";
import {
  login as apiLogin,
  logout as apiLogout,
  refreshSession,
  getMe,
} from "../api/auth";
import { setOnAuthFailure, setAccessToken } from "../api/client";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Clear user state if refresh fails during API calls
  useEffect(() => {
    setOnAuthFailure(() => {
      setUser(null);
    });
  }, []);

  // Initial silent session check on application boot
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        // Attempt to exchange existing httpOnly refresh cookie for a fresh access token
        await refreshSession();
        const profile = await getMe();
        if (isMounted) {
          setUser(profile);
        }
      } catch {
        // No active session or cookie expired: clean state without throwing
        if (isMounted) {
          setUser(null);
          setAccessToken(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const loginUser = useCallback(async ({ email, password, role, captcha_token }) => {
    await apiLogin({ email, password, role, captcha_token });
    const profile = await getMe();
    setUser(profile);
    return profile;
  }, []);

  const handleLogout = useCallback(() => {
    // Clear UI auth state immediately (0ms perceived logout) while revoking server session in background.
    setUser(null);
    void apiLogout();
  }, []);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoading,
    loginUser,
    logout: handleLogout,
    setUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

