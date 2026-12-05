# Facebook Page posts inside Groovy Tab

This private build reads a Page you manage. It does not load your Facebook Home feed, friends' posts, groups or inbox into the widget, and it does not post, react, or follow anyone.

1. In [Meta's Graph API Explorer](https://developers.facebook.com/tools/explorer/), select your own Meta app. Choose a Page access token for a Page you manage, with Page read access (`pages_read_engagement`). Your Meta app and account must be authorized for that Page. If Meta denies access, check the Page role and app permissions in Meta first.
2. In Groovy Tab, add Facebook and choose **Page posts**. Enter the numeric Page ID and paste the Page token into the masked field. Do not share the token in chat or paste it into a board note.
3. Select **Connect Page and load posts**, then allow the browser to contact `graph.facebook.com`. Eligible posts display inside the widget. **Refresh Page posts** reads them again. **Disconnect** clears the token and posts from the widget. Reloading the tab also clears them.

The widget sends a limited GET request to Meta's [published posts endpoint](https://developers.facebook.com/docs/graph-api/reference/page/published_posts/). It sends the token only to that host as an Authorization header and doesn't save credentials or post contents to the board. The old Page preview and optional external shortcuts remain separate. A commercial release would need its own Meta authorization setup and any required app review.
