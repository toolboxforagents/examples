import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import claudeMarketplace from "./.claude-plugin/marketplace.json" with { type: "json" };
import cursorMarketplace from "./.cursor-plugin/marketplace.json" with { type: "json" };
import invoice from "./n8n/invoice-to-pdf.json" with { type: "json" };
import watch from "./n8n/watch-a-price.json" with { type: "json" };
import menu from "./menu.json" with { type: "json" };
import collection from "./menu.postman_collection.json" with { type: "json" };
import claudePlugin from "./plugin/.claude-plugin/plugin.json" with { type: "json" };
import claudeServers from "./plugin/.mcp.json" with { type: "json" };
import openServers from "./plugin/mcp.json" with { type: "json" };
import openPlugin from "./plugin/plugin.json" with { type: "json" };

test("the saved screenshot is a PNG of the menu", () => {
  const image = readFileSync(new URL("./output/menu.png", import.meta.url));
  assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(image.readUInt32BE(16), 1280);
  assert.equal(image.readUInt32BE(20), 828);
});

test("the Postman collection sends the same menu request and an invalid one without a key", () => {
  assert.equal(collection.auth.type, "noauth");
  const [prices, missing] = collection.item;
  assert.deepEqual(JSON.parse(prices.request.body.raw), menu);
  assert.deepEqual(JSON.parse(missing.request.body.raw), { ...menu, fields: {} });
  for (const { request, response } of collection.item) {
    assert.equal(request.method, "POST");
    assert.equal(request.url, "https://toolboxforagents.com/v1/extract");
    assert.equal(request.auth, undefined);
    assert.deepEqual(
      request.header.map(({ key }) => key),
      ["Content-Type", "Accept"],
    );
    assert.equal(response[0].originalRequest.body.raw, request.body.raw);
  }
  assert.equal(JSON.parse(prices.response[0].body).rows.length, menu.limit);
  assert.equal(JSON.parse(missing.response[0].body).error.code, "invalid_input");
});

test("the report distinguishes unchecked addresses and keeps the page title as text", async (t) => {
  const cwd = process.cwd();
  const folder = mkdtempSync(join(tmpdir(), "page-report-"));
  t.after(() => {
    process.chdir(cwd);
    rmSync(folder, { recursive: true, force: true });
  });
  process.chdir(folder);
  const api = "https://toolboxforagents.com/v1";
  const pdf = "https://example.com/report.pdf";
  const answers = {
    [`${api}/audit`]: { title: "Coffee *and* tea", issues: [] },
    [`${api}/links`]: { checked: 100, skipped: 3, problems: [] },
    [`${api}/screenshot`]: { files: [{ url: "https://example.com/phone.png" }] },
    [`${api}/pdf`]: { pages: 1, files: [{ url: pdf }] },
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === pdf) return new Response("sample PDF");
    assert.ok(Object.hasOwn(answers, url));
    if (url === `${api}/pdf`) {
      const { markdown } = JSON.parse(options.body);
      assert.ok(markdown.includes("Coffee \\*and\\* tea"));
      assert.ok(markdown.includes("Addresses checked: 100. Skipped: 3. Problems: 0."));
    }
    return Response.json({ ...answers[url], credits: { used: url === `${api}/audit` ? 2 : 1 } });
  });
  const log = t.mock.method(console, "log", () => {});
  await import("./report.mjs");
  assert.equal(readFileSync("report.pdf", "utf8"), "sample PDF");
  assert.equal(log.mock.calls[0].arguments[0], "report.pdf, pages: 1, credits used: 5");
});

const settings = watch.nodes.find((node) => node.id === "settings");
const product = Object.fromEntries(
  settings.parameters.assignments.assignments.map(({ name, value }) => [name, value]),
);

test("the price check and the menu example use the same page and price selector", () => {
  assert.equal(product.url, menu.url);
  assert.equal(product.rowSelector, menu.each);
  assert.equal(product.priceSelector, menu.fields.price);
});

