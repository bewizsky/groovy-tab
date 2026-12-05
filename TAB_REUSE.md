# Reuse open tabs

Groovy Tab looks for the exact destination when opening a regular web link or a search with an explicit engine. It switches to the matching tab, bringing its window forward where possible. Otherwise it opens one new tab. Different paths, query parameters and page sections count as different destinations. Ctrl/Cmd/Shift clicks, middle clicks, downloads and explicit floating windows retain their normal behavior.

Chrome's optional Tabs permission is used only if already granted. Without it, links still open normally and no surprise permission prompt appears. To enable reuse, open Tab Workbench and choose **Load tabs**. Matches stay in the current browsing profile's normal or incognito context, and the checks don't save your tabs or send them anywhere. Restoring a saved set skips tabs already open.

Chrome's **Browser default** search option is handed directly to Chrome; it doesn't supply the destination URL before opening. Pick Google or another explicit engine to enable matching for searches.
