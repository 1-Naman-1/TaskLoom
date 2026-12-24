import { MCPAdapter } from "@langchain/mcp-adapters";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const serverPath = path.join(__dirname, "server.js");

const mcpAdapter = new MCPAdapter({
  servers: {
    taskloom: {
      transport: "stdio",
      command: process.execPath,
      args: [serverPath],
      env: { ...process.env },
    },
  },
});

let cachedToolsPromise;

export async function getMCPTools() {
  if (!cachedToolsPromise) {
    cachedToolsPromise = mcpAdapter.listTools().catch((error) => {
      cachedToolsPromise = undefined;
      throw error;
    });
  }

  return cachedToolsPromise;
}