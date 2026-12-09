# Call Desk — Android & iOS app (secure version)

**Start with [SETUP.md](SETUP.md)**: one-time Firebase and GitHub steps, about 20 minutes.

- Login ID + password sign-in through Firebase Authentication; no PINs anywhere
- The database is locked by `database.rules.json`, so only signed-in staff can read or write, and each role is enforced by Firebase
- Live sync between phones within about a second
- The GitHub build makes a signed, non-debuggable release APK (to share) and an AAB (for the Play Store), with the app's code scrambled

Edit the app in `www/index.html`. `npm run build` makes `dist/` (adds the key from `FIREBASE_API_KEY` and scrambles the code) and copies it into the Android and iOS projects.

---
## What changed to make it work as an app
| Feature | In a browser | In the app |
|---|---|---|
| Menu › Export to Excel (CSV) | Downloads the file | Keeps a copy (Android: **Documents › Call Desk**; iOS: **Files › On My iPhone › Call Desk**) and opens the share sheet (WhatsApp, Mail, Drive…) |
| Menu › Print list | Browser print | The phone's own print dialog (or **Save as PDF**) |
| Android back button | — | Closes the category dropdown or the open sheet. Otherwise it minimises the app |
| Keyboard | — | The screen resizes, so the reply box and form fields stay above the keyboard |
| Status bar | — | Dark icons on your white header; the notch and home bar are respected |

Tapping a contact number opens the phone dialler. Confirm and prompt boxes (delete, reject reason) appear as native dialogs.

## Realtime sync
Every phone keeps a live connection to the Firebase Realtime Database (`DEFAULT_SYNC_URL` in `www/index.html`).
When anyone logs a call, replies, changes status, approves or edits, the other phones update within about a second,
including a call that is open on screen. A new call shows a 🔔 toast. If the live connection drops (no signal, app in background),
the app checks every 15 seconds and reconnects as soon as it comes back to the foreground or the network returns.
Menu › Settings shows "✓ Live" when the connection is up.

## Troubleshooting: "ERR_CONNECTION_REFUSED https://localhost/"
This means the app was built without its web page inside it. The project now keeps the web files
(`android/app/src/main/assets/public`) under version control, so builds from GitHub or a clone include them.
If you build yourself, always run `npm install` and `npx cap sync` before building, then uninstall the old app
from the phone and install the new APK.
