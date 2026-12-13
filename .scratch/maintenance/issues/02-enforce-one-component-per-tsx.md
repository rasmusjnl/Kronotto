# 02: Enforce one React component per TSX file

Status: ready-for-agent
Category: Maintenance

Blocked by: None

## What to build

Add an ESLint rule that permits at most one React component definition per TSX file, including private components. Bring existing files into compliance.

## Acceptance criteria

- [ ] Lint rejects two component definitions in the same TSX file even if one is private, and accepts a single component with its local types and ordinary helpers.
- [ ] Any file with multiple component definitions is split without changing behavior or styling.
- [ ] Document the convention in the development guide and run the repository checks.
