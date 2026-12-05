# Groovy Tab 3.4.1

## Full-page canvas

Search, individual favorites, AI Chat, Tab workbench, and Tasks are movable. Drag the Search bar’s magnifier or blank edge, drag favorite icons directly, and drag other nodes by their titles. A regular click still opens a favorite. eBay Shopping is on the main canvas by default. Pan with an empty-space drag and zoom with the wheel or toolbar. **Fit all** brings the whole board back into view. Right-click empty space and choose **Select all widgets**, or use **Ctrl+A / Cmd+A** outside a text field. To select a group, use **Box select** or hold **Shift** and draw a rectangle on empty space. Drag any selected title to move the group without changing its spacing. Box Select returns to normal after one gesture; right-click, Escape, or Cancel exits it sooner. **Esc** clears selection when you are not in Box Select. Use **Arrange** to resize a node from its lower-right corner. Node positions and resized dimensions are local to each board.

Drop a PNG, JPEG, WebP, GIF (up to 785 KB), or safe local Groovy widget JSON. A file becomes a node at the pointer position; it isn't uploaded. Large raster files can be resized before import. A widget file looks like this:

```json
{"title":"Focus","layout":"Text","sample":{"value":"One thing at a time"}}
```

Text, Metric and List are supported. An optional path selects the only key in the sample. Arbitrary workflows, URLs, and scripts are not imported.

In **Add widget**, add a **Data display**. Click the output port on a weather or JSON node and the input port on the display. It receives the source value locally, and a wire marks the connection. It does not cause network requests; live sources still need a manual refresh. Wiring other sources or AI is not implemented.

The canvas is inspired by ComfyUI's LiteGraph workflow. This extension uses its own rendering layer to keep the widgets interactive. Space Grotesk is bundled locally with its SIL Open Font License in extension/fonts/.

## Conversation window

The movable AI Chat node opens to a conversation, not an API form. The model selector opens settings, the top-right pencil starts a new chat, and the menu holds offline commands, Dot Handoff, and up to eight earlier chats from this tab. Starting a fresh chat does not send anything. Suggested prompts fill the composer without sending. Enter sends, Shift+Enter adds a line. Light and dark match the canvas theme. No remote UI assets or embedded ChatGPT session. Chats and credentials stay in tab memory and clear when the tab closes, changes board, or (history) changes provider/key.

## Right side rail and one-time setup

The floating right-side toolbar groups Boards, Add Widget, Arrange, Lock, Tabs, Recents, Favorites, Site Gallery, Widget Permissions, Settings, and separate canvas controls. Primary widget actions use visible button styling. Search and favorites remain frameless and movable.

On first open after installing or updating, choose which integrations to enable. The extension requests the selected permissions together and Chrome retains granted permissions. Private Google sign-in, revoked approvals, and custom sites still need their own requests. Use the Widget Permissions icon to reopen setup. No browser history or tab data goes to the AI provider automatically.

In Tab Workbench, load tabs and choose **Suggest groups** to sort locally or **Group with AI** to review the hostnames (and optional page titles) to share with the AI Chat model. Then review the proposed groups and apply them inside Workbench. This never closes, rearranges, or moves browser tabs.

For private Drive file lists, register a Google **Chrome extension** OAuth client for the exact extension ID, enable the Drive API and configure its OAuth consent screen. The file listing uses the restricted read-only metadata scope. For public release, follow Google's verification requirements. From the source directory run `node scripts/configure-drive-oauth.cjs <client-id>` to configure the unpacked test build. No client secret belongs in the extension. Reload; open the Google Drive widget and choose **Connect Google Drive**. The shipped ZIP intentionally has no developer OAuth credentials and does not pretend to show private files until configured. References: https://developer.chrome.com/docs/extensions/how-to/integrate/oauth and https://developers.google.com/workspace/drive/api/guides/api-specific-auth .

## Weather, sticky notes and node colors

**City Weather** is the single weather widget. Once you choose a city and grant Open-Meteo access, it loads that city's public conditions and automatically refreshes when the cache is older than 15 minutes. Artwork and gradients match the weather. Before setup, the labeled preview is not a live reading. A short local cache stores only public weather data and helps the widget survive layout changes and reloads. Old Weather Readout instances are retired on upgrade; generic Data displays and wiring stay available.

**Configure → Node colors** controls the shared tint, default surface opacity (76%), and per-widget color overrides for this board. Scratchpad keeps yellow paper irrespective of those tints.

## Service nodes

