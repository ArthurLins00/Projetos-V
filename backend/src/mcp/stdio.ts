import './silenciarStdout';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createEnvironmentMcpServer } from './environmentMcpServer';

createEnvironmentMcpServer()
  .connect(new StdioServerTransport())
  .catch((error) => {
    console.error('[MCP] Falha ao iniciar o servidor:', error);
    process.exit(1);
  });
