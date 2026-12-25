# Ad Be Silent

Ad Be Silent asks your browser to mute a Twitch tab when a video ad label or countdown appears. When both indicators disappear, it restores sound only if it was responsible for the mute. Your player volume and other tabs stay unchanged.

| Desktop browser | Download | Setup | Audio test |
| --- | --- | --- | --- |
| Google Chrome | [Chrome 0.1.0 preview](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Chrome-0.1.0.zip) | [Extract the ZIP](#try-it-in-chrome) | Built into the popup |
| Firefox | [Firefox 0.1.0](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-0.1.0.zip) | [Keep the ZIP intact](#try-it-in-firefox) | [Optional companion](#test-it-without-waiting-for-an-ad) |
| Opera GX | [Opera GX 0.1.0 preview](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Opera-GX-0.1.0.zip) | [Extract the ZIP](#try-it-in-opera-gx) | Built into the popup |

## Disclaimer

Ad Be Silent is an independent project with no affiliation with Twitch, Google, Mozilla or Opera.

The add-on controls tab audio. It does not intercept network requests, skip video, or change Twitch’s player settings. We have not verified whether using it affects ad delivery, how Twitch counts ad impressions, or creator earnings.

Twitch’s [Terms of Service](https://legal.twitch.com/en/legal/terms-of-service/) restrict automated access. It’s unclear how those restrictions apply to checking on-screen ad indicators. Review the terms before using the add-on or its test companion.

## Try it in Chrome

1. Extract the Chrome ZIP to a folder you can keep in place.
2. Open `chrome://extensions` in desktop Chrome 121 or later and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`. From a local checkout, select [chrome/](chrome/).
4. Open a stream on **www.twitch.tv** or refresh your existing Twitch tab. Allow site access if prompted.

With the stream audible, open **Ad Be Silent** from the puzzle piece menu and select **Run 5-second mute test**. Sound should return after about six seconds. Reopen the popup on the same tab to see the result before refreshing the page.

**Test passed** means Chrome confirmed both audio changes. You can check **Ad indicator** and **Last ad action** during a real break. This preview passed offline simulations. Live testing in Chrome is still needed. See the [Chrome guide](chrome/README.md) for manual updates and troubleshooting.

## Try it in Opera GX

1. Extract the Opera GX ZIP to a folder you can keep in place.
2. Open `opera://extensions` in desktop Opera GX and enable **Developer mode**.
3. Click **Load unpacked** and choose the folder containing `manifest.json`. From a local checkout, select [opera/](opera/).
4. Refresh your stream on **www.twitch.tv** in a regular tab. Allow access if prompted. The GX sidebar and embedded players are outside this preview’s scope.

With the stream audible, open **Ad Be Silent** in the extensions menu and click **Run 5-second mute test**. Sound should return after about six seconds. You can close the popup and reopen it in the same tab to see the result until the page reloads.

**Test passed** confirms that the browser reported both audio changes. During a real ad, check **Ad indicator** and **Last ad action** separately. This preview passed offline simulations. Opera GX and real Twitch breaks still need live testing. See the [Opera GX guide](opera/README.md) for updates and troubleshooting.

## Try it in Firefox

This is an unsigned preview for desktop Firefox 140 or newer. Firefox removes temporary add-ons when you restart the browser.

1. Download the add-on ZIP above. Leave it zipped.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on** and select the ZIP.
4. Refresh any open streams on **www.twitch.tv**. Allow access to that site if Firefox asks.

To load from source, choose [addon/manifest.json](addon/manifest.json) from a local checkout. The repository’s **Code → Download ZIP** contains the whole project, so extract that archive first.

### Test it without waiting for an ad

Keep Ad Be Silent installed. Load the [test companion 1.0.0](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Test-1.0.0.zip) as a second temporary add-on. On an audible stream outside fullscreen, open Firefox’s extensions menu and select **Ad Be Silent Test**. Keep the panel open for about six seconds.

The companion adds a visible countdown to the page for five seconds. It checks which extension muted the tab and whether sound returns. It never changes the mute setting itself. You can remove the companion after the test.

**Test status** — The simulated countdown passed in Firefox with these two packages. Detection during a real Twitch ad break still needs confirmation. Twitch can change, delay or omit its ad indicators, so some ads may be audible.

## How it works

- The watchers for [Chrome](chrome/watch.js), [Firefox](addon/watch.js) and [Opera GX](opera/watch.js) check for Twitch’s visible video ad label or countdown. They wait 750 ms after both disappear to avoid brief bursts of audio between ads.
- The [Chrome](chrome/background.js) and [Opera GX](opera/background.js) service workers and the [Firefox background script](addon/background.js) ask the browser to mute just the reporting tab. They restore audio only if the browser still identifies Ad Be Silent as the extension that muted it. Tabs you already muted stay muted.
- Firefox can show **Stopped** for the background script while it is idle. The watcher runs in the Twitch page and sends a message when the break starts or ends.

The add-on runs locally. It makes no network requests and collects no browsing history. The content script is limited to `https://www.twitch.tv/*`. The [tester](tester/) gets temporary access to the active tab when clicked.

## Troubleshooting

If the test reports **No mute detected** or the popup shows **Disconnected**, check the extension’s site access and refresh the stream. If sound stays off after a break, check the browser’s mute setting for Twitch and the player volume.

[Report a problem](https://github.com/freyfromearth/ad-be-silent/issues) with your browser name and version, whether the five-second test passed, and what you saw in the player. Please leave out private account details.

## Development

There is no build step. Each [download](downloads/) contains the files from [chrome/](chrome/), [addon/](addon/), [tester/](tester/) or [opera/](opera/), with its manifest at the ZIP root.

Run `node --test tests/*.test.cjs` with Node.js 22 or newer for offline simulations. Run `python3 tests/verify.py` to check the packaged files against the source. Both checks use only standard libraries.

## License

Ad Be Silent and its test companion are available under the [MIT License](LICENSE), without warranty. Include the copyright and permission notices when redistributing copies or substantial portions of the software.