Add Gmail, Google Drive, YouTube feed, Facebook and Shopping from **Add widget**. Gmail prepares a draft but sends nothing; the final Send remains in Gmail. Private Drive files are listed within the node only after the developer OAuth setup above; without that setup, the widget opens Google's own site. YouTube can read public uploads after the user requests a feed refresh and grants its existing origin permission. Facebook keeps personal account actions on Facebook and offers an opt-in preview of eligible public Pages. The Shopping node searches eBay. It does not carry tracking parameters or create an EPN application. This release adds no permissions.

## Install and verify

Extract Groovy-Tab-3.4.1.zip. In Chrome, open chrome://extensions, enable Developer mode, and use Load unpacked on the folder containing manifest.json. For an update, back up and replace the files in the existing unpacked extension directory, then Reload. A different directory normally means a different extension identity and separate storage.

Build: npm ci, then npm run build. Test: npm test. The DOM harness loads the shipped bundle and tests full-canvas utilities, selection, group movement, safe file drops, wiring, persistence and layout locking. Real desktop Chrome should also be checked before publishing.

This local build retains the separate, labeled Amazon affiliate widget from earlier builds. The new Shopping node is untagged. Strip the legacy widget before any Web Store submission or obtain the relevant approvals.

### Quick Links
Enable **Most visited sites** from Quick Links or Widget Permissions. Groovy reads Chrome’s built-in most-visited ranking, not full browser history. It omits Favorites and strips page paths, queries, fragments and page titles. The list is not saved by Groovy or sent to any provider; icons are local. Right-click an empty area of an unlocked canvas, then choose **Add shortcut** to place one there. Existing manually entered Quick Links remain under **Saved links**.

### 3.4.10 starter desktop
- Fresh installs open with a fit-to-screen board, a larger clock, tall Calendar, and wide AI Chat. Existing board positions, widget dimensions, and colors are preserved.
- The first 16 shortcuts use Chrome's most-visited order when you allow it, with popular defaults filling vacant slots. To apply a new order to edited favorites, use **Edit favorites → Use most visited → Save pins**. Full URLs, private page titles, and query strings from Chrome's most-visited list are not used.
- Rail menus slide out with the same transparency setting as widgets. Drag a catalog entry out of **Site gallery** to place a desktop shortcut where you drop it. Clicking still pins the site; Lock Layout blocks canvas drops.

