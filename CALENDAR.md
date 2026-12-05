# Calendar node

**Planner + AI** works with no account by default. Pick a date and expand “Add a block or plan with AI” to enter local blocks. To draft a schedule, connect a model in AI Chat and enter a planning request in Calendar. Review the exact date and request before sending. The provider does not receive existing Calendar events or chat history. Check the returned blocks and explicitly add them. Blocks stay in local extension storage and never write to Google Calendar. API calls can incur your selected provider's normal fees. Use the planner without AI whenever you want.

**Google Calendar** opens the user's Google Calendar in a separate tab in the stock build. Live read-only display requires the app developer to:
1. Open the Google Cloud project for this Chrome extension and enable Google Calendar API.
2. Configure its OAuth consent, add eligible testers if appropriate, and register a Chrome extension OAuth client for this extension ID. Use the same public client ID used by other Google features, if already configured. An unpacked build with a registered ID may need its stable manifest key from the Chrome Web Store developer dashboard.
3. From the project root run `node scripts/configure-calendar-oauth.cjs <Chrome-extension-OAuth-client-ID>` after any Drive OAuth helper. The Calendar helper preserves existing scopes. Do not ship a secret. Review Google's OAuth verification requirements for your deployment.
4. Reload the extension, select **Google Calendar** in the node, and click **Connect & load**. Approve read-only access yourself. The node reads at most 30 events over 14 days from the user's primary calendar. It keeps the agenda in memory only and does not pass it to AI. **Clear view** clears the agenda on this page, not Google's OAuth grant; manage grants in the Google Account.

References: [Chrome OAuth manifest](https://developer.chrome.com/docs/extensions/reference/manifest/oauth2), [Calendar events list](https://developers.google.com/workspace/calendar/api/v3/reference/events/list), [Calendar authorization scopes](https://developers.google.com/workspace/calendar/api/auth).

### Plan across dates
In Planner, expand **Add a block or plan with AI** and choose **Plan dates**: one date, seven days, the selected month, next month, or a custom range of up to 62 days. Enter start/end as hours and minutes using the 24-hour format (for example, 07:30 and 08:00). **Repeat daily across range** works without AI. An AI request like “wake up every day of the month at 07:30” selects the displayed month and produces a dated draft; review the dates and click **Add draft to planner** to save it. Google Calendar remains a separate, read-only agenda and receives none of these local blocks.