test("a failed delivery leaves the last saved price for the next comparison", () => {
  const code = (id) => watch.nodes.find((node) => node.id === id).parameters.jsCode;
  const compare = new Function("$getWorkflowStaticData", "$input", "$", code("compare"));
  const save = new Function("$getWorkflowStaticData", "$", code("save"));
  const memory = {};
  const item = (json) => ({ first: () => ({ json }) });
  const check = (rows, total = rows.length, choice = product) =>
    compare(
      () => memory,
      item({ rows, total }),
      () => item(choice),
    );
  const espresso = { name: "Espresso", price: "$3.20" };
  const tea = { name: "Sencha", price: "$4.00" };
  assert.deepEqual(check([espresso, tea]), []);
  assert.deepEqual(check([tea, espresso]), []);
  assert.throws(() => check([]), /one matching product/);
  assert.throws(() => check([espresso, espresso]), /one matching product/);
  assert.throws(() => check([espresso], 2), /skipped/);
  assert.throws(() => check([{ ...espresso, price: null }]), /No price/);
  const updated = { ...espresso, price: "$3.40" };
  const [alert] = check([tea, updated]);
  assert.equal(alert.json.message, `Espresso went from $3.20 to $3.40.\n${menu.url}`);
  assert.deepEqual(check([updated]), [alert]);
  // While email is down, a price can return to its old value or change again.
  assert.deepEqual(check([espresso]), []);
  const latest = { ...espresso, price: "$3.70" };
  const [later] = check([latest]);
  assert.equal(later.json.message, `Espresso went from $3.20 to $3.70.\n${menu.url}`);
  save(
    () => memory,
    () => item(later.json),
  );
  assert.deepEqual(check([latest]), []);
  assert.deepEqual(check([tea], 1, { ...product, product: "Sencha" }), []);
});

test("the invoice branch checks names, prices and quantities before making a PDF", () => {
  const validate = invoice.nodes.find((node) => node.id === "validate");
  const expression = validate.parameters.conditions.conditions[0].leftValue;
  const valid = new Function("$json", "return " + expression.slice(3, -2));
  const body = JSON.parse(readFileSync(new URL("./n8n/invoice.json", import.meta.url)));
  assert.equal(valid({ body }), true);
  assert.equal(valid({}), false);
  assert.equal(valid({ body: { ...body, seller: {} } }), false);
  assert.equal(valid({ body: { ...body, items: [] } }), false);
  for (const change of [{ unit_price: "10" }, { quantity: 0 }, { description: " " }]) {
    assert.equal(valid({ body: { ...body, items: [{ ...body.items[0], ...change }] } }), false);
  }
  const rejected = invoice.nodes.find((node) => node.id === "reject");
  assert.equal(invoice.connections[validate.name].main[1][0].node, rejected.name);
  assert.equal(rejected.parameters.options.responseCode, 422);
});

test("the invoice webhook needs its own credential and returns binary data", () => {
  const webhook = invoice.nodes.find((node) => node.id === "webhook");
  assert.equal(webhook.parameters.authentication, "headerAuth");
  assert.equal(invoice.nodes.find((node) => node.id === "answer").parameters.respondWith, "binary");
});

for (const workflow of [watch, invoice]) {
  test(`${workflow.name} uses n8n credentials without exporting any`, () => {
    for (const node of workflow.nodes) {
      assert.equal(node.credentials, undefined);
      if (node.type === "n8n-nodes-base.httpRequest") {
        assert.equal(new URL(node.parameters.url).origin, "https://toolboxforagents.com");
        assert.equal(node.parameters.genericAuthType, "httpBearerAuth");
      }
    }
  });
}

test("the plugin is the same for every agent and holds no key", () => {
  const { $schema, ...shared } = openPlugin;
  assert.deepEqual({ ...claudePlugin, ...shared }, claudePlugin);
  for (const { name, plugins } of [claudeMarketplace, cursorMarketplace]) {
    assert.equal(name, shared.name);
    assert.equal(plugins.length, 1);
    assert.equal(plugins[0].name, shared.name);
    assert.equal(plugins[0].description, shared.description);
  }
  const url = "https://toolboxforagents.com/mcp/oauth";
  assert.deepEqual(claudeServers.mcpServers, { [shared.name]: { type: "http", url } });
  assert.deepEqual(openServers.mcpServers, { [shared.name]: { type: "streamable-http", url } });
});

test("each skill is named after its folder and says when to use it", () => {
  const skills = new URL("./plugin/skills/", import.meta.url);
  for (const folder of readdirSync(skills)) {
    const text = readFileSync(new URL(`${folder}/SKILL.md`, skills), "utf8");
    const [, name, description] = text.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
    assert.equal(name, folder);
    assert.match(description, / Use when /);
  }
});
