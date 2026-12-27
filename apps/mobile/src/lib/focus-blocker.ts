import { Platform } from 'react-native';
import nativeBlocker, {
  type AppUsageEntry,
  type BlockedEventEntry,
  type BlockerPermissionStatus,
  type NativeBlockerConfigPayload,
} from '../../modules/sharpmind-blocker';

export type { AppUsageEntry, BlockedEventEntry, BlockerPermissionStatus, NativeBlockerConfigPayload };

export interface BlockerCapability {
  supportsOsBlocking: boolean;
  platformLabel: string;
  reason: string;
}

const DEFAULT_PERMS: BlockerPermissionStatus = {
  accessibilityEnabled: false,
  usageStatsEnabled: false,
  overlayEnabled: false,
  notificationsEnabled: false,
};

export function getBlockerCapability(): BlockerCapability {
  if (Platform.OS === 'android' && nativeBlocker?.isSupported?.()) {
    return {
      supportsOsBlocking: true,
      platformLabel: 'Android Native Focus Shield Active',
      reason:
        'Native Kotlin AccessibilityService + UsageStatsManager engine is installed. Grant permissions below to block Instagram Reels, YouTube Shorts, Spotlight, and daily-capped apps system-wide.',
    };
  }
  if (Platform.OS === 'ios') {
    return {
      supportsOsBlocking: false,
      platformLabel: 'iOS Preview Mode',
      reason:
        'System-wide blocking on iOS requires Apple FamilyControls / Screen Time entitlement inside a native Swift build. Focus timer, guard, rules, and live Focus Rooms work fully right now.',
    };
  }
  return {
    supportsOsBlocking: false,
    platformLabel: 'Expo Go / Web Preview',
    reason:
      'Expo Go cannot load custom native AccessibilityService modules. Install the compiled SharpMind Android APK/AAB (built via EAS or GitHub Actions) for real system-wide Reels, Shorts, and app blocking.',
  };
}

export async function getBlockerPermissions(): Promise<BlockerPermissionStatus> {
  if (!nativeBlocker?.getPermissionStatus) return DEFAULT_PERMS;
  try {
    return await nativeBlocker.getPermissionStatus();
  } catch {
    return DEFAULT_PERMS;
  }
}

export async function openBlockerPermissionScreen(
  kind: 'accessibility' | 'usage' | 'overlay' | 'notifications'
): Promise<boolean> {
  if (!nativeBlocker) return false;
  try {
    if (kind === 'accessibility') return await nativeBlocker.openAccessibilitySettings();
    if (kind === 'usage') return await nativeBlocker.openUsageStatsSettings();
    if (kind === 'overlay') return await nativeBlocker.openOverlaySettings();
    return await nativeBlocker.openNotificationSettings();
  } catch {
    return false;
  }
}

export async function syncNativeBlockerRules(payload: NativeBlockerConfigPayload): Promise<boolean> {
  if (!nativeBlocker?.syncRules) return false;
  try {
    return await nativeBlocker.syncRules(JSON.stringify(payload));
  } catch {
    return false;
  }
}

export async function fetchTodayAppUsage(): Promise<AppUsageEntry[]> {
  if (!nativeBlocker?.getTodayUsageStats) return [];
  try {
    return await nativeBlocker.getTodayUsageStats();
  } catch {
    return [];
  }
}

export async function fetchBlockedEventsToday(): Promise<{ count: number; events: BlockedEventEntry[] }> {
  if (!nativeBlocker?.getBlockedEventsToday) return { count: 0, events: [] };
  try {
    return await nativeBlocker.getBlockedEventsToday();
  } catch {
    return { count: 0, events: [] };
  }
}

export async function clearBlockedEventsToday(): Promise<void> {
  if (!nativeBlocker?.resetBlockedEventsToday) return;
  try {
    await nativeBlocker.resetBlockedEventsToday();
  } catch {
    // ignore
  }
}
