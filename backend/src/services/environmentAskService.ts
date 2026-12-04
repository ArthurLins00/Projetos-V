import { AppError } from '../middlewares/errorMiddleware';
import { getEnvironmentMcpClient } from '../mcp/environmentMcpClient';
import { LIMITE_CHUVA_7D_MM, LIMITE_US_AQI, environmentService } from './environmentService';

const LLM_TIMEOUT_MS = 30_000;
const MAX_RODADAS = 4;

const INSTRUCOES = [
  'Você é o assistente ambiental do Fiscalize e atende gestores de órgãos públicos da Região Metropolitana do Recife.',
  'Para responder, consulte os dados com as ferramentas disponíveis; nunca invente números.',
  'Responda em português, de forma curta e objetiva, citando os valores com unidade, em texto simples, sem markdown.',
  'Se a pergunta não for sobre clima, chuva, qualidade do ar ou chamados sensíveis à chuva dessas cidades, diga em uma frase que só responde sobre esses dados.',
  'O cruzamento de chuva com chamados é uma regra de priorização; não afirme que a chuva causou os chamados.',
  `Referências: chuva acumulada acima de ${LIMITE_CHUVA_7D_MM} mm em 7 dias gera alerta de alagamento;`,
  `US AQI até 50 é bom, até ${LIMITE_US_AQI} é moderado e acima disso é ruim.`,
].join(' ');

interface ChamadaFerramenta {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface MensagemModelo {
  content?: string | null;
  tool_calls?: ChamadaFerramenta[];
}

export interface FerramentaUsada {
  nome: string;
  argumentos: Record<string, unknown>;
}

function llmConfig() {
  return {
    apiKey: process.env.ENVIRONMENT_LLM_API_KEY?.trim() || '',
    model: process.env.ENVIRONMENT_LLM_MODEL?.trim() || 'gpt-6-luna',
    baseUrl: (process.env.ENVIRONMENT_LLM_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, ''),
    reasoningEffort: process.env.ENVIRONMENT_LLM_REASONING_EFFORT?.trim() ?? 'none',
  };
}

async function chamarModelo(config: ReturnType<typeof llmConfig>, messages: unknown[], tools: unknown[]): Promise<MensagemModelo> {
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages,
        tools,
        ...(config.reasoningEffort && { reasoning_effort: config.reasoningEffort }),
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });
  } catch {
    throw new AppError(503, 'O assistente não respondeu agora. Tente novamente em instantes.');
  }

  const body = (await response.json().catch(() => ({}))) as {
    choices?: { message?: MensagemModelo }[];
    error?: { message?: string };
  };
  if (!response.ok) {
    console.error(`[EnvironmentAsk] O modelo respondeu ${response.status}: ${body.error?.message ?? ''}`);
    throw new AppError(502, 'O assistente não conseguiu responder. Tente novamente.');
  }

  const mensagem = body.choices?.[0]?.message;
  if (!mensagem) throw new AppError(502, 'O assistente não conseguiu responder. Tente novamente.');
  return mensagem;
}

function lerArgumentos(texto: string): Record<string, unknown> {
  try {
    const valor = JSON.parse(texto || '{}');
    return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  } catch {
    return {};
  }
}

function textoDoResultado(resultado: unknown): string {
  const conteudo = (resultado as { content?: unknown }).content;
  const partes = Array.isArray(conteudo) ? conteudo : [];
  const texto = partes
    .filter((parte): parte is { type: 'text'; text: string } => parte?.type === 'text' && typeof parte.text === 'string')
    .map((parte) => parte.text)
    .join('\n');
  return texto || JSON.stringify(resultado);
}

export const environmentAskService = {
  async ask(pergunta: string) {
    const config = llmConfig();
    if (!config.apiKey) {
      console.warn('[EnvironmentAsk] ENVIRONMENT_LLM_API_KEY não configurada no servidor.');
      throw new AppError(503, 'O assistente está indisponível no momento.');
    }

    await environmentService.summary();

    const cliente = await getEnvironmentMcpClient();
    const { tools } = await cliente.listTools();
    const ferramentas = tools.map((tool) => ({
      type: 'function',
      function: { name: tool.name, description: tool.description ?? '', parameters: tool.inputSchema },
    }));

    const messages: unknown[] = [
      { role: 'system', content: INSTRUCOES },
      { role: 'user', content: pergunta },
    ];
    const usadas: FerramentaUsada[] = [];

    for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
      const mensagem = await chamarModelo(config, messages, ferramentas);
      const chamadas = mensagem.tool_calls ?? [];

      if (chamadas.length === 0) {
        const resposta = mensagem.content?.trim();
        if (!resposta) throw new AppError(502, 'O assistente não conseguiu responder. Tente novamente.');
        return { resposta, ferramentas: usadas };
      }

      messages.push({ role: 'assistant', content: mensagem.content ?? null, tool_calls: chamadas });

      for (const chamada of chamadas) {
        const argumentos = lerArgumentos(chamada.function.arguments);
        usadas.push({ nome: chamada.function.name, argumentos });

        let conteudo: string;
        try {
          conteudo = textoDoResultado(await cliente.callTool({ name: chamada.function.name, arguments: argumentos }));
        } catch (error) {
          conteudo = `Erro ao executar a ferramenta: ${(error as Error).message}`;
        }
        messages.push({ role: 'tool', tool_call_id: chamada.id, content: conteudo });
      }
    }

    throw new AppError(502, 'O assistente não conseguiu responder. Tente novamente.');
  },
};
