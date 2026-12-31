# Toolbox for Agents examples

Capture a [sample coffee menu](https://toolboxforagents.com/samples/menu.html), then read its prices as JSON. Try it [in your browser](https://toolboxforagents.com/docs/extract?utm_source=github&utm_medium=examples&utm_campaign=launch_web_qa) or run this command with Node.js 22.4 or later.

```shell
npx toolboxforagents screenshot https://toolboxforagents.com/samples/menu.html --full-page -o menu.png
```

![Screenshot of the spring menu. An espresso costs $3.20 and a flat white costs $4.60.](output/menu.png)

The screenshot, HTTP request and MCP call each use one credit. You can try them without a key for up to 10 credits per network per day. The service processes the page remotely and deletes hosted files after seven days. The local PNG stays on your computer.

## Read the prices over HTTP

Run this from the repository root with curl 7.82 or later.

```shell
curl -fsS https://toolboxforagents.com/v1/extract --json @menu.json
```

[menu.json](menu.json) selects the first two `.item` elements and reads each heading and price. The response includes these `rows`.

```json
[
  { "drink": "Espresso", "price": "$3.20" },
  { "drink": "Flat white", "price": "$4.60" }
]
```

## Read the same prices over MCP

[menu.mjs](menu.mjs) connects to `https://toolboxforagents.com/mcp` over Streamable HTTP, calls `extract_data` with the same input and prints the rows. Run it from the repository root with Node.js 22.12 or later.

```shell
npm ci
node menu.mjs
```

To use an assistant instead, [connect your MCP client](https://toolboxforagents.com/docs/mcp?utm_source=github&utm_medium=examples&utm_campaign=launch_web_qa) and ask it to read the menu.

> Use extract_data on https://toolboxforagents.com/samples/menu.html. For the first two .item elements, give me the h3 text and the .price text.

To use your own [key](https://toolboxforagents.com/docs/keys), set `TOOLBOXFORAGENTS_KEY` in your environment. The command line and MCP example read it automatically. For curl, add `-H "Authorization: Bearer $TOOLBOXFORAGENTS_KEY"`. Keep it out of files and URLs.

## Automate it in n8n

[Import a workflow](n8n/README.md) to email yourself when a price changes or return a PDF invoice from a protected webhook. Both use built-in n8n nodes.

## Run the offline tests

```shell
node --test
```

[Documentation](https://toolboxforagents.com/docs) · [MIT license](LICENSE) · [Contact](mailto:contact@toolboxforagents.com)
