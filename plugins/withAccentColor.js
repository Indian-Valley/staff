const { AndroidConfig, withAndroidColors, withAndroidColorsNight, withAndroidStyles } = require('expo/config-plugins')

// Android's own parts, such as the calendar in Reports, are teal unless the app gives them a colour.
// Takes one for each theme: { light, dark }.

const setColor = value => config => {
    config.modResults = AndroidConfig.Colors.assignColorValue(config.modResults, { name: 'accent', value })
    return config
}

module.exports = (config, { light, dark }) => {
    config = withAndroidColors(config, setColor(light))
    config = withAndroidColorsNight(config, setColor(dark))
    return withAndroidStyles(config, config => {
        config.modResults = AndroidConfig.Styles.assignStylesValue(config.modResults, {
            add: true,
            parent: AndroidConfig.Styles.getAppThemeGroup(),
            name: 'colorAccent',
            value: '@color/accent'
        })
        return config
    })
}
