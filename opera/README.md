# Ad Be Silent for Opera GX

This desktop preview mutes a Twitch tab while the player shows a video ad label or countdown. It waits 750 ms after both disappear before restoring sound. Tabs you muted yourself stay muted. If you unmute during a break, the extension leaves that choice alone for the rest of the break.

## Install

1. Extract the ZIP to a folder you can leave in place, such as `Documents\Ad-Be-Silent-GX`.
2. In Opera GX, open `opera://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.
4. Open a stream on **www.twitch.tv** in a regular browser tab. Refresh the tab once if it was already open. Allow site access if prompted.

Opera reads the files from the folder. Leave it in place. Updates are manual. To update, replace the files in that folder, click **Reload** on the extensions page and refresh the stream.

## Check audio without waiting for an ad

While the stream is audible, open **Ad Be Silent** from the extensions menu and select **Run 5-second mute test**. Sound should stop and return after about six seconds, including the short delay between ads. The test continues if you close the popup. Reopen it on the same tab to see the result before refreshing the page.

**Test passed** means Opera reported that Ad Be Silent muted the tab and restored it. This check uses the same audio controls as a detected break. It does not request an ad or check Twitch’s live indicators.

During a real break, look for **Ad indicator** to change to **Visible** and **Tab audio** to show **Muted by us**. When the stream returns, check **Last ad action** for **Restored**. If audio stays off, check the tab’s mute setting and the player volume.

## Limits

This preview targets regular desktop tabs on `https://www.twitch.tv/*`. The GX sidebar and embedded players are outside its scope. The extension runs locally, makes no network requests and records no browsing history. Twitch can change or omit its indicators. Background tabs can respond more slowly.

Offline simulations passed. Testing in Opera GX during a real Twitch ad is still needed. This independent project has no affiliation with Twitch or Opera. See the [project disclaimer](https://github.com/freyfromearth/ad-be-silent#disclaimer) and the included MIT license.
