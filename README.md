<p align="center"><img src="extension/groovy-mark-128.png" width="92" alt="Groovy Tab logo"></p>

<h1 align="center">Groovy Tab</h1>
<p align="center"><strong>Your Chrome new tab, rebuilt as a movable workspace.</strong><br>Shortcuts, tasks, notes, browser tools, and optional AI workflows on one board.</p>

<p align="center"><img src="docs/images/daily-desk.jpg" width="880" alt="Groovy Tab Daily Desk with a clock, shortcuts, planner, and widgets"></p>

> **Current snapshot: 0.3.4.61.** Install it locally as an unpacked Chrome extension. It is not published on the Chrome Web Store. Screenshots use demo data and some show earlier builds; button placement may differ slightly.

[Install](#install) · [First five minutes](#first-five-minutes) · [Widget guide](#widget-guide) · [AI and workflows](#ai-and-workflows) · [Build a widget](#build-a-widget) · [Developer setup](#developer-setup) · [Troubleshooting](#troubleshooting)

## Install

1. Download and extract the **install ZIP** if you have it. If you downloaded this repository instead, use the included `extension/` folder.
2. Open `chrome://extensions` in desktop Chrome and turn on **Developer mode**.
3. Select **Load unpacked** and choose the directory containing `manifest.json`. Do not select the ZIP or the repository root.
4. Open a new tab. Check for version **0.3.4.61** on the extension card if the page looks unchanged. If another extension replaces the new tab, disable that override if you want Groovy Tab to be the active one.
5. Setup needs only one provider key if you want AI, and you can skip AI altogether. Enable only the optional Chrome integrations you plan to use.

**Updating without losing your board:** Export or back up your layout first. Replace the files in the **same** unpacked directory and click **Reload** on Groovy Tab's extension card. Loading from a different location can create a separate extension identity and storage. If you've configured Google OAuth, preserve the local manifest configuration and merge it with the updated manifest rather than overwriting your client or dropping new permissions. Never commit your local setup or credentials.

## First five minutes

1. Start on **Daily Desk**. The search field defaults to Google unless you've saved another engine. The engine menu also supports Chrome's browser-default search.
2. Unlock the canvas to arrange things. Drag a widget by its header and resize from the corner. Drag empty space to pan. **Fit all** brings your layout back into frame.
3. Open **Add widget** to browse by category or search the catalog. Right-click empty canvas to add a widget or shortcut at that spot. You can also drag a site out of **Site Gallery**.
4. Use **Daily Desk**, **Connected Apps**, and **Tools** to jump between sections. Dock a widget on the left to keep it handy; drag it back to the board to undock it.
5. To keep neighbors clear, turn on **Smart placement** in **Arrange**. The preview shows where widgets will land. Hold **Alt** for a freeform drop. **Ctrl/Cmd+Z** can undo the latest supported layout change; it does not undo work in external tabs.

### Shortcuts, search, and personal style

Right-click a shortcut to choose **Open in a movable node** or edit that shortcut. The movable preview is for compatible public HTTPS pages; a floating Chrome window opens the full site using normal browser sign-in. If a site doesn't allow embeds, use **Open in Chrome** instead. With tab access enabled, Groovy can switch to an existing tab for an exact URL match. Browser-default search is an exception because Chrome does not expose its destination ahead of time. See [tab reuse](TAB_REUSE.md).

In **Configure**, change backgrounds, opacity, and node colors. **Match colors to background** is optional; it samples eligible images on-device and leaves explicitly styled nodes alone. Toggle it off to restore your original palette. Make layout experiments on a separate board or export a backup first.

## Widget guide

| Area | What to try |
|---|---|
| **Paper Planner / Tasks** | Open a dated page, quick-add a task, set a due date or reminder, and mark items complete. Glass Tasks and Paper Planner are two views of the same tasks. They work without an AI key. |
| **Calendar** | Start with local schedule blocks and reminders. Use a date range for recurring plans and preview the proposed blocks before saving. See [calendar setup](CALENDAR.md) for optional Google integration. |
| **Scratchpad / Daily Focus** | Write a local note or read the daily quote and challenge. Scratchpad can show workflow results separately from what you type. Use its Keep button to copy text or link an existing note; it is not automatic sync. |
| **Weather / Local Time** | Pick a city and enable weather access. If no city is saved, Groovy can suggest the closest supported city with location access. Preview artwork without changing readings. Set Local Time to digital, analog, or both. |
| **Favorites / Quick Links** | Favorites are pinned. Quick Links shows frequently visited sites outside Favorites if you grant access. If the list is empty, use **Find more visited sites** to opt into a local Chrome history lookup. |
| **Tab Workbench / Tab Recycle Bin** | Load open tabs, find and group research, and review stale tabs before closing them. The bin defaults to 24 hours since last use, with an adjustable cutoff. Reopening a page does not recover unsaved form edits. [Bin details](TAB_RECYCLE_BIN.md) |
| **YouTube** | Enter a channel to see public uploads. Search and owner analytics have separate setup requirements. Public uploads can be sent from the widget to AI after review; video playback opens on YouTube. [Setup and limits](YOUTUBE_WIDGET.md) |
| **Gmail / Drive** | Gmail can prepare a draft with a recipient you specify; it never sends for you. Drive can browse files when configured with Google's OAuth, and file moves are optional and separately reviewed. [Drive setup](DRIVE_WIDGET.md) |
| **Facebook / X Desk / Social Feed** | View eligible Page content, preview public X posts, or combine supported public sources. These widgets don't replace private account feeds. [Facebook setup](FACEBOOK_PAGE_FEED.md) |
| **Feeds & Live Data** | Try ComfyUI releases, Hacker News, and USGS JSON presets, or BBC, The Verge, NASA, and arXiv AI feeds. HTTP 429 means the source is rate-limiting; the widget keeps its last results and waits for the retry window. |
| **Crypto / Shopping** | See public Kraken quotes and open a coin's price card. Shopping tools open a retailer search, not checkout. The shipped eBay search does not append a referral ID. |
| **Studio / Clip Inbox / Web Excerpt** | Edit graphics, collect clips, or paste a selected excerpt. None sends data to a model on its own. [Studio guide](GROOVY_STUDIO.md) |
| **Breaks and games** | Try Box Breathing, Stopwatch, Dice, Tarot, Tic-Tac-Toe, Neon Echo, or the XKCD widget. Tarot is for reflection, not prediction. XKCD fetches public strips after access is enabled. |

## AI and workflows

![Maximized AI Chat with its model picker](docs/images/ai-chat-hub.png)

### Choose a provider

Open **AI Chat → Model settings**. Choose OpenAI, Claude, Gemini, Grok (xAI), Groq, or an eligible custom OpenAI-compatible endpoint. Enter the selected provider's key, choose **Use provider**, and remember it on this browser only if you want persistence. You do not need an account or a key for every provider. Setup does not send a prompt; testing the connection or running a workflow can consume provider quota. **Disconnect** removes that provider's remembered key. [Detailed AI setup](AI_SETUP.md) · [AI Chat Hub](AI_CHAT_HUB.md)

**Grok and Groq are different services.** On a Gemini text rate limit, Groovy can offer to switch to Groq, but you choose whether to resend. The fallback does not generate images. Change providers in Chat without sending the conversation to the new provider.

### Your first workflow: browser research to a daily plan

1. Add **Tab Workbench**, **AI Chat**, and **Paper Planner**. Load tabs and grant Chrome tab access if prompted.
2. Open **Workflow Mode**. Drag the Workbench output to Chat's input, and Chat's output to Planner's input.
3. Ask: *“I have 45 minutes. Turn this research into three tasks, with one next step each.”*
4. Inspect the inputs and remove anything private. Press **Run**. Wiring alone never sends anything.
5. Select the tasks you want and add them to the planner. A workflow run is not permission to modify browser tabs or save a draft without the app's review controls.

Green ports are direct matches. Blue can pass data through. Dimmed ports explain why they won't connect. Drop a new wire onto empty space for compatible widget suggestions. **Console** shows the run phase or error without recording prompts, keys, or screenshots. Use a **Review Gate** where you want to pause and review the exact inputs or proposed results.

![Review Gate inspect-and-approve step in a demo workflow](docs/images/feature-3.4.57-input-gate.jpg)

### Other workflows worth trying

- **YouTube → AI Chat:** Load your current public uploads list and ask for ideas that don't repeat it. The model gets the displayed list, not the actual videos.
- **Weather → Scratchpad → AI Chat:** Add a shoot note to the pad, then ask when to film. The model gets the selected weather data and your note when you run.
- **Planner → Scratchpad → Chat → Gmail:** Draft a status email using reviewed inputs. Specify the recipient yourself, review the To, Subject, and Message, then send manually in Gmail if you want.
- **Clip Inbox → AI Chat → Scratchpad:** Select the screenshots and notes you want to share. A compatible Gemini image workflow can return text and an image into linked results without replacing the original pad.

See [Workflow Mode](WORKFLOW_MODE.md) for exact inputs, Review Gates, replay, image limits, and tab actions. See [Console demo](docs/images/feature-3.4.57-error-console.jpg) for the run-error view. This build uses its own implementation of a ComfyUI-inspired canvas; it does **not** import or execute ComfyUI workflow graphs or launch Kaggle.

## Boards and workflow workspaces

- Open **Boards** to create a **Blank board** or a board with the **Daily Desk** layout.
- Open **Workflows** to create a separate workflow canvas, reopen saved workflows, or use a starter for research tabs, project notes, or an article brief. Each starter places the widgets and connects a review step before its output.
- On a workflow canvas, use **More options → Save workflow instruction** to keep your prompt with the board. Connect an AI provider and review the input list before clicking **Run**.
- New installations open **Daily Desk**. New tabs later open the last active board at its saved pan and zoom, with Workflow Mode restored if it was open.

## Build a widget

**Launch checklist** reads a list from JSON and shows the same list on a linked **Data display** card. Start with [the importable example](examples/launch-checklist.json) or build it yourself below.

![Launch checklist example showing the JSON field, the widget output, and the connected Data display](docs/images/launch-checklist-widget.png)

### Map the JSON input

1. Open **Add widget → Build original**. Enter **Launch checklist** as the title and choose **List** as the template.
2. Paste the following into **Sample JSON for offline preview**.

   ```json
   {
     "launch": {
       "tasks": [
         "Test the Chrome install",
         "Capture a demo screenshot",
         "Review the setup guide"
       ]
     }
   }
   ```

3. Enter `launch.tasks` in **Field path**. Each dot goes one level deeper in the JSON. The preview should show one bullet per item. Click **Save widget**.

| Template | Example field path | What the widget shows |
| --- | --- | --- |
| **List** | `launch.tasks` | One bullet per item in the array |
| **Metric** | `build.openIssues` for `{"build":{"openIssues":3}}` | `3` as a large value |
| **Text** | `build.status` for `{"build":{"status":"Ready to review"}}` | `Ready to review` |

To use a live JSON response, open **Connect a JSON endpoint**, enter a public HTTPS endpoint that returns the same fields, and choose **Preview endpoint**. Review the host permission before granting it. After saving, use **Refresh data** on the widget to load the latest response.

### Connect the output

1. Unlock the board and add or locate a **Data display** widget.
2. Click **Launch checklist**’s right-hand output dot, then click **Data display**’s left-hand input dot.
3. The Data display shows the mapped checklist. With a live endpoint, refreshing the source widget updates the linked display.

The custom widget has one output, the value selected by **Field path** and formatted by the template. For a second field from the same JSON, create another widget with a different path. In **Workflow Mode**, you can connect a custom widget to **AI Chat** and review its formatted text before running the workflow.

### Import or share the widget

Download [launch-checklist.json](examples/launch-checklist.json) and drop it onto an unlocked board. That portable file uses `path: "value"` and stores the selected array under `sample.value`.

To export your own widget, open **Prepare a community submission → Preview submission JSON → Download widget JSON**. The export flattens a nested path such as `launch.tasks` into `sample.value` and leaves endpoint settings on your board. Review the exported sample before sharing it. See [community widget authoring](COMMUNITY_WIDGETS.md) for more details.

## Developer setup

Use a current Node.js release supported by the locked Vite version and npm.

```sh
npm ci
npm run build
npm test
```

- `src/`: interface, widget behavior, and workflow code.
- `extension/`: Chrome Manifest V3 package and generated bundle. This is the unpacked folder to load.
- `docs/images/`: demo screenshots used throughout the documentation.
- `tests/`: feature-focused test harnesses. API tests use simulated responses; passing them does not verify live account access or billing.
- `scripts/`: developer utilities for Google OAuth setup and site catalog generation.

After building, reload the unpacked extension. Manually check a fresh Chrome profile, an existing board, and any real integration you intend to release. Keep local credentials, private board exports, and browser data out of Git. External asset notices are in [THIRD-PARTY-NOTICES.txt](extension/THIRD-PARTY-NOTICES.txt).

## Troubleshooting

- **Old interface after update:** Confirm the version and that you replaced the files in the existing unpacked directory. Click **Reload**, then open a fresh tab.
- **Blank Quick Links:** Grant the optional most-visited access. Favorites are excluded on purpose; use **Find more visited sites** if no alternatives remain.
- **No weather / feed results:** Load the widget once and check its site permission. Wait out a 429 rather than repeatedly refreshing.
- **Drive OAuth missing:** The stock build ships without developer OAuth credentials. Follow [Drive setup](DRIVE_WIDGET.md) for the installed extension ID.
- **Website refused to connect:** Some sites block embedded frames. Use the Chrome tab or window option; Groovy doesn't bypass the restriction.
- **Workflow error:** Check the red node and Console, review compatibility and approved inputs, and verify the provider supports the workflow's requested output before retrying.
- **Lost board after moving the folder:** Chrome can treat the extension as a new install. Reopen the previous unpacked folder or restore your saved board export.

## Project status

Created by **B-Wiz**, with Dot helping iterate on the design and implementation. This snapshot documents what is built, not a promise of a live marketplace, Chrome Web Store listing, or ComfyUI/Kaggle execution. See [earlier release notes](docs/RELEASE-NOTES-3.4.1-3.4.28.md) for how the canvas and widgets evolved.

## eBay affiliate disclosure

We may earn a commission from qualifying purchases through eBay affiliate links when those links are enabled. The current version does not add an eBay referral tag.

## License

Groovy Tab’s original source code in this repository is licensed under the GNU General Public License, version 3 only ([GPL-3.0-only](LICENSE)).

Third-party code and assets are not relicensed. See the [bundled dependency notices](extension/THIRD-PARTY-NOTICES.txt), [Space Grotesk font license](extension/fonts/SpaceGrotesk-OFL.txt), [Simple Icons notice](extension/site-icons/SIMPLE-ICONS-LICENSE.md), and [Yosemite wallpaper attribution](extension/wallpapers/Yosemite-ATTRIBUTION.txt). This software license does not grant rights to trademarks, logos, or artwork.
