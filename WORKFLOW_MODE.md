# Workflow Mode

Open **Workflow Mode** on the toolbar. Click a widget's purple output on its right edge, then AI Chat's input on its left edge. Wire as many as eight sources. Connecting nodes never sends anything.

- **Answer:** Wire a Scratchpad or Tab Workbench to AI Chat, enter an instruction, and press **Run**. The answer appears in Workflow Mode. Use **More options → Inspect inputs** to see what will be shared, or uncheck a source to leave it out.
- **Planner:** Connect AI Chat's output to Paper Planner. Running in Text mode now drafts tasks. Check the tasks you want, then add them. No tasks are saved and no tabs are moved just by running.
- **Images:** Set up Gemini in AI Chat, then switch Workflow Mode to **Image**. Type a description for a new image, or connect local Image nodes and ask for an edit. Gemini's image model is billed separately from free chat. Groovy sends only one request per click and never retries on its own. Download the full result, or add a local copy to the board and connect it for another edit. The original remains unchanged.
- **Project cards and replay:** The More options menu contains Idea remix, Web excerpt, and Save replay button. Replay opens the instruction and current sources; it never sends automatically.

Scratchpads, image files, pasted excerpts, tab titles and sanitized paths, local planner tasks, weather readings, clock time, and displayed custom data can be shared when their source is checked. Other widgets may share only their label or destination. Groovy Tab does not read signed-in webpages, emails, or Drive files for this workflow. Using Tab Workbench requires explicit tabs permission. Image inputs accept up to three local PNG, JPEG, or WebP images under 1 MiB each as encoded data. API keys are not saved into workflows.

## Dragging wires and chaining nodes

In Workflow Mode, drag from the right-hand output to the left-hand input. Click-to-connect also works. Grab a wire or its destination port and drop it onto another compatible input to reroute; drop it on empty canvas to disconnect. Escape or a canceled pointer leaves the existing wire alone. Outside Workflow Mode, ports show on hover or keyboard focus. The graph rejects data loops and caps inputs. AI output to Tab Workbench or Scratchpad is a terminal result, not a trigger for another run.

- **Planner → Scratchpad → AI Chat → Gmail:** The Scratchpad's **Linked text** section shows the upstream plan separately from your own note. Run sends both as separately listed inputs, controlled by their checkboxes. Gmail gets the subject and message and, if you explicitly enter one, a recipient. A filled drafter stays intact until you choose to replace it, and nothing is sent.
- **City Weather + Scratchpad → AI Chat:** Use the latest weather already loaded in the tile and a location or shoot note to work out when to film and what to pack. No location or forecast is fetched by connecting it.
- **Tab Workbench + Web excerpt → AI Chat → Paper Planner:** Turn checked browser research into tasks you can review before adding.

Most nodes can pass upstream context forward without changing their own settings; output actions are typed. AI Chat can target Paper Planner, Gmail, Scratchpad, or Tab Workbench, one destination at a time. Those are separate from account actions, direct sends, or reading signed-in webpages.

### Gmail recipients

When AI Chat is connected to Gmail, enter one complete email address in the workflow's **To** field or use a line such as `To: name@example.com` in the instruction. The recipient address does not need to be passed to the model: it drafts subject and message only. Groovy applies the address to the wired Gmail node. If that node already contains a different recipient or draft, choose **Use this draft** to replace it. Review the local draft before opening it in Gmail. Nothing is sent automatically.

## Live node examples

- **YouTube → AI Chat:** Load a public channel in Uploads. The workflow reads the displayed uploads (including the order and title filter), not the audio or full video. Try “Suggest three follow-up videos that don’t repeat what I already covered.”
- **Weather → Scratchpad → AI Chat:** City Weather sends its last displayed current observation. Expand Linked text in Scratchpad to see the JSON. The workflow receives both that JSON and your own typed note. Wired AI answers can also be displayed separately without overwriting notes or feeding themselves back into the next run.
- **Tab Workbench ↔ AI Chat:** Wire one connector each way. On Run, with tab permission, Groovy shares up to twelve supported tabs from the current window by temporary reference number, title and sanitized URL. It never shares raw tab IDs, exact URLs with query strings or fragments, or incognito tabs. The model can propose focus, pin, unpin, and close. Review and apply selected changes; close is never preselected. Changes are rechecked against the captured tab, and closing skips active, pinned, playing, grouped or changed tabs. Closing still can lose unsaved work.

Drawing wires never calls the model. Run uses your connected provider and only checked sources. Widgets still work normally with Workflow Mode closed.

### Clip Inbox and mixed media results

Add Clip Inbox from Web & Utilities. Drop a link or screenshot into the dashed area, paste a screenshot in the field, or add a text snippet. Clips are local to the board. New clips are always unchecked. Check what to include; wire Clip Inbox to AI Chat; choose Inspect inputs if you want to see the exact sources, then Run. Only checked clips from enabled inputs are sent. Link addresses are sanitized before a run; the workflow sends the link, not a copy of the page. Up to eight clips and three total image inputs per run.

Wire AI Chat to Scratchpad or Web excerpt. Text mode shows the response in Linked results without writing over your note. With a Gemini connection, Text + image asks the image model for written and visual output and displays whichever supported parts are returned (one image). The result is local to the current tab. Use Download image or Add image to board in Workflow Mode to keep a copy. The return wire doesn't re-run the workflow or automatically feed the previous result back into the model.

### Connection guide

Click or grab a port to see compatible targets. Green is a direct match. Blue carries upstream data onward without changing the destination widget. Dim ports explain the incompatibility on hover or keyboard focus, and the guide lists blocked targets. Either end can start a new wire. A drag snaps to a compatible port while you're over it. Drop a new wire on empty canvas, click empty canvas while connecting, or choose Suggest a widget to see data-appropriate creation choices. Selecting a suggestion creates and wires that widget together. Closing the picker does neither. Dragging an existing wire off an input and onto empty canvas still disconnects before offering suggestions; Escape while dragging keeps the existing wire. No step sends a prompt.

### Canvas run bar and Review Gate

Open Workflow Mode. The canvas run bar shows the active phase. Run (Ctrl/Command + Enter) snapshots the chosen inputs. Green highlights work in progress; red marks an input, model, or destination that stopped the run. Console shows the latest events and error messages for this tab, without recording prompts, screenshots or API keys.

- **Scratchpad → Review Gate → AI Chat:** Pause before requesting the model. Inspect the instruction, title and exact collected text, links or images, then approve or reject. The approved snapshot is sent once; rejecting before approval sends nothing.
- **AI Chat → Review Gate → Gmail:** Pause after the model returns. Approve only if the recipient, subject and body are right. Groovy fills a draft; you still send it yourself. Use an output gate with Scratchpad, Web excerpt, Planner or Tab Workbench too. Planner and browser actions keep their existing final approval.
- Use independent gates if reviewing both input and output in the same run. One gated output route ends at one result widget. Changing a wire while paused requires starting over. Neither drawing a wire nor opening the console calls the provider. Discarding after the request was sent blocks application of the result; it cannot undo API usage.
