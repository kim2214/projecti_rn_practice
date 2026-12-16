package expo.modules.systembars

import android.graphics.Color
import android.os.Build
import android.view.View
import android.view.Window
import android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SystemBarsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SystemBars")

    // 창은 메인 스레드에서만 만질 수 있다.
    AsyncFunction("setNavigationBarButtons") { dark: Boolean ->
      appContext.throwingActivity.window.setNavigationBarButtons(dark)
      return@AsyncFunction
    }.runOnQueue(Queues.MAIN)
  }
}

/** 하단 내비게이션 바를 투명하게 두고 버튼 색만 정한다 (밝은 화면이면 [dark] = true). */
@Suppress("DEPRECATION")
private fun Window.setNavigationBarButtons(dark: Boolean) {
  // Android 8 미만은 버튼이 늘 흰색이라 시스템이 깔아 둔 어두운 바탕을 그대로 둔다.
  if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

  navigationBarColor = Color.TRANSPARENT
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
    // 켜 두면 시스템이 반투명 바탕을 덧씌워 하단 탭과 색이 달라진다.
    isNavigationBarContrastEnforced = false
  }

  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    insetsController?.setSystemBarsAppearance(
      if (dark) APPEARANCE_LIGHT_NAVIGATION_BARS else 0,
      APPEARANCE_LIGHT_NAVIGATION_BARS,
    )
  } else {
    val flag = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
    val current = decorView.systemUiVisibility
    decorView.systemUiVisibility = if (dark) current or flag else current and flag.inv()
  }
}