### 3.4.11 service nodes
- **Canvas:** Right-click an empty spot → **Add widget** to place one there. Use **Add shortcut** for website icons. Layout lock still applies.
- **Facebook:** Tabs for feeds and account destinations, public Page previews you explicitly load, and searchable links saved on this device. Groovy Tab does not read a personal feed, notifications, or messages. The Page preview uses [Meta's Page Plugin](https://developers.facebook.com/docs/plugins/page-plugin/); Meta or browser settings can block the embed. Inspired by [Social Fixer](https://socialfixer.com/features.html).
- **Social Feed:** Combine public YouTube, Bluesky, and RSS/Atom sources; view Latest, Unread, or Saved. Inspired by [New Tab Feed Reader](https://chromewebstore.google.com/detail/new-tab-feed-reader/knlpbkchghnfbkkheldhpkhbkaclocjh). Private feeds stay on their original sites.
- **Drive:** Browse folders, search, and switch between Recent and Starred in an OAuth-configured build. Stock installations can pin file or folder links locally. The OAuth client is configured by the extension developer, and users grant read-only file metadata access through Google. No AI key is involved. See [DRIVE_WIDGET.md](../DRIVE_WIDGET.md). Inspired by [Drive Menu](https://chromewebstore.google.com/detail/drive-menu-for-google-dri/ihhdlfjkladefdgigdapchjfdinkogoh).
- **YouTube Feed:** The dedicated node loads recent public uploads in place, with a compact list inspired by [PocketTube](https://chromewebstore.google.com/detail/pockettube-youtube-subscr/kdmnjgijlmjgmimahnillepgcgeemffb).
- **Google styling:** Gmail, Drive, Calendar, and YouTube share Google accents, while custom node styles and board opacity still apply.
- **Shopping:** Ordinary eBay searches stay untagged. [EPN written approval](https://partnernetwork.ebay.com/page/software-applications-and-downloadable-tools) and a direct, disclosed shopper benefit under [Chrome’s affiliate policy](https://developer.chrome.com/docs/webstore/program-policies/affiliate-ads) are required before adding referral tracking.

The local test build additionally starts new boards with the compact Amazon widget. Existing boards are not changed; add it from the widget library. The Amazon tag is applied only when the user explicitly submits a search, with the disclosure shown. This is not a publishable Amazon integration; remove the tagged widget before distributing through the Chrome Web Store.
The eBay storefront uses eBay-inspired blue, white, red, yellow, and green accents. It still opens ordinary, untagged eBay searches.

### 3.4.12 storefront and Daily Focus styling
- eBay uses a light storefront, four-color border and a blue Search action. “Affiliate tracking: coming soon” is a status label only. Searches remain untagged.
- Daily Focus uses teal glass, a warm gold border, an italic editorial quote, a translucent challenge panel and reduced-motion-aware light flecks. The content and completion still work locally.

### 3.4.13 illustrated weather and notepads
- City Weather picks a local scene from the reported condition: sunlit coast, clear night, partly cloudy, overcast, blossom drizzle, wet glass, amber wind, fog, alpine snow, freezing rain, or thunderstorms. The style picker lets you preview scenes without changing readings or making a request.
- Existing weather stats and the forecast stay in place. The compact chart uses [Open-Meteo hourly cloud cover](https://open-meteo.com/en/docs) once loaded; the default sample chart and unavailable state are labeled.
- Scratchpads have ruled paper, a curled corner and a local multicolor pushpin. Each pad can still change color and opacity. This keeps current board layouts and note text.

### 3.4.14 left dock motion
The left dock eases in and slides away when it auto-hides. Expanded widgets make a smaller, softer slide of their own. Hover, keyboard focus and the pin toggle still control it, and Reduced Motion turns off the transitions.

### 3.4.15 Facebook hub
Facebook gets a deep blue glass skin, clearly marked tabs and actions, a Facebook search shortcut, and up to eight locally saved Pages. Its opt-in public Page preview can display Timeline or Events. Private account features stay on Facebook; nothing loads until you ask.

### 3.4.16 Scratchpad and Google Keep
Use the yellow Keep button in the Scratchpad header. **Copy scratchpad text** copies it to your clipboard; open Google Keep to paste it into a note. Paste a Keep note address into **Link an existing Keep note** to reopen the same note later. Notes still work and save locally. There is no automatic sync: Google's [Keep API](https://developers.google.com/workspace/keep/api/guides) is designed for enterprise administrator use.

### 3.4.17 first-use weather and larger Scratchpads
- If no city has been saved, City Weather uses an approved location to select the nearest city from Groovy Tab's built-in list. You can always pick a city manually. A manual choice wins even if a location lookup is still running. Saved cities are never replaced.
- The feature adds Chrome's built-in location permission. Groovy Tab does not retain or send your device coordinates; it ranks the cities locally and stores the selected city only. If access is unavailable, use the city dropdown.
- Fresh starter boards and newly added Scratchpads use a larger default footprint. Your existing Scratchpads keep their sizes, contents, and Keep links.

### 3.4.18 webpages on the canvas and public API widgets
- Right-click a shortcut and choose **Open in a movable node**. You can also use **Add widget → Web page**. Resize, drag, show, hide or reload the page in its widget. This is an isolated signed-out preview for public HTTPS pages and doesn’t reload automatically when you reopen the board. Sites can prevent embedding; **Open in tab** is always available.
- **Add widget → API widgets** offers keyless examples: the latest stable ComfyUI release, Hacker News top stories, and recent USGS earthquakes. The widget only contacts the selected provider when you click Load or Refresh. Use the existing **Build custom widget** flow for another public JSON endpoint and its fields.
- References: [Chrome extension API requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests), [website embedding restrictions](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors), and [isolated iframe mode](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/IFrame_credentialless).

### 3.4.20 Crypto Watchlist
Click a coin row or **Price card** for a compact USD quote and chart pop-up. Opening or closing it never changes the widget’s size or location. **Refresh prices** loads Kraken spot quotes; **Load charts** loads hourly history across a watchlist, and **Load coin chart** loads just the coin in the pop-up. Approximate 24-hour change and estimated Kraken-only volume appear when data is available. No trading or API key required.

For Google Search, a movable native search card replaces the broken Google homepage frame. Search results and known Google sign-in services open in regular Chrome tabs. Other public HTTPS sites can still run isolated movable previews if they permit embedding.

The Local time widget defaults to both analog and digital, and keeps an explicit saved style. **Add widget → Box Breathing** opens a local breathing timer: inhale, hold, exhale and hold, four seconds each, with pause, reset and reduced-motion support.

**Canvas controls → Avoid overlap on drop** enables assisted movement on this board. It keeps node sizes and group spacing intact. Turn it off or hold Alt for freeform dragging, or use **Undo assisted move** to restore the last assisted move.

### 3.4.21 Shortcut actions and Smart Placement
Right-click a shortcut (or focus it and press Shift+F10) for **Open in a movable node** or **Shortcut settings**. A web node starts as a launcher, not an automatically loaded frame. Choose **Open in Chrome** for the full site with its normal sign-in; **Try embedded preview** is optional and works only on sites that allow embedding.

Choose **Arrange → Smart placement: On**. Drag a widget into another and the dashed outline previews its suggested spot before you release. Turn it off for freeform, hold Alt for a single freeform drop, or use **Undo move**.

### 3.4.22 Website windows and widget settings
Public HTTPS website nodes offer **Open in floating window** in supported, regular Chrome profiles. This opens the real website in its own movable browser window, not inside the node or through a proxy, and uses normal browser sign-in. **Open in Chrome** is still available. The optional signed-out preview still requires the site to allow embedding.

Widget settings actions now share a compact icon bar with tooltips and accessible labels. The remove icon remains separate and requires confirmation.

### 3.4.23 Match colors to background
In **Configure → Background**, turn on **Match colors to background**. The dashboard borrows a palette from the active preset or a photo sampled locally. It updates the common surfaces, controls and automatic widgets as the wallpaper changes, while preserving explicitly styled widgets, site logos, and the saved theme. Turn it off to go back to your original colors. Matching needs no AI key and does not upload images.

### 3.4.24 Canvas and settings polish
- Scroll bars inherit the active wallpaper palette or each widget's chosen tint. Close buttons have a red glow and a short press animation; system Reduced Motion keeps them still. A website node has its own close button.
- Widget Settings asks to save or discard edited fields when you close it. Close without changes stays quiet.
- In **Arrange** turn on **Smart placement → Make room**. The dashed outlines show where overlapping neighbors will go before you release; widget sizes stay unchanged. Alt keeps a drop freeform.
- **Delete** removes selected saved widgets, and **Ctrl+Z** (or **Cmd+Z** on Mac) restores the most recent move or deletion during the current new-tab session. Typing fields keep normal text undo; locked layouts and built-in virtual panels are protected.
- The default AI Chat is slightly wider and taller. Manually sized chat nodes keep their dimensions.
- If Quick Links has no sites left after excluding Favorites, **Find more visited sites** can optionally use local Chrome history to rank other origins. It does not save the search results, page paths, or titles. You can turn off the extra source from the same tile.

### 3.4.25 Glass Tasks and Paper Planner
Tasks supports quick add, completion progress, Today/Later/Important/All views and per-task menus, inspired by TickTick's desktop browser extension. The **⋯ → Paper Planner** view uses the same local list, with ruled paper, square checkboxes, date pages, and stamps. Tasks added from a paper page are planned for that date. **⋯ → Glass Tasks** returns to the translucent dashboard style, without changing tasks or scheduled browser reminders. Task text remains local, and reminders still need no AI setup.

### 3.4.26 Engine-styled search
The main search pill updates its engine mark, glow, and placeholder when you use the **Engine** dropdown. New users start with Google; existing selections and the explicit **Browser default** option continue to work. Changing engines does not send a search. Use Enter or the magnifying-glass button.

### 3.4.27 Search and Tasks redesign
- The Search pill is now a quieter glass surface. Click the left provider chip to change engines; the magnifier on the right submits. Google is the default when a choice has not been saved. Provider colors are limited to small accents.
- The search field fills its saved width and height. Its lower-right resize grip remains attached and has a larger target; you can also focus it and use the arrow keys. Lock Layout still disables resizing.
- Tasks uses one glass or paper surface, one movable header, a live completion ring, full-width rows, and quick add and filters at the bottom. Paper Planner shares the existing tasks and reminders. Fresh boards give the card more height; a saved layout is not reset.

### 3.4.28 Drive setup and optional moves
Open the Drive node's **Settings** to see the installed extension ID, Google Cloud setup steps, and a local manifest download. Complete the client setup once, replace only the manifest in the same unpacked folder, reload, and choose **Connect Google Drive**. Read-only browsing remains the default. See [DRIVE_WIDGET.md](../DRIVE_WIDGET.md) for optional owner-only single-file moves within My Drive.

### AI Chat Hub

See [AI Chat Hub](../AI_CHAT_HUB.md) for the provider dropdown, API key setup, and temporary canvas maximize.

### Feeds & Live Data

Pick a preset and press **Load data**. The original three sources are live JSON APIs (ComfyUI releases, Hacker News, and USGS). The adjacent RSS/Atom group includes BBC News, The Verge, NASA, and arXiv AI. To add your own public feed, use **Social Feed → Manage sources → Public RSS / Atom feed**. A 429 means a source asked the widget to slow down; it waits for that source's retry window and keeps the last results visible.

### Community widgets

Build and share a portable widget with the [community widget tutorial](../COMMUNITY_WIDGETS.md). Preparing a draft does not post it to a catalog.
