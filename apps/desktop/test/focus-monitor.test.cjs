'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { detectDistraction, sanitizeShieldConfig } = require('../focus-monitor.cjs');

const baseConfig = sanitizeShieldConfig({
  rules: [
    { id: 'ig-reels', label: 'Instagram Reels', enabled: true },
    { id: 'yt-shorts', label: 'YouTube Shorts', enabled: true },
    { id: 'reddit', label: 'Reddit', enabled: true },
    { id: 'games', label: 'Games & Steam', enabled: true },
    { id: 'discord', label: 'Discord', enabled: false },
  ],
  youtubeStudyMode: true,
  allowedYtChannels: ['3Blue1Brown', 'Physics Wallah'],
  strictMode: true,
});

test('detects Instagram Reels, YouTube Shorts, Reddit, and Steam', () => {
  assert.equal(detectDistraction({ processName: 'chrome', windowTitle: 'Instagram • Reels - Google Chrome' }, baseConfig)?.ruleId, 'ig-reels');
  assert.equal(detectDistraction({ processName: 'msedge', windowTitle: 'Funny Cat #shorts - YouTube - Microsoft Edge' }, baseConfig)?.ruleId, 'yt-shorts');
  assert.equal(detectDistraction({ processName: 'chrome', windowTitle: 'r/memes - Reddit - Google Chrome' }, baseConfig)?.ruleId, 'reddit');
  assert.equal(detectDistraction({ processName: 'steam', windowTitle: 'Steam' }, baseConfig)?.ruleId, 'games');
});

test('allows educational YouTube channels and SharpMind itself', () => {
  assert.equal(detectDistraction({ processName: 'chrome', windowTitle: 'Essence of Calculus - 3Blue1Brown - YouTube' }, baseConfig), null);
  assert.equal(detectDistraction({ processName: 'chrome', windowTitle: 'Electrostatics Lecture 1 - YouTube' }, baseConfig), null);
  assert.equal(detectDistraction({ processName: 'electron', windowTitle: 'SharpMind' }, baseConfig), null);
  assert.equal(detectDistraction({ processName: 'Code', windowTitle: 'focus-monitor.cjs - Visual Studio Code' }, baseConfig), null);
});

test('blocks unrelated entertainment YouTube in Study Mode and ignores disabled rules', () => {
  assert.equal(detectDistraction({ processName: 'chrome', windowTitle: 'Top 10 Pranks Gone Wrong - YouTube' }, baseConfig)?.ruleId, 'yt-study-mode');
  assert.equal(detectDistraction({ processName: 'discord', windowTitle: 'Discord' }, baseConfig), null);
});
