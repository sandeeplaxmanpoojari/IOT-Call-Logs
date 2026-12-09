# Call Desk — secure setup (do this once)

This takes about 20 minutes. Do the steps in order.

## What this version changes
- **Proper logins.** Everyone signs in with a **login ID and password** checked by Firebase. PINs are gone: they're no longer stored on phones or in the database.
- **The database is locked.** Only signed-in staff can read or change anything. Firebase itself enforces each role:
  - Only the **Admin** can change settings, add or remove people, delete calls, or approve and reject.
  - **Managers** can only set or remove Top Priority.
  - **Users** log calls, but can't approve their own.
  - **Assignees** update the calls they work on.
- **Removing someone** signs them out on every phone straight away.
- **The app file** is a signed release build: it can't be inspected over USB, and its code is scrambled.

---

## Step 1 — Firebase console (https://console.firebase.google.com, open your project)

1. **Turn on sign-in:** go to **Build › Authentication**, click **Get started**, open **Sign-in method**, choose **Email/Password**, switch on the first toggle (**Email/Password**), and click **Save**.
   (Nobody needs a real email address. The app turns login IDs like `kuldeep` into internal addresses.)
2. **Copy your Web API key:** click the ⚙ gear, then **Project settings › General**, and copy the **Web API key** (it starts with `AIza…`).
   If it says there's no key, click **Add app › Web (</>)**, give it any name, and the key will appear.
3. **Lock the database:** go to **Build › Realtime Database › Rules**. Delete everything there, paste in the whole contents of `database.rules.json` from this folder, and click **Publish**.
   ⚠ From this moment the old PIN version of the app stops working. That's intended.

## Step 2 — GitHub

1. Create a **private** repository (it must be private, because step 4 puts a key file in it temporarily).
2. Upload this folder's files. GitHub's web upload takes 100 files at a time, so do it in two goes:
   - first, drag in the **android** folder;
   - then drag in everything else, including the hidden **.github** folder.
   If `.github` didn't upload, go to **Add file › Create new file**, type `.github/workflows/build-android.yml` as the name, and paste in that file's contents.
3. Add your key: go to **Settings › Secrets and variables › Actions › New repository secret**.
   - Name: `FIREBASE_API_KEY`
   - Secret: the `AIza…` key from Step 1.

## Step 3 — Build the app
Go to **Actions › Build Android app › Run workflow**. It takes about 6 minutes. Then open the finished run and download:
- **CallDesk-app-N**: inside is `CallDesk-N.apk` (to install and share) and `CallDesk-N-PlayStore.aab` (only if you publish on the Play Store).
- **SAVE-THIS-signing-key**: this appears on the first build only.

## Step 4 — Save the signing key (first build only, important)
Every update must be signed with the same key, or phones refuse to install it over the old version.
1. Unzip **SAVE-THIS-signing-key**. It contains two text files.
2. Add two more repository secrets (as in Step 2.3), pasting each file's contents:
   - `ANDROID_KEYSTORE_BASE64` gets the contents of `ANDROID_KEYSTORE_BASE64.txt`
   - `ANDROID_KEYSTORE_PASSWORD` gets the contents of `ANDROID_KEYSTORE_PASSWORD.txt`
3. Delete that build run's **SAVE-THIS-signing-key** download on GitHub, and keep a private backup of the two files somewhere safe.

From now on, every build uses your key, and new APKs install over old ones with no data lost.

## Step 5 — Phones
1. **Uninstall the old Call Desk app first.** The new one is signed differently, so Android won't install it over the old one.
2. Install `CallDesk-N.apk`. If asked, allow "Install unknown apps".

## Step 6 — First sign-in
1. On your phone, tap **First-time setup** and create the **Admin** account (your name, a login ID, and a password of 6+ characters). This works only once.
2. Go to **Menu ☰ › Settings › People › Add a person** for each person: name, role, login ID, password, and for Users, optionally their categories.
3. Give each person their login ID and password. They can change their password under **Menu › Change password**.

Your existing calls and categories are kept. The old PINs are deleted from the database automatically the first time the Admin signs in.

---

## Everyday admin
- **Someone forgot their password:** tap **Remove** on that person, then add them again with a new login ID (for example `kuldeep2`). A removed login ID can't be reused.
- **Change someone's role:** use the role dropdown next to their name.
- **A phone is lost:** remove that person; they're signed out on it straight away.

## iPhone
iPhone apps must be built on a Mac with Xcode:
```bash
npm install
FIREBASE_API_KEY=AIza... npm run build:ios
```
Then in Xcode, go to **Signing & Capabilities**, choose your Team, and press ▶.
