# Ad Be Silent

Ad Be Silent asks your browser to mute a Twitch tab when a video ad label or countdown appears. When both indicators disappear, it restores sound only if it was responsible for the mute. Your player volume and other tabs stay unchanged.

## Download and install

Click the **ZIP** for your desktop browser, then follow the instructions in the same row. These are preview builds for manual installation. Please read the [disclaimer](#disclaimer) before use.

| Browser | Download | Installation |
| --- | --- | --- |
| Microsoft Edge 121+ | [Edge 0.1.0 ZIP][edge-zip] | [Extract and load in Edge](#try-it-in-microsoft-edge) |
| Google Chrome 121+ | [Chrome 0.1.0 ZIP][chrome-zip] | [Extract and load in Chrome](#try-it-in-chrome) |
| Opera GX | [Opera GX 0.1.0 ZIP][opera-zip] | [Extract and load in Opera GX](#try-it-in-opera-gx) |
| Firefox 140+ | [Firefox 0.1.0 ZIP][firefox-zip] | [Load the ZIP directly in Firefox](#try-it-in-firefox) |

GitHub’s green **Code → Download ZIP** button downloads the entire project. If you already have that archive, extract it and open the `downloads` folder for the individual browser ZIPs.

## Try it in Microsoft Edge

1. [Download the Edge ZIP][edge-zip]. On Windows, right-click the ZIP in File Explorer and choose **Extract All**. Pick a folder you can keep, such as `Documents\Ad-Be-Silent-Edge`.
2. Type `edge://extensions` in the Edge address bar and press **Enter**. You can also choose **Extensions → Manage extensions**.
3. Turn on **Developer mode**, then click **Load unpacked**.
4. Choose the extracted folder that directly contains `manifest.json` and click **Select Folder**. Check that the **Ad Be Silent** card appears and is enabled.
5. Open a stream on [Twitch](https://www.twitch.tv/) or refresh your existing Twitch tab. Allow access to that site if prompted.
6. With the stream audible, open **Extensions → Ad Be Silent** and choose **Run 5-second mute test**. Sound should return after about six seconds.

Leave the extracted folder in place. Edge reads the files from there. See the [Edge guide](edge/README.md) for updates and troubleshooting or [Microsoft’s installation guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) for screenshots.

## Try it in Chrome

1. [Download the Chrome ZIP][chrome-zip] and extract it to a folder you can keep in place.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Open a stream on [Twitch](https://www.twitch.tv/) or refresh your existing Twitch tab. Allow access if prompted.
5. [Run the built-in audio test](#check-audio-in-edge-chrome-or-opera-gx). See the [Chrome guide](chrome/README.md) for updates and troubleshooting.

## Try it in Opera GX

1. [Download the Opera GX ZIP][opera-zip] and extract it to a folder you can keep in place.
2. Open `opera://extensions` in Opera GX and enable **Developer mode**.
3. Click **Load unpacked** and choose the extracted folder containing `manifest.json`.
4. Open or refresh your stream on [Twitch](https://www.twitch.tv/) in a regular tab. Allow access if prompted. The GX sidebar and embedded players are outside this preview’s scope.
5. [Run the built-in audio test](#check-audio-in-edge-chrome-or-opera-gx). See the [Opera GX guide](opera/README.md) for updates and troubleshooting.

## Check audio in Edge, Chrome or Opera GX

While a stream is audible, open **Ad Be Silent** from the extensions menu and select **Run 5-second mute test**. Sound should stop and return after about six seconds. You can close the popup and reopen it in the same tab to see the result until the page reloads.

**Test passed** means the browser confirmed both audio changes. The test does not request an ad. During a real ad, look for **Ad indicator** to show **Visible** and **Tab audio** to show **Muted by us**. Afterward, **Last ad action** should show **Restored** if the extension restored the sound.

These builds have passed offline simulations. Testing in each browser during a live Twitch ad is still needed.

## Try it in Firefox

This is an unsigned preview for desktop Firefox 140 or newer. Firefox removes temporary add-ons when you restart the browser.

1. [Download the Firefox ZIP][firefox-zip] and leave it zipped.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on** and select the ZIP.
4. Refresh any open streams on [Twitch](https://www.twitch.tv/). Allow access to that site if Firefox asks.

To load from source, choose [addon/manifest.json](addon/manifest.json) from a local checkout.

### Test it without waiting for an ad

Keep Ad Be Silent installed. Load the [test companion 1.0.0](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Test-1.0.0.zip) as a second temporary add-on. On an audible stream outside fullscreen, open Firefox’s extensions menu and select **Ad Be Silent Test**. Keep the panel open for about six seconds.

The companion adds a visible countdown to the page for five seconds. It checks which extension muted the tab and whether sound returns. It never changes the mute setting itself. You can remove the companion after the test.

**Test status** — The simulated countdown passed in Firefox with these two packages. Detection during a real Twitch ad break still needs confirmation. Twitch can change, delay or omit its ad indicators, so some ads may be audible.

## How it works

The extension watches for a visible video ad label or countdown. It waits 750 ms after both disappear to avoid brief bursts of audio between ads. It restores sound only if the browser still identifies Ad Be Silent as the extension that muted the tab. Tabs you already muted stay muted.

The extension runs locally. It makes no network requests and collects no browsing history. The content script is limited to `https://www.twitch.tv/*`. The [Firefox test companion](tester/) gets temporary access to the active tab when clicked.

Firefox can show **Stopped** for the background script while it is idle. The watcher runs in the Twitch page and sends a message when the break starts or ends.

## Disclaimer

Ad Be Silent is an independent project with no affiliation with Twitch, Google, Microsoft, Mozilla or Opera.

The add-on controls tab audio. It does not intercept network requests, skip video, or change Twitch’s player settings. We have not verified whether using it affects ad delivery, how Twitch counts ad impressions, or creator earnings.

Twitch’s [Terms of Service](https://legal.twitch.com/en/legal/terms-of-service/) restrict automated access. It’s unclear how those restrictions apply to checking on-screen ad indicators. Review the terms before using the add-on or its test companion.

## Troubleshooting

If the test reports **No mute detected** or the popup shows **Disconnected**, check the extension’s site access and refresh the stream. If sound stays off after a break, check the browser’s mute setting for Twitch and the player volume.

[Report a problem](https://github.com/freyfromearth/ad-be-silent/issues) with your browser name and version, whether the five-second test passed, and what you saw in the player. Please leave out private account details.

## Development

There is no build step. Each [download](downloads/) contains the files from [edge/](edge/), [chrome/](chrome/), [opera/](opera/), [addon/](addon/) or [tester/](tester/), with its manifest at the ZIP root.

Run `node --test tests/*.test.cjs` with Node.js 22 or newer for offline simulations. Run `python3 tests/verify.py` to check the packaged files against the source. Both checks use only standard libraries.

## License

Ad Be Silent and its test companion are available under the [MIT License](LICENSE), without warranty. Include the copyright and permission notices when redistributing copies or substantial portions of the software.

[edge-zip]: https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Edge-0.1.0.zip
[chrome-zip]: https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Chrome-0.1.0.zip
[opera-zip]: https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Opera-GX-0.1.0.zip
[firefox-zip]: https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-0.1.0.zip
