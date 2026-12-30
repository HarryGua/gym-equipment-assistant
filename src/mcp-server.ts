#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createMcpServer } from "./create-server.js";

const server = createMcpServer();
const transport = new StdioServerTransport();

transport.onclose = () => {
  void server.close();
};

await server.connect(transport);
