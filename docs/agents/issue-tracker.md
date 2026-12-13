# Local Markdown issue tracker

- Give each feature or effort a folder at `.scratch/<effort>/`. Keep its spec at `spec.md` and store supporting material alongside it.
- Save each ticket at `.scratch/<effort>/issues/<NN>-<slug>.md`. Use the next available number in that effort, starting at `01`. Link to the spec from related tickets where one exists.
- Record triage state on a `Status:` line near the top of the ticket. Use the values in `triage-labels.md`. Add one `Category:` line alongside it.
- Append comments and conversation history under `## Comments`.

Use the effort and number together when referring to a ticket, and link to the ticket file when recording a dependency.

| Category | Use for |
| --- | --- |
| `Bug` | Correcting existing behavior that is wrong. |
| `Feature` | Adding a user-facing capability. |
| `Improvement` | Improving an existing interaction or presentation. |
| `Maintenance` | Improving code, tests, tooling, or contributor documentation. |

## Backlog

Run `npm run backlog` from the repository root to see tickets grouped by status, then by the category recorded in each ticket. To also show completed tickets, run `npm run backlog -- --include-completed`. Tickets with a missing or unrecognized category appear under Uncategorized.

Keep the ticket up to date as part of the work. Set `Status: claimed` when you start implementation. If a decision or missing information prevents progress, record the open question in the ticket and set `needs-triage` or `needs-info`, as appropriate. After verifying the acceptance criteria, check off those met, record the outcome, and set `Status: resolved`. The backlog reads ticket files each time it runs.

## Wayfinding

- Save the map at `.scratch/<effort>/map.md` with Notes, Decisions-so-far, and Fog sections.
- Save each child ticket in `issues/<NN>-<slug>.md` under the effort directory. Put the question in the body and record its `Type:` as `research`, `prototype`, `grilling`, or `task`.
- Record blockers as `Blocked by: NN, NN`. A ticket is unblocked when all its listed blockers are resolved.
- Pick the lowest-numbered open, unblocked, unclaimed ticket. Save `Status: claimed` before starting.
- To resolve a ticket, append `## Answer`, set `Status: resolved`, and add a short summary and ticket link to the map's Decisions-so-far.
