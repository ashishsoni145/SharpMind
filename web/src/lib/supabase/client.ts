import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabaseInstance: SupabaseClient | null = null;

declare global {
  interface Window {
    sharpMindDesktop?: {
      authStorage?: {
        getItem(key: string): Promise<string | null>;
        setItem(key: string, value: string): Promise<void>;
        removeItem(key: string): Promise<void>;
      };
      focus?: {
        setStrictMode(enabled: boolean): Promise<{ strictMode: boolean }>;
        setFullscreenFocus(enabled: boolean): Promise<{ fullscreen: boolean }>;
        notify(title: string, body: string): Promise<boolean>;
        getStatus(): Promise<{
          strictMode: boolean;
          fullscreen: boolean;
          platform: string;
          shield?: { active: boolean; supported: boolean; platform: string; blockedCount: number };
        }>;
        startShield?(config: {
          rules: Array<{ id: string; label: string; enabled: boolean }>;
          youtubeStudyMode: boolean;
          allowedYtChannels: string[];
          strictMode: boolean;
        }): Promise<{ active: boolean; supported: boolean; platform: string; blockedCount: number }>;
        updateShield?(config: {
          rules: Array<{ id: string; label: string; enabled: boolean }>;
          youtubeStudyMode: boolean;
          allowedYtChannels: string[];
          strictMode: boolean;
        }): Promise<{ active: boolean; supported: boolean; platform: string; blockedCount: number }>;
        stopShield?(): Promise<{ active: boolean; supported: boolean; platform: string; blockedCount: number }>;
        onDistraction?(
          listener: (event: { ruleId: string; label: string; processName: string; windowTitle: string; at: string; blockedCount: number }) => void
        ): () => void;
      };
      authRedirectUrl(kind: 'signup' | 'password-reset'): string;
    };
  }
}

export function getSupabaseClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        ...(typeof window !== 'undefined' && window.sharpMindDesktop?.authStorage
          ? { storage: window.sharpMindDesktop.authStorage }
          : {}),
      },
    });
  }

  return supabaseInstance;
}
