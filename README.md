# Sylwester: Centrum Dowodzenia

A shared party page: shopping list, menu with ingredient status, and who brings what.
GitHub Pages hosts the page. A free Firebase Realtime Database holds the shared data, because GitHub Pages cannot save anything.

## Status: the party is over

The page is read-only. Two switches do that:

- `database.rules.json` has `".write": false`, so the database refuses every change. This is the real lock.
- `PARTY_OVER = true` in `config.js` hides the controls and puts the host to sleep.

To use it again, set `PARTY_OVER` to `false`, set `".write"` to `"$room.matches(/^[a-z0-9]{20}$/)"`, and publish the rules in Firebase.

## Go live

### 1. Database (Firebase)

1. Open https://console.firebase.google.com and create a project. Analytics is not needed. Stay on the free Spark plan.
2. In the left menu find **Realtime Database** (not Firestore), click **Create database**, pick the Belgium region, start in **locked mode**.
3. Open the **Rules** tab, replace everything with the contents of `database.rules.json`, and click **Publish**.
4. On the **Data** tab copy the database URL. It looks like `https://something.europe-west1.firebasedatabase.app`.
5. Paste it between the quotes in `config.js`.

### 2. Page (GitHub)

1. Create a new public repository.
2. **Add file > Upload files**, and drop in everything from this folder.
3. **Settings > Pages**, set the source to **Deploy from a branch**, pick `main` and `/ (root)`, save.
4. After a minute or so the page is at `https://YOUR-NAME.github.io/REPO-NAME/`.

### 3. Start the party

1. Open the page and click **Załóż nową imprezę**. Do this once: it creates the party and loads the list.
2. Pick who you are, then go to **Ekipa > Kopiuj link dla ekipy** and send that link to everyone.

## Good to know

- The code at the end of the link is the key. Anyone with the full link can read and change everything, and nicknames have no passwords. Do not post the full link publicly or commit it to the repository.
- The address without the code only works on devices that opened the full link before.
- `fun.js` holds the animations, the robot and the sounds; the thresholds are at the top.
- `data.js` holds the starting list, including nicknames, and is visible in a public repository. It is only read when a new party is created; later changes are made in the app.
- With an empty `config.js` the page runs in demo mode and saves on one device only.
