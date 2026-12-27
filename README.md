# Indian Valley staff app

The app on the restaurant's till (a Sunmi V2s Plus with a built-in receipt printer). It shows orders
as they come in, prints them, moves them along, and sends posts to customers.

## Running it

```bash
npm install
npx expo run:android   # with the till plugged in, or an emulator
npm test
```

`android/` and `ios/` aren't in Git: Expo makes them from `app.json` and `plugins/`. After changing
either of those, make them again with `npx expo prebuild --clean`.

Printing only works on a Sunmi. Everything else works anywhere.

## Making a new version

1. Raise `version` and `android.versionCode` in `app.json`, then run `npx expo prebuild --clean`.
2. `cd android && ./gradlew :app:assembleRelease`
3. Upload `android/app/build/outputs/apk/release/app-release.apk` to Sunmi's app store.

## Finding your way around

| | |
|---|---|
| `app/` | The pages. `_layout.jsx` puts everything that can cover a page (an opened order, questions, the new order alert) on top of them. |
| `lib/orders.js` | Today's orders, shared by every page. What staff do shows at once, before the server has answered. |
| `services/live.js` | Hears about new orders from the server, and checks every minute in case one was missed. |
| `services/autoPrint.js` | Prints each new order once, even if the app is restarted part way through. |
| `services/sunmiPrinter.js` | The layout of the kitchen and customer copies. |
| `services/tearOff.js` | The printer has no cutter, so printing waits for staff to tear off the last receipt. |
| `theme/` | Colours and type, the same as the customer app's. |
