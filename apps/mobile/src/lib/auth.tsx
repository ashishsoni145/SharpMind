import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export interface MobileProfile {
  fullName: string;
  username: string;
  grade: 'class_11' | 'class_12' | 'dropper';
  board: string;
  profileSetupCompleted: boolean;
}

interface AuthCtx {
  session: Session | null;
  user: User | null;
  profile: MobileProfile;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  verifySignupOtp: (email: string, token: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateProfile: (patch: { fullName?: string; username?: string; grade?: 'class_11' | 'class_12' | 'dropper'; board?: string }) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const DEFAULT_PROFILE: MobileProfile = {
  fullName: 'Student',
  username: '',
  grade: 'class_12',
  board: 'cbse',
  profileSetupCompleted: false,
};

const AuthContext = createContext<AuthCtx>({
  session: null,
  user: null,
  profile: DEFAULT_PROFILE,
  loading: true,
  signIn: async () => {},
  signUp: async () => {},
  verifySignupOtp: async () => {},
  sendPasswordReset: async () => {},
  updateProfile: async () => {},
  updatePassword: async () => {},
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<MobileProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId: string, fallbackName: string) => {
    if (!supabase) return;
    try {
      const [{ data: p }, { data: sp }] = await Promise.all([
        supabase.from('profiles').select('full_name, username').eq('id', userId).maybeSingle(),
        supabase.from('student_profiles').select('grade_id, board_id, profile_setup_completed').eq('user_id', userId).maybeSingle(),
      ]);
      const g = sp?.grade_id;
      setProfile({
        fullName: p?.full_name || fallbackName || 'Student',
        username: p?.username || '',
        grade: g === 'class_11' || g === 'class_12' || g === 'dropper' ? g : 'class_12',
        board: sp?.board_id || 'cbse',
        profileSetupCompleted: Boolean(sp?.profile_setup_completed),
      });
    } catch {
      setProfile((prev) => ({ ...prev, fullName: fallbackName || prev.fullName }));
    }
  };

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session?.user) {
        loadProfile(data.session.user.id, String(data.session.user.user_metadata?.full_name || '')).finally(() =>
          setLoading(false)
        );
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, next) => {
      setSession(next);
      if (next?.user) {
        loadProfile(next.user.id, String(next.user.user_metadata?.full_name || ''));
      } else {
        setProfile(DEFAULT_PROFILE);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim(), role: 'student' } },
    });
    if (error) throw error;
  };

  const verifySignupOtp = async (email: string, token: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'signup',
    });
    if (error) throw error;
  };

  const sendPasswordReset = async (email: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
    if (error) throw error;
  };

  const updateProfile = async (patch: {
    fullName?: string;
    username?: string;
    grade?: 'class_11' | 'class_12' | 'dropper';
    board?: string;
  }) => {
    if (!supabase || !session?.user) throw new Error('Sign in required to update your profile.');
    const uid = session.user.id;
    if (patch.fullName !== undefined || patch.username !== undefined) {
      const profileUpdate: Record<string, string> = {};
      if (patch.fullName !== undefined) profileUpdate.full_name = patch.fullName.trim();
      if (patch.username !== undefined) profileUpdate.username = patch.username.trim().toLowerCase();
      const { error } = await supabase.from('profiles').update(profileUpdate).eq('id', uid);
      if (error) throw error;
    }
    if (patch.grade !== undefined || patch.board !== undefined) {
      const spUpdate: Record<string, unknown> = { profile_setup_completed: true };
      if (patch.grade !== undefined) spUpdate.grade_id = patch.grade;
      if (patch.board !== undefined && patch.grade !== 'dropper') spUpdate.board_id = patch.board;
      const { error } = await supabase.from('student_profiles').update(spUpdate).eq('user_id', uid);
      if (error) throw error;
    }
    await loadProfile(uid, patch.fullName || profile.fullName);
  };

  const updatePassword = async (newPassword: string) => {
    if (!supabase || !session?.user) throw new Error('Sign in required to change password.');
    if (newPassword.length < 8) throw new Error('Password must be at least 8 characters.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (session?.user) {
      await loadProfile(session.user.id, String(session.user.user_metadata?.full_name || ''));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        signIn,
        signUp,
        verifySignupOtp,
        sendPasswordReset,
        updateProfile,
        updatePassword,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
