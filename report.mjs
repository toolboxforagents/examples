// Audits a page on a phone, checks its links, captures it and puts it all in report.pdf.
// node report.mjs https://example.com
import { writeFile } from "node:fs/promises";

const url = process.argv[2] ?? "https://toolboxforagents.com/samples/index.html";
const key = process.env.TOOLBOXFORAGENTS_KEY;
let credits = 0;

async function call(tool, input) {
  const response = await fetch(`https://toolboxforagents.com/v1/${tool}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(key ? { Authorization: `Bearer ${key}` } : {}),
    },
    body: JSON.stringify(input),
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(`${answer.error.message} ${answer.error.hint ?? ""}`);
  credits += answer.credits.used;
  return answer;
}

const audit = await call("audit", { url, device: "mobile" });
const links = await call("links", { url });
const capture = await call("screenshot", { url, device: "mobile" });

const issues = audit.issues.map(
  ({ severity, title, detail }) => `- **${severity}**: ${title}. ${detail ?? ""}`,
);
const problems = links.problems.map(({ state, url, reason }) => `- ${state}: <${url}> (${reason})`);

const markdown = [
  `# Report on ${audit.title || url}`,
  `<${url}>`,
  "## To fix",
  issues.join("\n") || "Nothing found.",
  "## Links",
  `Addresses checked: ${links.checked}. With a problem: ${problems.length}.`,
  problems.join("\n"),
  "## On a phone",
  `![The page on a phone](${capture.files[0].url})`,
].join("\n\n");

// A phone capture is more than twice as tall as it is wide: without a limit on its height,
// it runs over several pages.
const report = await call("pdf", { markdown, css: "img { max-height: 120mm }" });
const file = await fetch(report.files[0].url);
if (!file.ok) throw new Error(`Could not download the report: ${file.status}`);
await writeFile("report.pdf", Buffer.from(await file.arrayBuffer()));
console.log(`report.pdf, pages: ${report.pages}, credits used: ${credits}`);
