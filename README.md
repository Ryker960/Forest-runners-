# CHIMPS RUNNERS — secure admin backend setup

The browser game is hosted on GitHub Pages. Trusted admin decisions run in **PlayFab Classic CloudScript**. The browser never contains the PlayFab Title Secret Key.

## Current project capabilities and limits

- The project is currently a single-player A-Frame/WebXR prototype.
- The new admin client authenticates a PlayFab account, requests its role from CloudScript, and displays a VR wrist menu plus desktop/mobile fallback.
- CloudScript supports server-verified player inspection, temporary/permanent bans, currency changes, Level/Rebirth statistics, temporary Moderator/Head Admin ranks, rank revocation, and player-data wipes.
- Admin actions are written as PlayStream player events named `chimps_admin_command`.
- A live multiplayer player list, remote freeze/teleport/spectate, voice mute, telekinesis against other players, cross-server live banners, and server shutdown are not active because this game does not yet have a multiplayer room/server or voice system. The UI must not claim these are active.

## 1. Create or open a PlayFab title

1. Open [PlayFab Game Manager](https://developer.playfab.com/).
2. Create a title for CHIMPS RUNNERS, or open your existing title.
3. Copy the **Title ID**.
4. In this repository, open `chimps-config.js`.
5. Replace `SET_PLAYFAB_TITLE_ID` with your Title ID.
6. Save the file.

The game uses PlayFab Custom ID login with a cryptographically random 256-bit identifier saved in the browser. The browser does not receive or use the Title Secret Key. Enable client-side account creation for Custom ID login in the PlayFab title if your title requires that setting.

## 2. Publish the trusted CloudScript

1. Open `cloudscript/ForestRunnersCloudScript.js` in this repository.
2. Replace `SET_OWNER_PLAYFAB_ID` with your PlayFab ID after completing the first login in step 3.
3. Add Head Admin PlayFab IDs to `FOREST_RUNNERS_HEAD_ADMIN_IDS` and Moderator IDs to `FOREST_RUNNERS_MODERATOR_IDS`.
4. Confirm the virtual currency code `BC` matches a currency configured in your PlayFab title. If your currency uses another two-letter code, change `FOREST_RUNNERS_CURRENCY_CODE`.
5. In PlayFab Game Manager, open **Automation → CloudScript**, upload this exact file, publish a revision, and set it live.

Do not paste your Title Secret Key into GitHub, `index.html`, or any browser JavaScript.

## 3. Get your PlayFab ID and assign yourself as Owner

1. Open the published CHIMPS RUNNERS game over HTTPS.
2. Wait for the small **PlayFab ID** label to appear at the bottom-left.
3. Copy that ID.
4. Put it in `FOREST_RUNNERS_OWNER_ID` in `cloudscript/ForestRunnersCloudScript.js`.
5. Upload and publish the updated CloudScript revision again.
6. Reload the game. The server should now return the Owner role and enable the admin panel.

Until step 5 is complete, your account is a normal player in the trusted backend, even if a local badge or passcode says Owner.

## 4. Admin controls

- Moderator (Tier 1): inspect a player and temporary/permanent ban a lower-ranked player.
- Head Admin (Tier 2): Tier 1 controls plus add/set currency and set Level/Rebirths.
- Owner (Tier 3): all available controls plus grant/revoke temporary Moderator or Head Admin ranks and wipe a target's public/internal player data.
- Temporary ranks expire automatically when CloudScript next checks that player's role.
- Admin command events are available in PlayFab Game Manager's **PlayStream / Events** view. Filter for `chimps_admin_command`.

The client only sends a requested command and target ID. CloudScript obtains the acting PlayFab ID from the authenticated session, calculates the rank itself, validates parameters, checks target rank, and performs the server API call.

## 5. Test safely

1. Use a second test account as a target.
2. Test currency and stats before testing a ban or data wipe.
3. Confirm a normal player receives no admin panel.
4. Confirm a Moderator cannot grant ranks, change currency, or wipe data.
5. Confirm a Head Admin cannot grant ranks or wipe data.
6. Confirm the Owner can grant a temporary rank and revoke it.
7. Confirm unauthorized attempts appear in PlayStream as denied/failed admin events.

## Important security notes

- The PlayFab Title Secret Key is server-only. Never expose it in the repository.
- Custom ID accounts are browser/device identities. Clearing browser storage or switching devices creates a different account unless you later add account linking.
- A browser-only game cannot securely enforce actions against other currently connected players. Add a real room server before enabling live player controls, voice moderation, cross-server broadcasts, or shutdown.
- The existing Gorilla Tag-style locomotion files were not changed by this admin-system update.
