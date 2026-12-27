const { withMainActivity } = require('expo/config-plugins')

// React Native leaves Android's back, home and recents buttons as they are: white, which can't be seen
// on a light page. This sets them as the app opens, and again whenever the theme changes.
const METHODS = `
  override fun onConfigurationChanged(newConfig: android.content.res.Configuration) {
    super.onConfigurationChanged(newConfig)
    updateNavigationBar()
  }

  private fun updateNavigationBar() {
    val night = resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK
    val isLight = night != android.content.res.Configuration.UI_MODE_NIGHT_YES

    // From Android 12, React Native sets the status bar in a way that turns the older one off.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val light = android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
      window.insetsController?.setSystemBarsAppearance(if (isLight) light else 0, light)
    } else {
      androidx.core.view.WindowInsetsControllerCompat(window, window.decorView).isAppearanceLightNavigationBars = isLight
    }
  }
`

// Adds `addition` on the line after the one that matches `anchor`, unless it's there already.
const addAfter = (contents, anchor, addition) => {
    if (contents.includes(addition)) return contents
    const updated = contents.replace(anchor, line => line + '\n' + addition)
    if (updated === contents) throw new Error(`withNavigationBar: MainActivity has nothing like ${anchor}`)
    return updated
}

module.exports = config => withMainActivity(config, config => {
    let { contents } = config.modResults
    contents = addAfter(contents, /^class MainActivity .*\{$/m, METHODS)
    contents = addAfter(contents, /^ *super\.onCreate\(.*\)$/m, '    updateNavigationBar() // before anything is drawn')
    config.modResults.contents = contents
    return config
})
