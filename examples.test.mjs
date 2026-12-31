import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import invoice from "./n8n/invoice-to-pdf.json" with { type: "json" };
import watch from "./n8n/watch-a-price.json" with { type: "json" };
import menu from "./menu.json" with { type: "json" };

test("the saved screenshot is a PNG of the menu", () => {
  const image = readFileSync(new URL("./output/menu.png", import.meta.url));
  assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(image.readUInt32BE(16), 1280);
  assert.equal(image.readUInt32BE(20), 828);
});

test("the price check and the menu example use the same page and price selector", () => {
  const read = watch.nodes.find((node) => node.id === "read");
  const input = JSON.parse(read.parameters.jsonBody);
  assert.equal(input.url, menu.url);
  assert.equal(input.each, menu.each);
  assert.equal(input.fields.price, menu.fields.price);
});

test("only a change sends a message and a missing price preserves the last value", () => {
  const compare = watch.nodes.find((node) => node.id === "compare");
  const run = new Function("$getWorkflowStaticData", "$input", compare.parameters.jsCode);
  const memory = {};
  const check = (price) => run(() => memory, { first: () => ({ json: { rows: [{ price }] } }) });
  assert.deepEqual(check("$3.20"), []);
  assert.deepEqual(check("$3.20"), []);
  assert.throws(() => check(null), /No price/);
  assert.equal(check("$3.40")[0].json.message, "The price went from $3.20 to $3.40.");
  assert.deepEqual(check("$3.40"), []);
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
