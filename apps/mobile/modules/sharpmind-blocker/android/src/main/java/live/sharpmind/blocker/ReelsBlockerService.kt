package live.sharpmind.blocker

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/**
 * On-device AccessibilityService that detects Instagram Reels, YouTube Shorts,
 * Snapchat Spotlight, Facebook Reels, and user-limited distracting apps/games.
 *
 * Privacy guarantee: Everything is evaluated 100% locally on-device.
 * No screen text, keystrokes, passwords, or messages are stored or transmitted.
 */
class ReelsBlockerService : AccessibilityService() {
  private var lastBlockMs = 0L
  private var lastCheckMs = 0L

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    if (pkg == applicationContext.packageName) return

    val nowMono = SystemClock.elapsedRealtime()
    if (nowMono - lastCheckMs < CHECK_THROTTLE_MS) return
    lastCheckMs = nowMono

    val mapping = BlockerPackages.PACKAGE_TO_RULE[pkg] ?: return
    val (ruleId, defaultLabel) = mapping
    val config = BlockerConfigStore.loadConfig(this)
    val rule = config.findRule(ruleId) ?: return
    if (!rule.enabled) return

    val root = rootInActiveWindow ?: return
    val sessionOrScheduleActive = config.isSessionActive() || config.isInsideSchedule()

    val blockReason: String? = when (pkg) {
      "com.instagram.android" -> {
        if (detectInstagramReels(root)) {
          "Instagram Reels is blocked by SharpMind Focus Shield."
        } else if (shouldBlockWholeApp(pkg, rule, sessionOrScheduleActive, config.strictMode)) {
          wholeAppReason(rule.label, rule.dailyLimitMin, sessionOrScheduleActive)
        } else null
      }

      "com.google.android.youtube" -> {
        if (detectYouTubeShorts(root)) {
          "YouTube Shorts is blocked — long-form study videos remain allowed."
        } else if (config.youtubeStudyMode && sessionOrScheduleActive && isDisallowedYouTubeChannel(root, config.allowedYtChannels)) {
          "YouTube Study Mode only allows your approved educational channels during focus sessions."
        } else null
      }

      "com.snapchat.android" -> {
        if (detectSpotlight(root)) {
          "Snapchat Spotlight is blocked by SharpMind Focus Shield."
        } else if (shouldBlockWholeApp(pkg, rule, sessionOrScheduleActive, config.strictMode)) {
          wholeAppReason(rule.label, rule.dailyLimitMin, sessionOrScheduleActive)
        } else null
      }

      "com.facebook.katana" -> {
        if (detectFacebookReels(root)) {
          "Facebook Reels is blocked by SharpMind Focus Shield."
        } else if (shouldBlockWholeApp(pkg, rule, sessionOrScheduleActive, config.strictMode)) {
          wholeAppReason(rule.label, rule.dailyLimitMin, sessionOrScheduleActive)
        } else null
      }

      else -> {
        if (shouldBlockWholeApp(pkg, rule, sessionOrScheduleActive, config.strictMode)) {
          wholeAppReason(defaultLabel, rule.dailyLimitMin, sessionOrScheduleActive)
        } else null
      }
    }

