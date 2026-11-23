import { Pool } from 'pg';
import { NEON_DATABASE_URL } from './env';

// Conexão própria, e só de leitura, com o banco do pipeline de dados ambientais (Neon).
// Não passa pelo Prisma e não toca no banco do Fiscalize: os dois bancos continuam separados.

export interface NeonReader {
  query(sql: string): Promise<{ rows: any[] }>;
}

let reader: NeonReader | null = null;

export function getNeonReader(): NeonReader | null {
  if (!NEON_DATABASE_URL) return null;
  if (reader) return reader;

  const pool = new Pool({
    connectionString: NEON_DATABASE_URL,
    max: 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    query_timeout: 8_000,
  });

  pool.on('error', (err) => {
    console.warn('[Neon] Erro em conexão ociosa:', err.message);
  });

  reader = {
    async query(sql) {
      const client = await pool.connect();
      try {
        // Transação somente leitura com timeout local: o pooler do Neon não aceita estes
        // parâmetros na abertura da conexão, então eles vão por comando, dentro da transação.
        await client.query('BEGIN READ ONLY; SET LOCAL statement_timeout = 8000');
        const result = await client.query(sql);
        await client.query('COMMIT');
        return { rows: result.rows };
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    },
  };

  return reader;
}
