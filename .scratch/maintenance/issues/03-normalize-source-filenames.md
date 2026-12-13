# 03: Apply the source filename conventions consistently

Status: ready-for-agent
Category: Maintenance

Blocked by: None

## What to build

Audit filenames under src and apply the development guide's conventions: lowercase directories, PascalCase views and components, use-prefixed hooks, and descriptive lowercase names for other modules with hyphens between words.

## Acceptance criteria

- [ ] Rename files that differ from their convention and update imports, test filenames, CSS siblings, and documentation references where applicable.
- [ ] Preserve the deployed service worker URL and other runtime asset paths.
- [ ] Run repository checks and the production build after any renames.
