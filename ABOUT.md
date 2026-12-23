---
documentationVersion: 1
visuallyjsVersion: 2
ready: true
---

# Mindmap in Vue

Build interactive mind maps with a central topic, hierarchical branches on either side, automatic layout, editable topic labels and notes, undo/redo and Mermaid import/export.

> **For coding agents.** This guide explains how the starter works and where to make changes. If you already have it running, jump to [Architecture](#architecture).

## Architecture

The file format is a nested tree. [parser.js](src/parser.js) translates it into a model of nodes and edges. The editor records direction on each new branch so the layout can distinguish the two sides of the central topic.

App holds `model` and `diagramRef` in shallow refs. The mount handler obtains the diagram and binds model events, including relayout after undo and redo. JSX controls call `addChild` with a direction.

## Project structure

- [App](src/App.jsx) composes the views and binds their inputs.
- [parser.js](src/parser.js) — `mindmapJsonParser` and `mindmapJsonExporter` translate between nested branches and the graph.
- [Global styles](src/index.css) provide the entry point for the layout and theme.

## Initialisation

[main.jsx](src/main.jsx) installs `VisuallyJsPlugin` on the Vue app before mounting `App` on `root` in [index.html](index.html). [Vite](vite.config.js) compiles JSX with the Vue runtime. App receives `/dataset.json` as its URL. Serve the [sample](public/dataset.json) at the site root.

## Data model

The [sample tree](public/dataset.json) nests branches under the root. These are fields from its data object.

```json
{
  "id": "1",
  "label": "VisuallyJs",
  "notes": "The most versatile and configurable library for building diagrams, node-based apps and charts"
}
```

The central topic has left and right branches. A new subtopic gets a new id, its parent id, a direction and a list of children. Keep branch ids stable when editing the nested sample.

## Rendering

The surface combines viewOptions and renderOptions. Branch placement depends on the tree structure.

## User interactions

Add a child to the left of the root. `addChild` creates a subtopic and its connecting edge in one transaction. A root connection starts at the corresponding side port. A child of an existing subtopic connects to the node and inherits the branch direction. Undo removes the new topic and its link together.

## Custom functionality

The parser uses the nested data object as its root. Preserve branch ids when editing the source tree.

## Extending the application

Change the default New subtopic text in `addChild` in [App](src/App.jsx). Create a child on each side and a grandchild. Check their labels and layout, then export Mermaid and inspect the nesting.

## Related documentation

See [Building a rich content app](https://visuallyjs.com/docs/apps/building-an-app?lib=vue) for component setup and [Adding interactivity](https://visuallyjs.com/docs/apps/adding-interactivity?lib=vue) for event handling.
