// npm installs these for Expo Router's drawer menus, which this app doesn't have. Left out of the
// app itself, so it's smaller and opens faster.
const unused = ['react-native-gesture-handler', 'react-native-reanimated', 'react-native-worklets']

module.exports = {
    dependencies: Object.fromEntries(unused.map(name => [name, { platforms: { android: null, ios: null } }]))
}
