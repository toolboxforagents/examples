# Toolbox for Agents plugin

Check a public web page and get a PDF report, or be told later that something changed. The plugin connects your agent to the tools of [Toolbox for Agents](https://toolboxforagents.com) and adds two skills.

- **page-report** checks a page as a phone shows it, looks for broken links and puts what to fix in a PDF with a capture.
- **tell-me-when** watches a page, runs a tool at set times, notices when a job stops or receives a webhook. Come back later and ask what happened.

The same tools also read web pages and documents, and make PDF, Word, Excel and PowerPoint files, charts and diagrams. [See them all](https://toolboxforagents.com/docs).

## Install it

With Claude Code 2.1.292 or later:

```shell
claude plugin install toolboxforagents --marketplace toolboxforagents/examples
```

Then type `/mcp` in a session and sign in to **toolboxforagents**. The same plugin works in [Codex, GitHub Copilot CLI and Grok Build](https://github.com/toolboxforagents/examples#install-the-plugin).

## Try it

- Check https://toolboxforagents.com/samples/index.html on a phone and give me a PDF report.
- Tell me when a price changes on https://toolboxforagents.com/samples/menu.html. Look once a day.
- What changed on the pages you watch for me?
- Make a PDF invoice from Halftone Coffee to Ada Lovelace for 3 bags of coffee at $18 each, without tax.

## What you need

A free Toolbox for Agents account: an email address and the code sent to it. It comes with free credits every month, and [most calls cost one](https://toolboxforagents.com/docs/credits).

## What it sends

The plugin holds no program and runs nothing on your computer. When your agent calls a tool, the address, text or file that it gives goes to `toolboxforagents.com`, which opens the page or makes the file. What you ask and what a tool answers are not stored, apart from two things:

- Files are deleted after 7 days. Until then, anyone who has the address of one can open it.
- Watches, schedules and inboxes stay in your account until you delete them. What they record is kept for 7 days.

[Privacy](https://toolboxforagents.com/privacy) · [Terms](https://toolboxforagents.com/terms) · [Support](https://toolboxforagents.com/support) · contact@toolboxforagents.com
