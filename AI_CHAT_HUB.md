# AI Chat Hub

Open **AI Chat** on the canvas. Its model dropdown lets you switch among OpenAI, Claude, Gemini, Grok, and a custom OpenAI-compatible endpoint. Each named provider uses its own key and model ID. You only need to configure the providers you want to use.

1. Open **Choose a model** and select a provider.
2. Enter its API key in **Model settings**. Review the provider's pricing and acknowledge billing where required. Optionally enable **Remember key on this browser** to keep that provider available on this Chrome profile.
3. Choose **Use provider**. No request is sent when setting up or switching. **Test connection** makes a real request; it can consume quota or credits.
4. Open the dropdown to switch. Switching starts a fresh conversation to avoid sending another provider's chat history. The active provider is also used for compatible Workflow Mode runs.
5. Press **Maximize AI Chat** in its header. Canvas widgets that would overlap move aside temporarily. Press **Restore AI Chat layout** or **Esc** outside a text field to return to the previous layout. No temporary positions are written to your board.

Keys aren't included in board exports. **Disconnect** in Model settings removes that provider's remembered key. Other configured providers remain available. Custom endpoints aren't added to the saved-provider list and have their own settings.

![AI Chat maximized with the provider picker open. The conversation is demo data.](docs/images/ai-chat-hub.png)

## Gemini rate limits and Groq

If a Gemini text request returns HTTP 429, Chat offers to connect **Groq** (with a Q), or switch to a Groq connection you already configured. The failed message stays in the composer and is not resent. Choose Send again to retry using Groq. In Workflow Mode, review the inputs and press Run again. Groq is used as a text fallback in this build, not for image creation or editing. Its free tier has separate limits, and a paid API plan can incur costs. See [Groq’s rate limits](https://console.groq.com/docs/rate-limits) and [Groq’s model catalog](https://console.groq.com/docs/models).
