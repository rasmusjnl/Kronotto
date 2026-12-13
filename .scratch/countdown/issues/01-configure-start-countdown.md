# 01: Make the start countdown configurable

Status: ready-for-agent
Category: Feature

Blocked by: None

## What to build

Give users one saved start-countdown preference shared across workout modes. Offer Off, 3, 5, 10, 15, and 30 seconds.

## Acceptance criteria

- [ ] An installation with no saved preference starts with a 10-second countdown.
- [ ] The chosen duration applies to all workout modes and survives closing and reopening the app.
- [ ] Off starts the workout immediately. Nonzero durations retain the countdown's Cancel and skip actions.
- [ ] Canceling or recovering an interrupted countdown returns to setup with edits intact. Starting again uses the saved duration.
- [ ] Update the project spec and cover default, saved, and Off behavior through the app.
