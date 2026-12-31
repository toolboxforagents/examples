import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import menu from "./menu.json" with { type: "json" };

const key = process.env.TOOLBOXFORAGENTS_KEY;
const transport = new StreamableHTTPClientTransport(new URL("https://toolboxforagents.com/mcp"), {
  requestInit: { headers: key ? { Authorization: `Bearer ${key}` } : {} },
});
const client = new Client({ name: "menu-reader", version: "1.0.0" });

try {
  await client.connect(transport);
  const result = await client.callTool({ name: "extract_data", arguments: menu });
  if (result.isError) {
    const message = result.content.find((part) => part.type === "text");
    throw new Error(message?.text ?? "Could not read the menu.");
  }
  console.log(JSON.stringify(result.structuredContent.rows, null, 2));
} finally {
  await client.close();
}
