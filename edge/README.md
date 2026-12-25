# Ad Be Silent for Microsoft Edge

This preview for desktop Edge 121 and later mutes a Twitch tab when a video ad label or countdown appears. It waits 750 ms after both indicators disappear before restoring sound. Tabs you muted yourself stay muted. If you unmute during a break, the extension respects that choice for the rest of the break.

## Download and install

1. [Download the Edge ZIP](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Edge-0.1.0.zip). If you already extracted this guide, skip to step 3.
2. On Windows, right-click the ZIP and choose **Extract All**. Save the files in a folder you can leave in place, such as `Documents\Ad-Be-Silent-Edge`.
3. Open `edge://extensions` in Microsoft Edge. You can also choose **Extensions → Manage extensions**.
4. Turn on **Developer mode** and click **Load unpacked**.
5. Choose the extracted folder containing `manifest.json` and click **Select Folder**. Look for an enabled **Ad Be Silent** card.
6. Open a stream on [Twitch](https://www.twitch.tv/) or refresh an existing Twitch tab. Allow access to that site if prompted.

Keep the extracted folder in place. Edge reads the files from there. You can delete the ZIP after installation.

## Check the audio without waiting for an ad

Start with audible video. Open **Extensions → Ad Be Silent** and click **Run 5-second mute test**. Sound should stop and return after about six seconds, including the short delay between ads. You can close the popup and reopen it in the same tab to see the result before refreshing the page.

**Test passed** means Edge confirmed the mute and restore. The test uses the same audio controls as a detected break. It does not request an ad or verify Twitch’s live indicators.

During a real ad, check for **Ad indicator** to show **Visible** and **Tab audio** to show **Muted by us**. Afterward, **Last ad action** should show **Restored** if the extension restored the sound.

## Troubleshooting and updates

- If Edge cannot find the manifest, check that the folder you selected contains `manifest.json` directly.
- If the popup shows **Disconnected**, check site access for [Twitch](https://www.twitch.tv/) and refresh the stream.
- If Edge reports **Unmuted** while the stream stays silent, check the player volume and Edge’s sound setting for Twitch.
- To update, extract the new Edge ZIP into the existing folder, replace the old files, click **Reload** on the extension card in `edge://extensions` and refresh Twitch.
- To uninstall, click **Remove** on the extension card. Check the tab’s mute setting if you removed it during an ad.

## Scope and limits

The extension runs locally in regular tabs on `https://www.twitch.tv/*`. It makes no network requests and saves no browsing history. Embedded players on other sites are outside its scope. Twitch may change or omit the indicators, and background tabs can respond more slowly.

This preview has passed offline simulations. Testing in Edge during a real Twitch break is still needed. This independent project has no affiliation with Twitch or Microsoft. See the [project disclaimer](https://github.com/freyfromearth/ad-be-silent#disclaimer) and the included MIT license.
