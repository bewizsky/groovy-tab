# YouTube inside Groovy Tab

The YouTube widget has three views:

- **Uploads:** Enter a channel handle, URL or channel ID to load its recent public uploads. No key needed.
- **Search:** In Google Cloud, enable [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com). Paste a Data API key into the widget, run a search, and open results from the list. The key stays in memory only. Search uses project quota. Use a project key restricted to YouTube Data API v3, and do not share it in chat.
- **Analytics:** Select **YouTube setup**, enable the YouTube Data API v3 and YouTube Analytics API in your Google Cloud project, add the indicated read-only scopes, and use the public OAuth client ID registered to this extension's ID. If you've already configured Drive or Calendar, use the same Chrome Extension OAuth client. The generated manifest preserves existing permissions. Back up and replace the manifest in the same extension folder, reload, then connect and choose an owned channel.

Analytics shows views, watch hours and net subscribers over 7, 28 or 90 days. YouTube reports may lag; use the latest reporting date shown. Nothing posts to YouTube. Analytics reads use explicit connect/refresh actions; no background polling. Groovy Tab does not store the report or OAuth token in your boards.

Official references: [YouTube Data API video search](https://developers.google.com/youtube/data/reference/rest/v3/search/list), [YouTube Analytics queries](https://developers.google.com/youtube/analytics/reference/reports/query), and [Chrome extension OAuth](https://developer.chrome.com/docs/extensions/how-to/integrate/oauth).
