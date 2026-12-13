import console from "node:console";
import { readdirSync, readFileSync } from "node:fs";
import { argv } from "node:process";
import { URL } from "node:url";

const scratch = new URL("../.scratch/", import.meta.url);
const completedStatus = "resolved";
const categories = new Map([
  ["bug", "Bug"],
  ["feature", "Feature"],
  ["improvement", "Improvement"],
  ["maintenance", "Maintenance"],
]);
const groups = [
  { title: "Needs refinement", statuses: ["needs-triage", "needs-info"] },
  { title: "Ready", statuses: ["ready-for-agent", "ready-for-human"] },
  { title: "In progress", statuses: ["claimed"] },
  { title: "Done", statuses: [completedStatus] },
  { title: "Declined", statuses: ["wontfix"] },
];

function readTickets() {
  const tickets = [];
  for (const folder of readdirSync(scratch, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const effortFolder = new URL(`${encodeURIComponent(folder.name)}/`, scratch);
    const entries = readdirSync(effortFolder, { withFileTypes: true });
    if (!entries.some((entry) => entry.isDirectory() && entry.name === "issues")) continue;

    const issueFolder = new URL("issues/", effortFolder);
    for (const issue of readdirSync(issueFolder, { withFileTypes: true })) {
      if (!issue.isFile() || !issue.name.endsWith(".md")) continue;
      const source = readFileSync(new URL(encodeURIComponent(issue.name), issueFolder), "utf8");
      const header = source.split(/^##\s/m, 1)[0];
      const title = header.match(/^#\s+(.+)$/m)?.[1].trim() ?? issue.name;
      const status = header.match(/^(?:Status:|\*\*Status:\*\*)[ \t]*(\S+)[ \t]*$/im)?.[1];
      const category = header
        .match(/^(?:Category:|\*\*Category:\*\*)[ \t]*(\S+)[ \t]*$/im)?.[1]
        .toLowerCase();
      tickets.push({
        category: categories.get(category) ?? "Uncategorized",
        title,
        status,
        path: `${folder.name}/issues/${issue.name}`,
      });
    }
  }
  return tickets.sort((first, second) => first.path.localeCompare(second.path));
}

function printGroup(title, tickets) {
  if (tickets.length === 0) return;
  console.log(`\n${title} (${tickets.length})`);
  const grouped = Map.groupBy(tickets, (ticket) => ticket.category);
  for (const category of [...grouped.keys()].sort()) {
    console.log(`\n  ${category}`);
    for (const ticket of grouped.get(category)) {
      const displayTitle = ticket.title.replace(/^\d+(?::\s+|\s+[—–-]\s+)/, "");
      console.log(`    - ${displayTitle}`);
    }
  }
}

const includeCompleted = argv.slice(2).includes("--include-completed");
const tickets = readTickets().filter(
  (ticket) => includeCompleted || ticket.status !== completedStatus,
);
console.log(`Kronotto backlog (${tickets.length} tickets)`);
for (const group of groups) {
  const items = tickets.filter((ticket) => group.statuses.includes(ticket.status));
  printGroup(group.title, items);
}
const knownStatuses = groups.flatMap((group) => group.statuses);
const other = tickets.filter((ticket) => !knownStatuses.includes(ticket.status));
printGroup("Other status", other);
