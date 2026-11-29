# Local Markdown issue tracker

- Give each feature a directory at `.scratch/<feature-slug>/`.
- Save the spec at `.scratch/<feature-slug>/spec.md`.
- Save each implementation ticket in its own file at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`. Start numbering at `01`.
- Record triage state in a `Status:` line near the top of the ticket. Use the values in `triage-labels.md`.
- Append comments and conversation history under `## Comments`.

To publish a spec or ticket, create the corresponding file and parent directories as needed. To fetch a ticket, read the referenced path or find the numbered file in the relevant feature's `issues/` directory.

## Wayfinding

- Save the map at `.scratch/<effort>/map.md` with Notes, Decisions-so-far, and Fog sections.
- Save each child ticket in `issues/<NN>-<slug>.md` under the effort directory. Put the question in the body and record its `Type:` as `research`, `prototype`, `grilling`, or `task`.
- Record blockers as `Blocked by: NN, NN`. A ticket is unblocked when all its listed blockers are resolved.
- Pick the lowest-numbered open, unblocked, unclaimed ticket. Save `Status: claimed` before starting.
- To resolve a ticket, append `## Answer`, set `Status: resolved`, and add a short summary and ticket link to the map's Decisions-so-far.
