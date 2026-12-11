# Pokémon Starter Selector (Android-ready PWA)

This is a small installable web app for Android phones and desktop browsers. It is not an APK and does not need the Play Store.

## What changed
- Added a web app manifest, Android app icons, and a service worker.
- The service worker caches the app files and preloads the Pokémon artwork while the phone is online. After the first successful load/install, the app should work offline.
- Updated the layout and touch targets for phone screens.
- Corrected the Pokémon pool to the 27 canonical Grass/Fire/Water first-stage starters from Generations I–IX, plus Pichu and Eevee (29 total). The previously listed Browt, Pombon, and Gecqua were not official Pokémon and have been removed.

## Publish it (one-time setup)
The app must be served from an HTTPS website for Chrome to offer installation and service-worker/offline support. You can use GitHub Pages or another static web host.

### GitHub Pages (free option)
1. Create/sign in to a GitHub account.
2. Create a new public repository, for example `pokemon-starter-selector`.
3. Upload the contents of this folder to the repository's root. Upload the files and the `icons` folder, not the ZIP file itself.
4. In the repository, open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select the `main` branch and `/ (root)`, then save.
7. Wait for GitHub Pages to publish. The site address will look like `https://YOUR-USERNAME.github.io/pokemon-starter-selector/`.

### Install on the Pixel
1. Open the published HTTPS address in Chrome on your Pixel.
2. Keep the phone online for the first visit. Allow a little time for the Pokémon artwork to cache; the service worker attempts to download the full image set during installation.
3. If an **INSTALL APP** button appears in the page, tap it. Otherwise, open Chrome's three-dot menu and choose **Install app** or **Add to Home screen**.
4. Launch **Starter Selector** from the home screen. Once the initial cache is complete, try switching to Airplane mode to verify offline operation.

## Important notes
- Artwork is loaded from PokéAPI's public GitHub-hosted official-artwork PNG collection and cached on the device. Pokémon and artwork remain the property of their respective rights holders. This is a personal, non-commercial fan-made tabletop aid.
- The first visit and initial artwork caching require an internet connection. If some artwork fails to cache, those specific images may not appear offline.
- To update the app after changing files, the service-worker cache version in `service-worker.js` must be incremented (for example, `starter-selector-v2`).

## Game rules
- Three slots spin in sequence, left to right.
- Each slot randomly selects from currently eligible Pokémon.
- All types belonging to a selected Pokémon are excluded from later slots.
- Pokémon sharing any previously selected type cannot appear again.
- After all three slots stop, choose one as your D&D partner.
- NEW DRAW resets the selection.
