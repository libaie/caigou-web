import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiGetProfile } from '../api';
import type { UserProfileRes } from '../api/types';
import { useAuth } from '../hooks/useAuth';

interface UserContextType {
  profile: UserProfileRes | null;
  loading: boolean;
  refreshProfile: () => void;
  updateProfile: (newProfile: UserProfileRes) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfileRes | null>(null);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();
  const hasFetchedRef = useRef(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await apiGetProfile();
      if (res.code === 200 && res.user) {
        setProfile(res);
      } else {
        setProfile(null);
      }
    } catch (e: any) {
      console.error('Failed to fetch profile', e);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback((newProfile: UserProfileRes) => {
    setProfile(newProfile);
  }, []);

  const refreshProfile = useCallback(async () => {
    hasFetchedRef.current = false; // 重置标记后重新请求
    await fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (isAuthenticated) {
      if (hasFetchedRef.current) return; // 防止 StrictMode 双重挂载
      hasFetchedRef.current = true;
      fetchProfile();
    } else {
      hasFetchedRef.current = false;
      setLoading(false);
      setProfile(null);
    }
  }, [isAuthenticated, fetchProfile]);

  return (
    <UserContext.Provider value={{ profile, loading, refreshProfile, updateProfile }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
