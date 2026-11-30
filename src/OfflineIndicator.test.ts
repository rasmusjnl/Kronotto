import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OfflineIndicator } from "./OfflineIndicator";

it("renders an icon button with the correct accessible name for each state", () => {
  const preparing = renderToStaticMarkup(createElement(OfflineIndicator, { state: "pending" }));
  const ready = renderToStaticMarkup(createElement(OfflineIndicator, { state: "ready" }));
  const unavailable = renderToStaticMarkup(createElement(OfflineIndicator, { state: "failed" }));

  expect(preparing).toContain('aria-label="Preparing for offline use"');
  expect(ready).toContain('aria-label="Offline ready"');
  expect(unavailable).toContain('aria-label="Offline unavailable"');
  for (const markup of [preparing, ready, unavailable]) {
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toMatch(/<svg[^>]* aria-hidden="true"/);
  }
  const icons = [preparing, ready, unavailable].map(
    (markup) => markup.match(/<svg.*?<\/svg>/)?.[0],
  );
  expect(new Set(icons).size).toBe(3);
});
