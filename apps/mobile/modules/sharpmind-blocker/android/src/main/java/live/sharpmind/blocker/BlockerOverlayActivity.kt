package live.sharpmind.blocker

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class BlockerOverlayActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    renderShield(intent)
  }

  override fun onNewIntent(intent: Intent?) {
    super.onNewIntent(intent)
    if (intent != null) {
      setIntent(intent)
      renderShield(intent)
    }
  }

  private fun renderShield(intent: Intent) {
    val label = intent.getStringExtra(EXTRA_LABEL) ?: "Distraction"
    val reason = intent.getStringExtra(EXTRA_REASON) ?: "Focus Shield is protecting your study time."
    val blockedCount = intent.getIntExtra(EXTRA_COUNT, 1)

    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#090909"))
      setPadding(64, 96, 64, 96)
    }

    val badge = TextView(this).apply {
      text = "SHARPMIND FOCUS SHIELD"
      textSize = 11f
      letterSpacing = 0.14f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.parseColor("#10b981"))
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, 28)
    }

    val title = TextView(this).apply {
      text = "$label Blocked"
      textSize = 28f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, 20)
    }

    val body = TextView(this).apply {
      text = reason
      textSize = 15f
      setTextColor(Color.parseColor("#9ca3af"))
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, 24)
    }

    val stat = TextView(this).apply {
      text = "Distractions blocked today: $blockedCount"
      textSize = 13f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.parseColor("#f59e0b"))
      gravity = Gravity.CENTER
      setPadding(0, 0, 0, 56)
    }

    val returnBtn = Button(this).apply {
      text = "Return to SharpMind"
      isAllCaps = false
      textSize = 15f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.parseColor("#090909"))
      setBackgroundColor(Color.parseColor("#10b981"))
      setPadding(48, 28, 48, 28)
      setOnClickListener {
        val launch = packageManager.getLaunchIntentForPackage(packageName)
        if (launch != null) {
          launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
          startActivity(launch)
        }
        finish()
      }
    }

    val closeBtn = Button(this).apply {
      text = "Close"
      isAllCaps = false
      textSize = 13f
      setTextColor(Color.parseColor("#9ca3af"))
      setBackgroundColor(Color.TRANSPARENT)
      setPadding(24, 24, 24, 16)
      setOnClickListener { finish() }
    }

    root.addView(badge)
    root.addView(title)
    root.addView(body)
    root.addView(stat)
    root.addView(returnBtn)
    root.addView(closeBtn)
    setContentView(root)
  }

  @Deprecated("Deprecated in Java")
  override fun onBackPressed() {
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    if (launch != null) {
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      startActivity(launch)
    }
    finish()
  }

  companion object {
    const val EXTRA_LABEL = "extra_label"
    const val EXTRA_REASON = "extra_reason"
    const val EXTRA_COUNT = "extra_count"
  }
}
