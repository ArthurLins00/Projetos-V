import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createEnvironmentMcpServer } from './environmentMcpServer';

let conexao: Promise<Client> | null = null;

async function conectar() {
  const [transporteCliente, transporteServidor] = InMemoryTransport.createLinkedPair();
  await createEnvironmentMcpServer().connect(transporteServidor);
  const cliente = new Client({ name: 'fiscalize-backend', version: '1.0.0' });
  await cliente.connect(transporteCliente);
  return cliente;
}

export function getEnvironmentMcpClient(): Promise<Client> {
  conexao ??= conectar().catch((error) => {
    conexao = null;
    throw error;
  });
  return conexao;
}