    if (blockReason != null && nowMono - lastBlockMs > BLOCK_COOLDOWN_MS) {
      lastBlockMs = nowMono
      val isShortForm = pkg == "com.instagram.android" && blockReason.contains("Reels") ||
        pkg == "com.google.android.youtube" && blockReason.contains("Shorts") ||
        pkg == "com.snapchat.android" && blockReason.contains("Spotlight") ||
        pkg == "com.facebook.katana" && blockReason.contains("Reels")

      performGlobalAction(if (isShortForm) GLOBAL_ACTION_BACK else GLOBAL_ACTION_HOME)
      BlockerConfigStore.recordBlockedEvent(this, ruleId, rule.label, pkg, blockReason)
      val (todayCount, _) = BlockerConfigStore.getBlockedEventsToday(this)

      val overlay = Intent(this, BlockerOverlayActivity::class.java).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        putExtra(BlockerOverlayActivity.EXTRA_LABEL, rule.label)
        putExtra(BlockerOverlayActivity.EXTRA_REASON, blockReason)
        putExtra(BlockerOverlayActivity.EXTRA_COUNT, todayCount)
      }
      startActivity(overlay)
    }
  }

  private fun shouldBlockWholeApp(pkg: String, rule: BlockerRule, sessionOrScheduleActive: Boolean, strictMode: Boolean): Boolean {
    if (strictMode && sessionOrScheduleActive) return true
    if (rule.dailyLimitMin == 0) return true
    val usedToday = BlockerPackages.getTodayUsageMinutes(this, pkg)
    return usedToday >= rule.dailyLimitMin
  }

  private fun wholeAppReason(label: String, limitMin: Int, sessionActive: Boolean): String {
    return if (sessionActive) {
      "$label is blocked during your active Focus session or Smart Schedule."
    } else {
      "Daily limit reached (${limitMin}m/day) for $label."
    }
  }

  private fun hasAnyViewId(root: AccessibilityNodeInfo, ids: List<String>): Boolean {
    for (id in ids) {
      val nodes = try { root.findAccessibilityNodeInfosByViewId(id) } catch (_: Throwable) { null }
      if (!nodes.isNullOrEmpty()) return true
    }
    return false
  }

  private fun hasSelectedTab(root: AccessibilityNodeInfo, targetText: String, depth: Int = 0): Boolean {
    if (depth > 8) return false
    val desc = root.contentDescription?.toString()
    val text = root.text?.toString()
    if (root.isSelected && (
        desc.equals(targetText, ignoreCase = true) ||
          text.equals(targetText, ignoreCase = true)
        )) {
      return true
    }
    for (i in 0 until root.childCount) {
      val child = root.getChild(i) ?: continue
      if (hasSelectedTab(child, targetText, depth + 1)) return true
    }
    return false
  }

  private fun detectInstagramReels(root: AccessibilityNodeInfo): Boolean {
    val ids = listOf(
      "com.instagram.android:id/clips_viewer_view_pager",
      "com.instagram.android:id/clips_video_container",
      "com.instagram.android:id/reel_viewer_root",
      "com.instagram.android:id/clips_viewer_root"
    )
    return hasAnyViewId(root, ids) || hasSelectedTab(root, "Reels")
  }

  private fun detectYouTubeShorts(root: AccessibilityNodeInfo): Boolean {
    val ids = listOf(
      "com.google.android.youtube:id/reel_recycler",
      "com.google.android.youtube:id/reel_watch_fragment_root",
      "com.google.android.youtube:id/reel_player_page_container",
      "com.google.android.youtube:id/shorts_container"
    )
    return hasAnyViewId(root, ids) || hasSelectedTab(root, "Shorts")
  }

  private fun isDisallowedYouTubeChannel(root: AccessibilityNodeInfo, allowed: List<String>): Boolean {
    if (allowed.isEmpty()) return false
    val channelIds = listOf(
      "com.google.android.youtube:id/channel_name",
      "com.google.android.youtube:id/owner_name"
    )
    for (id in channelIds) {
      val nodes = try { root.findAccessibilityNodeInfosByViewId(id) } catch (_: Throwable) { null }
      val name = nodes?.firstOrNull()?.text?.toString()?.trim()?.lowercase()
      if (!name.isNullOrEmpty()) {
        return allowed.none { name.contains(it) }
      }
    }
    return false
  }

  private fun detectSpotlight(root: AccessibilityNodeInfo): Boolean {
    val ids = listOf(
      "com.snapchat.android:id/spotlight_feed_container",
      "com.snapchat.android:id/spotlight_container"
    )
    return hasAnyViewId(root, ids) || hasSelectedTab(root, "Spotlight")
  }

  private fun detectFacebookReels(root: AccessibilityNodeInfo): Boolean {
    val ids = listOf(
      "com.facebook.katana:id/reels_viewer_root",
      "com.facebook.katana:id/video_reels_container"
    )
    return hasAnyViewId(root, ids) || hasSelectedTab(root, "Reels")
  }

  override fun onInterrupt() {
    // Nothing persistent to tear down
  }

  companion object {
    private const val CHECK_THROTTLE_MS = 250L
    private const val BLOCK_COOLDOWN_MS = 1600L
  }
}
