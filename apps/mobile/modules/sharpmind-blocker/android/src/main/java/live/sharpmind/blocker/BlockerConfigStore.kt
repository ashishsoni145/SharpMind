package live.sharpmind.blocker

import android.app.usage.UsageStatsManager
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

data class BlockerRule(
  val id: String,
  val label: String,
  val enabled: Boolean,
  val dailyLimitMin: Int
)

data class BlockerSchedule(
  val id: String,
  val startHour: Int,
  val startMinute: Int,
  val endHour: Int,
  val endMinute: Int,
  val enabled: Boolean
)

data class BlockerConfig(
  val rules: List<BlockerRule>,
  val youtubeStudyMode: Boolean,
  val allowedYtChannels: List<String>,
  val schedules: List<BlockerSchedule>,
  val strictMode: Boolean,
  val sessionActiveUntilMs: Long
) {
  fun findRule(id: String): BlockerRule? = rules.firstOrNull { it.id == id }

  fun isSessionActive(nowMs: Long = System.currentTimeMillis()): Boolean {
    return sessionActiveUntilMs > nowMs
  }

  fun isInsideSchedule(): Boolean {
    val cal = Calendar.getInstance()
    val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    for (s in schedules) {
      if (!s.enabled) continue
      val start = s.startHour * 60 + s.startMinute
      val end = s.endHour * 60 + s.endMinute
      val active = if (start <= end) {
        nowMin in start..end
      } else {
        nowMin >= start || nowMin <= end
      }
      if (active) return true
    }
    return false
  }
}

object BlockerPackages {
  val PACKAGE_TO_RULE: Map<String, Pair<String, String>> = mapOf(
    "com.instagram.android" to ("ig-reels" to "Instagram Reels"),
    "com.google.android.youtube" to ("yt-shorts" to "YouTube Shorts"),
    "com.snapchat.android" to ("snap" to "Snapchat Spotlight"),
    "com.facebook.katana" to ("fb" to "Facebook Reels"),
    "com.twitter.android" to ("x" to "X / Twitter"),
    "com.reddit.frontpage" to ("reddit" to "Reddit"),
    "com.discord" to ("discord" to "Discord"),
    "com.dts.freefireth" to ("games" to "Free Fire"),
    "com.dts.freefiremax" to ("games" to "Free Fire Max"),
    "com.pubg.imobile" to ("games" to "BGMI"),
    "com.activision.callofduty.shooter" to ("games" to "Call of Duty Mobile"),
    "com.supercell.clashroyale" to ("games" to "Clash Royale"),
    "com.supercell.clashofclans" to ("games" to "Clash of Clans"),
    "com.kiloo.subwaysurf" to ("games" to "Subway Surfers"),
    "com.roblox.client" to ("games" to "Roblox"),
    "com.mojang.minecraftpe" to ("games" to "Minecraft")
  )

  fun getTodayUsageMinutes(context: Context, packageName: String): Int {
    return try {
      val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return 0
      val cal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      val start = cal.timeInMillis
      val end = System.currentTimeMillis()
      val stats = usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, end) ?: return 0
      val totalMs = stats
        .filter { it.packageName == packageName }
        .sumOf { it.totalTimeInForeground }
      (totalMs / 60000L).toInt()
    } catch (_: Throwable) {
      0
    }
  }
}

object BlockerConfigStore {
  private const val PREFS = "sharpmind_blocker_prefs"
  private const val KEY_CONFIG = "config_json"
  private const val KEY_EVENTS = "blocked_events_json"
  private const val KEY_COUNT_PREFIX = "blocked_count_"

  private fun todayKey(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  fun saveConfig(context: Context, configJson: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putString(KEY_CONFIG, configJson)
      .apply()
  }

  fun loadConfig(context: Context): BlockerConfig {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getString(KEY_CONFIG, null) ?: return BlockerConfig(emptyList(), false, emptyList(), emptyList(), false, 0L)
    return try {
      val obj = JSONObject(raw)
      val rulesArr = obj.optJSONArray("rules") ?: JSONArray()
      val rules = mutableListOf<BlockerRule>()
      for (i in 0 until rulesArr.length()) {
        val r = rulesArr.optJSONObject(i) ?: continue
        rules.add(
          BlockerRule(
            id = r.optString("id"),
            label = r.optString("label", r.optString("id")),
            enabled = r.optBoolean("enabled", false),
            dailyLimitMin = r.optInt("dailyLimitMin", 30)
          )
        )
      }

      val channelsArr = obj.optJSONArray("allowedYtChannels") ?: JSONArray()
      val channels = mutableListOf<String>()
      for (i in 0 until channelsArr.length()) {
        val ch = channelsArr.optString(i).trim()
        if (ch.isNotEmpty()) channels.add(ch.lowercase(Locale.US))
      }

      val schedArr = obj.optJSONArray("schedules") ?: JSONArray()
      val schedules = mutableListOf<BlockerSchedule>()
      for (i in 0 until schedArr.length()) {
        val s = schedArr.optJSONObject(i) ?: continue
        schedules.add(
          BlockerSchedule(
            id = s.optString("id"),
            startHour = s.optInt("startHour", 0),
            startMinute = s.optInt("startMinute", 0),
            endHour = s.optInt("endHour", 0),
            endMinute = s.optInt("endMinute", 0),
            enabled = s.optBoolean("enabled", false)
          )
        )
      }

      BlockerConfig(
        rules = rules,
        youtubeStudyMode = obj.optBoolean("youtubeStudyMode", false),
        allowedYtChannels = channels,
        schedules = schedules,
        strictMode = obj.optBoolean("strictMode", false),
        sessionActiveUntilMs = obj.optLong("sessionActiveUntilMs", 0L)
      )
    } catch (_: Throwable) {
      BlockerConfig(emptyList(), false, emptyList(), emptyList(), false, 0L)
    }
  }

  fun recordBlockedEvent(context: Context, ruleId: String, label: String, packageName: String, reason: String) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val countKey = "$KEY_COUNT_PREFIX${todayKey()}"
    val nextCount = prefs.getInt(countKey, 0) + 1

    val existing = try {
      JSONArray(prefs.getString(KEY_EVENTS, "[]") ?: "[]")
    } catch (_: Throwable) {
      JSONArray()
    }

    val entry = JSONObject().apply {
      put("ruleId", ruleId)
      put("label", label)
      put("packageName", packageName)
      put("reason", reason)
      put("at", SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).format(Date()))
    }

    val nextArr = JSONArray()
    nextArr.put(entry)
    for (i in 0 until minOf(existing.length(), 49)) {
      nextArr.put(existing.get(i))
    }

    prefs.edit()
      .putInt(countKey, nextCount)
      .putString(KEY_EVENTS, nextArr.toString())
      .apply()
  }

  fun getBlockedEventsToday(context: Context): Pair<Int, JSONArray> {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val count = prefs.getInt("$KEY_COUNT_PREFIX${todayKey()}", 0)
    val arr = try {
      JSONArray(prefs.getString(KEY_EVENTS, "[]") ?: "[]")
    } catch (_: Throwable) {
      JSONArray()
    }
    return count to arr
  }

  fun resetBlockedEventsToday(context: Context) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit()
      .putInt("$KEY_COUNT_PREFIX${todayKey()}", 0)
      .putString(KEY_EVENTS, "[]")
      .apply()
  }
}
