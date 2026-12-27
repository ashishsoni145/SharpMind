'use strict';

const { spawn } = require('node:child_process');

/**
 * Pure matching logic for Windows distraction detection (fully unit-testable).
 * Checks foreground process name and window title against the student's enabled
 * Focus Blocker rules and YouTube Study Mode allowlist.
 */
const RULE_PATTERNS = {
  'ig-reels': {
    label: 'Instagram Reels',
    processes: ['instagram'],
    titles: [/\binstagram\b/i, /\breels\b/i],
  },
  'yt-shorts': {
    label: 'YouTube Shorts',
    processes: [],
    titles: [/\byoutube\s+shorts\b/i, /\bshorts\s*[-|–]\s*youtube\b/i, /#shorts\b/i],
  },
  'snap-spot': {
    label: 'Snapchat Spotlight',
    processes: ['snapchat'],
    titles: [/\bsnapchat\b/i, /\bspotlight\b/i],
  },
  'fb-reels': {
    label: 'Facebook Reels',
    processes: ['facebook'],
    titles: [/\bfacebook\b/i],
  },
  'x-feed': {
    label: 'X / Twitter',
    processes: [],
    titles: [/\(\d+\)\s*home\s*\/\s*x\b/i, /\bhome\s*\/\s*x\b/i, /\btwitter\b/i, /\s\/\s*x\s*[-–|]/i],
  },
  reddit: {
    label: 'Reddit',
    processes: [],
    titles: [/\breddit\b/i],
  },
  discord: {
    label: 'Discord',
    processes: ['discord'],
    titles: [/\bdiscord\b/i],
  },
  games: {
    label: 'Games & Steam',
    processes: ['steam', 'steamwebhelper', 'epicgameslauncher', 'valorant', 'valorant-win64-shipping', 'cs2', 'minecraft', 'javaw', 'robloxplayerbeta', 'leagueclient'],
    titles: [/\bsteam\b/i, /\bvalorant\b/i, /\broblox\b/i, /\bepic games\b/i],
  },
};

const SELF_PROCESSES = new Set(['electron', 'sharpmind', 'sharpmind-desktop', 'code', 'explorer']);

function sanitizeShieldConfig(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const rules = Array.isArray(input.rules)
    ? input.rules
        .filter((r) => r && typeof r.id === 'string' && r.id.length <= 40)
        .slice(0, 30)
        .map((r) => ({
          id: r.id,
          label: typeof r.label === 'string' ? r.label.slice(0, 60) : r.id,
          enabled: Boolean(r.enabled),
        }))
    : [];
  const allowedYtChannels = Array.isArray(input.allowedYtChannels)
    ? input.allowedYtChannels
        .filter((c) => typeof c === 'string' && c.trim().length > 0)
        .map((c) => c.trim().toLowerCase().slice(0, 80))
        .slice(0, 60)
    : [];
  return {
    rules,
    youtubeStudyMode: Boolean(input.youtubeStudyMode),
    allowedYtChannels,
    strictMode: Boolean(input.strictMode),
  };
}

function detectDistraction(sample, rawConfig) {
  if (!sample || typeof sample !== 'object') return null;
  const proc = String(sample.processName || '').trim().toLowerCase();
  const title = String(sample.windowTitle || '').trim();
  if (!proc && !title) return null;
  if (SELF_PROCESSES.has(proc) || /\bsharpmind\b/i.test(title)) return null;

  const config = sanitizeShieldConfig(rawConfig);
  const enabledIds = new Set(config.rules.filter((r) => r.enabled).map((r) => r.id));

  // YouTube Study Mode: allow only allowlisted study channels; always catch Shorts
  if (/\byoutube\b/i.test(title)) {
    if (enabledIds.has('yt-shorts') && /\bshorts\b/i.test(title)) {
      return { ruleId: 'yt-shorts', label: 'YouTube Shorts', processName: proc, windowTitle: title.slice(0, 140) };
    }
    if (config.youtubeStudyMode && config.allowedYtChannels.length > 0) {
      const lowerTitle = title.toLowerCase();
      const isAllowed =
        config.allowedYtChannels.some((ch) => lowerTitle.includes(ch)) ||
        /\b(lecture|physics|chemistry|math|calculus|biology|ncert|jee|neet|organic|thermodynamics|electrostatics|tutorial|course)\b/i.test(title);
      if (!isAllowed) {
        return { ruleId: 'yt-study-mode', label: 'YouTube (Study Mode)', processName: proc, windowTitle: title.slice(0, 140) };
      }
    }
  }

  for (const [id, pattern] of Object.entries(RULE_PATTERNS)) {
    if (!enabledIds.has(id)) continue;
    if (pattern.processes.includes(proc)) {
      return { ruleId: id, label: pattern.label, processName: proc, windowTitle: title.slice(0, 140) };
    }
    if (pattern.titles.some((re) => re.test(title))) {
      return { ruleId: id, label: pattern.label, processName: proc, windowTitle: title.slice(0, 140) };
    }
  }

  return null;
}

const WIN32_PROBE_SCRIPT = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class SmWinProbe {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@
while ($true) {
  try {
    $hwnd = [SmWinProbe]::GetForegroundWindow()
    $sb = New-Object System.Text.StringBuilder 512
    [void][SmWinProbe]::GetWindowText($hwnd, $sb, $sb.Capacity)
    $pidOut = 0
    [void][SmWinProbe]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
    $procName = ""
    if ($pidOut -gt 0) {
      $p = Get-Process -Id $pidOut -ErrorAction SilentlyContinue
      if ($p) { $procName = $p.ProcessName }
    }
    $obj = @{ processName = $procName; windowTitle = $sb.ToString() }
    Write-Output ($obj | ConvertTo-Json -Compress)
  } catch {
    Write-Output '{"processName":"","windowTitle":""}'
  }
  Start-Sleep -Milliseconds 2000
}
`;

class FocusMonitor {
  constructor({ onDistraction }) {
    this.onDistraction = onDistraction;
    this.child = null;
    this.active = false;
    this.config = sanitizeShieldConfig({});
    this.lastAlertAt = 0;
    this.blockedCount = 0;
    this.buffer = '';
  }

  start(rawConfig) {
    this.config = sanitizeShieldConfig(rawConfig);
    if (this.active) return this.getStatus();
    this.active = true;
    this.blockedCount = 0;

    if (process.platform === 'win32') {
      try {
        this.child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WIN32_PROBE_SCRIPT], {
          windowsHide: true,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        this.child.stdout.setEncoding('utf8');
        this.child.stdout.on('data', (chunk) => {
          this.buffer += chunk;
          const lines = this.buffer.split(/\r?\n/);
          this.buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('{')) continue;
            try {
              const sample = JSON.parse(trimmed);
              const hit = detectDistraction(sample, this.config);
              if (hit && Date.now() - this.lastAlertAt > 4000) {
                this.lastAlertAt = Date.now();
                this.blockedCount += 1;
                this.onDistraction({ ...hit, at: new Date().toISOString(), blockedCount: this.blockedCount });
              }
            } catch {
              // Ignore malformed probe line
            }
          }
        });
        this.child.on('exit', () => {
          this.child = null;
          this.active = false;
        });
      } catch {
        this.active = false;
      }
    }

    return this.getStatus();
  }

  updateConfig(rawConfig) {
    this.config = sanitizeShieldConfig(rawConfig);
    return this.getStatus();
  }

  stop() {
    this.active = false;
    this.buffer = '';
    if (this.child && !this.child.killed) {
      try { this.child.kill(); } catch { /* ignore */ }
    }
    this.child = null;
    return this.getStatus();
  }

  getStatus() {
    return {
      active: this.active,
      supported: process.platform === 'win32',
      platform: process.platform,
      blockedCount: this.blockedCount,
    };
  }
}

module.exports = { FocusMonitor, detectDistraction, sanitizeShieldConfig };
