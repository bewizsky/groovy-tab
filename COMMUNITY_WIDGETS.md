# Community widgets

Groovy Tab already has a no-code widget builder. Open **Widget Store → Build original** and choose Text, Metric, or List. Add sample JSON and choose the field you want to display. For widgets you use yourself, you can optionally connect a JSON endpoint, review the address and request permission to preview it.

To share a widget, expand **Prepare a community submission** in the builder. Preview the JSON, check the title and demo data for sensitive details, and download it. This exports a small declarative widget without executable code, live endpoints, keys, or browser state. Someone can try it by dropping the JSON onto a Groovy Tab board.

Try the [Launch checklist example](examples/launch-checklist.json) by dropping the file onto an unlocked board. The [widget tutorial](README.md#build-a-widget) shows how to select a nested JSON field, choose a template, and connect the result to a Data display card.

The builder accepts dot notation such as `launch.tasks`. Portable files use a single top-level sample key. The export copies the selected value to `sample.value` and sets `path` to `value`. A portable **List** can contain up to 30 plain text, number, or boolean items.

## When a public submission channel exists

The submission draft is available locally now. There is no live catalog or upload queue yet. The planned workflow is a pull request to the project with the JSON, an original screenshot, a short description, and any relevant asset licenses. A reviewer would validate the schema, test it in Chrome, inspect the preview, and approve inclusion. Do not include keys, private data, arbitrary CSS/JavaScript, or hidden network requests. Until the repository and review process are live, share the downloaded JSON directly.

A full ComfyUI graph is a different artifact: Groovy would submit its exported API-format graph to a user-connected ComfyUI server, not run imported JavaScript or Python inside Chrome. This integration is not included in this release. See the [official ComfyUI API example](https://github.com/Comfy-Org/ComfyUI/blob/master/script_examples/basic_api_example.py).
