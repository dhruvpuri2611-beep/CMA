# Nodal CMA

The whole CMA syllabus (Papers 5 to 20) on one canvas, the links between the books, a study path, and a plan for each day with spaced repetition.

## Put it online (about 10 minutes)

1. On GitHub, make a new repository, for example `cma`. Public is needed for free GitHub Pages. Anyone with the link can then open the notes and master documents, but never your progress.
2. Unzip this folder. Choose **Add file, Upload files** and drag everything inside the folder in. GitHub takes at most 100 files at a time, so upload in two goes: first everything except `papers`, then the `papers` folder (64 files).
3. If `.github` did not upload (some computers hide it): **Add file, Create new file**, name it `.github/workflows/reminders.yml`, and paste the text of that file from the folder. On a Mac, Cmd+Shift+. shows hidden items.
4. **Settings, Pages**: deploy from the branch `main`, folder `/ (root)`. The link appears after a minute.
5. Open the link on your phone. Android: Chrome menu, **Install app**. iPhone: Safari, Share, **Add to Home Screen**.
6. In the app, Settings, **Your books**: choose your ICMAI PDFs. Do this once on each device. They stay on the device and are never uploaded. Do **not** put the books in the repository: they are ICMAI's copyright.

## Sign in and sync with your email and password

`config.js` already points to the Firebase project of your CAT Prep app. Both apps share the login, and their data stays apart (this one saves under `nodal`).

1. Firebase console, **Authentication, Sign-in method**: turn on **Email/Password**.
2. **Authentication, Users, Add user**: type your email and a password. You type these yourself; nobody else needs them.
   If it says the email already exists (because you used Google in CAT Prep), skip this. In the app, open Settings, type your email and tap **Set or reset password**. You get an email to set one, on the same account.
3. In the app: Settings, Account, sign in. Do the same on your laptop.
4. **Authentication, Settings, Authorized domains** must include `yourname.github.io` (it already does if CAT Prep is on the same address).
5. If the app says the rules refused the save: **Firestore Database, Rules**. Make sure the rule in `firestore.rules` is there. Add it to your existing rules; do not delete rules your other app needs.

To use a new Firebase project instead: make a web app there, turn on Email/Password and Firestore, publish `firestore.rules`, and replace the values in `config.js`.

## Reminders when the app is closed

1. Firebase, Project settings, **Cloud Messaging**, Web Push certificates. Copy the key pair (the same one CAT Prep uses) into the app under Settings, Reminders, or into `vapidKey` in `config.js`.
2. Firebase, Project settings, **Service accounts**, Generate new private key. Keep this file private and never upload it to the repository.
3. GitHub repository, **Settings, Secrets and variables, Actions**, New repository secret. Name `FIREBASE_SERVICE_ACCOUNT`, value: the full text of that file.
4. In the app on your phone: sign in, then Settings, Reminders, **Turn on**.
5. GitHub, **Actions, Reminders, Run workflow** sends a test. After that it runs every half hour. GitHub can start late, so a reminder may come some minutes after its time.
6. Once a month the job leaves a small mark in the repository, so GitHub does not switch the timer off.
7. On Android, open the phone's settings for the installed app and allow notifications and background battery use, or the phone may hold them back.

## Arrange your screen

| To do this | Laptop | Phone |
|---|---|---|
| Move a piece | Drag its handle (six dots), or hold the right mouse button on it | Tap the arrange button at the top, then drag the handle |
| Pin it to an edge | Drop it on the left, right, top or bottom edge | Drop it at the top or bottom edge |
| Resize | Drag its edge or corner | Pull the handle of the sheet up or down; drag the bottom edge of a block |
| Move a subject on the Map or World | Right-drag it | Press and hold, then drag |
| Exact choices (half screen, whole screen, float) | Click the handle | Tap the handle |
| Put things back | Arrange button, Reset this screen or Reset all | Same |

The layout saves by itself and syncs when you are signed in. Laptop and phone each keep their own.

## Files

| File | What it is |
|---|---|
| `index.html`, `app.css` | The page and its look |
| `syllabus.js` | Every topic, pointer, idea and link |
| `notes/` | The full templates, one file for each paper |
| `core.js` | Saving, sync, spaced repetition and the plan |
| `canvas.js` | The Map and the World |
| `arrange.js` | Moving, pinning, resizing, and remembering your layout |
| `ui.js` | Path, Plan, search, settings |
| `nudges.js` | The words and timing of reminders |
| `steps.js`, `how.js` | What to open for each task, and the page viewer |
| `pages.js` | Which book pages belong to which chapter |
| `match.js`, `table.js` | The related-topics table in World |
| `papers/`, `vendor/` | Your master documents, and the PDF reader (pdf.js, Apache licence) |
| `scripts/send.js`, `.github/` | The timer that sends reminders |
| `sw.js` | Offline use. Raise the number in its first line after you change any file |

Exam dates in the app are estimates until ICMAI announces them. Change them in Settings and the plan moves.

## How a task works

Tap **How** on any task in Today. It lists what to do in order: which book pages, which master template, which master question and for how long. Page buttons open inside the app. Tick each step; when all are ticked, the task ticks itself.

The `papers` folder holds your master templates, questions, practice papers and solutions, one file for each section.

## Updating an app you have already put online

Upload the new files over the old ones, keeping your own `config.js` if you changed it. When the open app says a new version is ready, tap Reload. Your progress and layout stay.
