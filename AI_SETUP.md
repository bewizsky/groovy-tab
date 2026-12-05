# AI setup

Pick one provider and paste the key in **AI Chat → Chat menu → Model settings**. Keep **Remember key on this browser** selected, then choose **Use provider**. A saved key and model are picked up automatically on new tabs and after Chrome restarts. The first-run setup offers the same choice.

Keys are held in this device's Chrome extension storage, not Chrome Sync or board exports. Groovy Tab doesn't provide its own encryption or a key vault, so only save a key on a profile and device you trust. Use a limited or project-specific key when you can. With Remember unchecked, the key is held only in the current tab. Choosing **Disconnect** removes the saved key. Incognito doesn't restore or remember keys from the regular profile.

Setup and restore don't call the model. Chrome's optional provider origin permission is separate; if revoked, Chrome may ask the next time you send.

Claude is also available through a personal Anthropic API key and a selectable model ID. Chat and text workflows work with Claude, including supported local image inputs for analysis; image generation still uses Gemini. OpenAI, Grok and Claude API charges are separate from chat subscriptions. Setup does not test the key or send a prompt.
