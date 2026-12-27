package live.sharpmind.blocker

import android.app.AppOpsManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.text.TextUtils
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SharpMindBlockerModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SharpMindBlocker")

    Function("isSupported") { true }

    AsyncFunction("getPermissionStatus") {
      val ctx = appContext.reactContext ?: return@AsyncFunction mapOf(
        "accessibilityEnabled" to false,
        "usageStatsEnabled" to false,
        "overlayEnabled" to false,
        "notificationsEnabled" to false
      )
      mapOf(
        "accessibilityEnabled" to isAccessibilityEnabled(ctx),
        "usageStatsEnabled" to isUsageStatsEnabled(ctx),
        "overlayEnabled" to isOverlayEnabled(ctx),
        "notificationsEnabled" to NotificationManagerCompat.from(ctx).areNotificationsEnabled()
      )
    }

    AsyncFunction("openAccessibilitySettings") {
      openSettingsIntent(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
    }

    AsyncFunction("openUsageStatsSettings") {
      openSettingsIntent(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
    }

    AsyncFunction("openOverlaySettings") {
      val ctx = appContext.reactContext ?: return@AsyncFunction false
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}"))
      } else {
        Intent(Settings.ACTION_SETTINGS)
      }
      openSettingsIntent(intent)
    }

    AsyncFunction("openNotificationSettings") {
      val ctx = appContext.reactContext ?: return@AsyncFunction false
      val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
      } else {
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${ctx.packageName}"))
      }
      openSettingsIntent(intent)
    }

    AsyncFunction("syncRules") { configJson: String ->
      val ctx = appContext.reactContext ?: return@AsyncFunction false
      BlockerConfigStore.saveConfig(ctx, configJson)
      true
    }

    AsyncFunction("getTodayUsageStats") {
      val ctx = appContext.reactContext ?: return@AsyncFunction emptyList<Map<String, Any>>()
      BlockerPackages.PACKAGE_TO_RULE.map { (pkg, pair) ->
        mapOf(
          "packageName" to pkg,
          "ruleId" to pair.first,
          "label" to pair.second,
          "usedMinutesToday" to BlockerPackages.getTodayUsageMinutes(ctx, pkg)
        )
      }.filter { (it["usedMinutesToday"] as Int) > 0 }
        .sortedByDescending { it["usedMinutesToday"] as Int }
    }

    AsyncFunction("getBlockedEventsToday") {
      val ctx = appContext.reactContext ?: return@AsyncFunction mapOf(
        "count" to 0,
        "events" to emptyList<Map<String, Any>>()
      )
      val (count, arr) = BlockerConfigStore.getBlockedEventsToday(ctx)
      val list = mutableListOf<Map<String, Any>>()
      for (i in 0 until arr.length()) {
        val o = arr.optJSONObject(i) ?: continue
        list.add(
          mapOf(
            "ruleId" to o.optString("ruleId"),
            "label" to o.optString("label"),
            "packageName" to o.optString("packageName"),
            "reason" to o.optString("reason"),
            "at" to o.optString("at")
          )
        )
      }
      mapOf("count" to count, "events" to list)
    }

    AsyncFunction("resetBlockedEventsToday") {
      val ctx = appContext.reactContext ?: return@AsyncFunction false
      BlockerConfigStore.resetBlockedEventsToday(ctx)
      true
    }
  }

  private fun openSettingsIntent(intent: Intent): Boolean {
    val ctx = appContext.reactContext ?: return false
    return try {
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(intent)
      true
    } catch (_: Throwable) {
      false
    }
  }

  private fun isAccessibilityEnabled(ctx: Context): Boolean {
    val expected = ComponentName(ctx, ReelsBlockerService::class.java).flattenToString()
    val enabled = Settings.Secure.getString(
      ctx.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
    ) ?: return false
    val splitter = TextUtils.SimpleStringSplitter(':')
    splitter.setString(enabled)
    while (splitter.hasNext()) {
      if (splitter.next().equals(expected, ignoreCase = true)) return true
    }
    return false
  }

  private fun isUsageStatsEnabled(ctx: Context): Boolean {
    val appOps = ctx.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), ctx.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  private fun isOverlayEnabled(ctx: Context): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      Settings.canDrawOverlays(ctx)
    } else {
      true
    }
  }
}
