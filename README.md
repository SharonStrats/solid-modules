# Solid Modules

Reusable SolidOS learning modules.

This repository is a prototype for moving questionnaire cards out of the
questionnaire pane and making them usable from another Solid application. The
first module is the questionnaire module under
`src/modules/questionnaire/`.

## Prototype boundary

- `data/` is the application-neutral data API. It uses the existing
  `solid-logic` `LiveStore` and rdflib updater for Pod reads and writes.
- `shapes/` contains the first typed shape contract. LDO is being evaluated as
  a typed data abstraction, not as a replacement for the shared SolidOS store.
- `display/` is the generic learner-facing display surface.
- `entry/` is the generic author-facing entry surface.
- `create/` and `take/` will contain the parallel authoring and learner card
  families. The public display/entry names stay generic so the module can be
  reused outside questionnaire-pane.

The initial experiment is intentionally small: load a questionnaire from a
Pod, expose typed section/question summaries, update the title through the
existing updater, and render the same card boundary used by an application.
Question-type editors will be moved here incrementally after this boundary is
validated.

## Development

```sh
npm install
npm run typecheck
npm test
npm run build
```
