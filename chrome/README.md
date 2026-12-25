# Ad Be Silent for Google Chrome

This preview for desktop Chrome 121 and later mutes a Twitch tab when a video ad label or countdown appears. Sound returns 750 ms after both indicators disappear. A tab you muted yourself stays muted. If you unmute during a break, the extension respects that choice for the rest of the break.

## Install from GitHub

1. Extract the Chrome ZIP to a folder you can keep, such as `Documents\Ad-Be-Silent-Chrome`.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open a stream on **www.twitch.tv** or refresh an existing Twitch tab. Allow access to that site if prompted.

Chrome reads this unpacked extension from the folder. Leave it in place. To update manually, replace the files in the same folder, click **Reload** on the extension card in `chrome://extensions` and refresh Twitch.

## Test without an ad

With the stream audible, open the puzzle piece menu, select **Ad Be Silent** and click **Run 5-second mute test**. Sound should stop and return after about six seconds, including the short delay between ads. You can close the popup and reopen it in the same tab to see the result before refreshing the page.

**Test passed** means Chrome confirmed both the mute and the restore. The test uses the same audio controls as a detected break. It does not request an ad or verify that Twitch is showing the expected indicators.

## Check a live break

During a video ad, look for **Ad indicator** to change to **Visible** and **Tab audio** to show **Muted by us**. Afterward, **Last ad action** should show **Restored** if the extension restored the sound.

If the popup shows **Disconnected**, check site access and refresh the stream. If Chrome reports **Unmuted** while the stream stays silent, check the player volume and Chrome’s sound setting for Twitch.

## Scope and limits

The extension runs locally in regular tabs on `https://www.twitch.tv/*`. It makes no network requests and saves no browsing history. Embedded players on other sites are outside its scope. Twitch may change or omit the indicators, and background tabs can respond more slowly.

This preview has passed offline simulations. Testing in Chrome during a real Twitch break is still needed. This independent project has no affiliation with Twitch or Google. See the [project disclaimer](https://github.com/freyfromearth/ad-be-silent#disclaimer) and the included MIT license.
