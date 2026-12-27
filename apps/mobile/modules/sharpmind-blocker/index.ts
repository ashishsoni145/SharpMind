import { requireOptionalNativeModule } from 'expo-modules-core';

export interface BlockerPermissionStatus {
  accessibilityEnabled: boolean;
  usageStatsEnabled: boolean;
  overlayEnabled: boolean;
  notificationsEnabled: boolean;
}

export interface AppUsageEntry {
  packageName: string;
  label: string;
  ruleId: string;
  usedMinutesToday: number;
}

export interface BlockedEventEntry {
  ruleId: string;
  label: string;
  packageName: string;
  reason: string;
  at: string;
}

export interface NativeBlockerRulePayload {
  id: string;
  label: string;
  enabled: boolean;
  dailyLimitMin: number;
}

export interface NativeBlockerSchedulePayload {
  id: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  enabled: boolean;
}

export interface NativeBlockerConfigPayload {
  rules: NativeBlockerRulePayload[];
  youtubeStudyMode: boolean;
  allowedYtChannels: string[];
  schedules: NativeBlockerSchedulePayload[];
  strictMode: boolean;
  sessionActiveUntilMs: number;
}

interface SharpMindBlockerNative {
  isSupported(): boolean;
  getPermissionStatus(): Promise<BlockerPermissionStatus>;
  openAccessibilitySettings(): Promise<boolean>;
  openUsageStatsSettings(): Promise<boolean>;
  openOverlaySettings(): Promise<boolean>;
  openNotificationSettings(): Promise<boolean>;
  syncRules(configJson: string): Promise<boolean>;
  getTodayUsageStats(): Promise<AppUsageEntry[]>;
  getBlockedEventsToday(): Promise<{ count: number; events: BlockedEventEntry[] }>;
  resetBlockedEventsToday(): Promise<boolean>;
}

const nativeModule = requireOptionalNativeModule<SharpMindBlockerNative>('SharpMindBlocker');

export default nativeModule;
