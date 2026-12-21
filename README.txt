FORGE 2.0 — free personal workout tracker

1. Extract the public application ZIP in iPhone Files.
2. In Safari, sign in to github.com and create a public repository named forge-workout-tracker.
3. Upload all six app files (index.html, app.js, manifest.webmanifest, sw.js, icon-192.png, icon-512.png) to the repository root. README.txt is optional.
4. Settings > Pages > Deploy from a branch > main > /(root) > Save.
5. Open the published HTTPS URL in Safari. Share > Add to Home Screen. Open FORGE from its icon while online first.
6. In the installed app, Settings > Import backup, select the separate private JSON backup. Do NOT upload that JSON to GitHub.
7. Test a workout, reload, export a backup, and check offline use. Keep backups in private iCloud Drive.

Data is stored locally in this browser/app, not on GitHub. Safari and the installed app may have separate storage. No automatic device sync. Export before removing the app or switching devices. Import replaces existing records. Unfinished workouts are saved automatically on the device. Volume uses recorded load times reps, excludes warmups, and does not double per-side weights. For updates, keep the same site URL and increment the service worker cache name. No subscription required for this setup.


Version 3: export a backup before updating, then upload the new files over the old ones at the same URL. Each person added in Settings has separate records and needs a separate backup.
