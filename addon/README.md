# Ad Be Silent

A temporary add-on for desktop Firefox 140 or newer. It lets Twitch video ads play in full while muting the Firefox tab. It leaves the player volume alone. This is an independent prototype.

## Try it

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on** and select the ZIP directly. If you extracted the archive, select `manifest.json`.
3. Reload any open www.twitch.tv streams. Allow site access for www.twitch.tv if prompted.
4. During a video ad break, check the tab's speaker icon. Sound should return about 750 ms after the last visible video-ad indicator disappears. Background tabs can take longer.

Firefox removes temporary add-ons on restart. You can also click **Remove** on the debugging page. If you remove the add-on during a break, use the tab's speaker icon to restore sound manually.

## What to check

- A tab you muted before the break should stay silent afterward.
- If you unmute the tab yourself, the add-on should leave it alone for the rest of the break.
- A second stream in another tab should keep its own sound setting.
- Banner ads should leave stream audio alone.

## Scope and limits

The content script runs only on https://www.twitch.tv/ pages. It checks for the player markers `video-ad-countdown` and `video-ad-label` and tells the background script when their visibility changes. Firefox tracks which extension last muted the tab. The add-on sends no data outside Firefox, saves no browsing history and makes no network requests.

Twitch can change or delay those markers. You may hear the beginning of an ad or miss a little stream audio. If Twitch uses a different player layout, detection may fail. Muting affects all audio in that tab. A stuck mute can be cleared with Firefox's tab speaker icon.

The scripts passed simulated tests with a mock page and Firefox API. Live Twitch playback in Firefox remains unverified. Twitch's terms have broad restrictions on automated access. Twitch has not endorsed this project.
