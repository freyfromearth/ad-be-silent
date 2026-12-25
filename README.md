# Ad Be Silent

A Firefox add-on that mutes the current Twitch tab during video ad breaks and brings the sound back when the break ends. The video keeps playing, the player volume stays where you set it, and other tabs keep their own audio.

**[Download Ad Be Silent 0.1.0](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-0.1.0.zip)** · [Optional five-second test](#test-it-without-waiting-for-an-ad) · [Source](addon/)

## Try it in Firefox

This is an unsigned preview for desktop Firefox 140 or newer. Firefox removes temporary add-ons when you restart the browser.

1. Download the add-on ZIP above. Leave it zipped.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on** and select the ZIP.
4. Refresh any open streams on **www.twitch.tv**. Allow access to that site if Firefox asks.

To load from source, choose [addon/manifest.json](addon/manifest.json) from a local checkout. The repository’s **Code → Download ZIP** contains the whole project, so extract that archive first.

## Test it without waiting for an ad

Keep Ad Be Silent installed. Load the [test companion 1.0.0](https://github.com/freyfromearth/ad-be-silent/raw/refs/heads/main/downloads/Ad-Be-Silent-Test-1.0.0.zip) as a second temporary add-on. On an audible stream outside fullscreen, open Firefox’s extensions menu and select **Ad Be Silent Test**. Keep the panel open for about six seconds.

The companion adds a visible countdown to the page for five seconds. It checks which extension muted the tab and whether sound returns. It never changes the mute setting itself. You can remove the companion after the test.

**Test status** — The simulated countdown passed in Firefox with these two packages. Detection during a real Twitch ad break still needs confirmation. Twitch can change, delay or omit its ad indicators, so some ads may be audible.

## How it works

- [watch.js](addon/watch.js) checks for Twitch’s visible video ad label or countdown. It waits 750 ms after both disappear to avoid brief bursts of audio between ads.
- [background.js](addon/background.js) asks Firefox to mute just the reporting tab. It only restores audio if Firefox still identifies Ad Be Silent as the extension that muted it. Tabs you already muted stay muted.
- Firefox can show **Stopped** for the background script while it is idle. The watcher runs in the Twitch page and sends a message when the break starts or ends.

The add-on runs locally. It makes no network requests, collects no browsing history, and leaves Twitch’s ad delivery and video controls alone. The content script is limited to `https://www.twitch.tv/*`. The [tester](tester/) gets temporary access to the active tab when clicked.

## Troubleshooting

If the test reports **No mute detected**, check the add-on’s site access and refresh the stream. If the tab stays muted after the break or after removing the extension, click the tab’s speaker icon.

[Report a problem](https://github.com/freyfromearth/ad-be-silent/issues) with your Firefox version, whether the five-second test passed, and what you saw in the player. Please leave out private account details.

## Development

There is no build step. The [download files](downloads/) contain the contents of [addon/](addon/) and [tester/](tester/) respectively, each with its manifest at the ZIP root.

Run `node --test tests/*.test.cjs` with Node.js 22 or newer for offline simulations. Run `python3 tests/verify.py` to check the packaged files against the source. Both checks use only standard libraries.

Independent project. No affiliation with Twitch or Mozilla.
