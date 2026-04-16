import Anthropic from '@anthropic-ai/sdk';
import { getConfig } from '../config';

let _client: Anthropic | undefined;

function getClient() {
  if (!_client) _client = new Anthropic({ apiKey: getConfig().ANTHROPIC_API_KEY });
  return _client;
}

export interface GeneratedContent {
  raw: string;
  parsed: Record<string, unknown>;
  input_tokens: number;
  output_tokens: number;
}

function parseJson(text: string): Record<string, unknown> {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  return JSON.parse(cleaned);
}

export async function generateContent(
  system: string,
  userMessage: string,
): Promise<GeneratedContent> {
  const config = getConfig();
  const client = getClient();

  const run = async (): Promise<GeneratedContent> => {
    const response = await client.messages.create({
      model: config.CLAUDE_MODEL,
      max_tokens: 1024,
      system,
      messages: [{ role: 'user', content: userMessage }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    let parsed: Record<string, unknown>;

    try {
      parsed = parseJson(raw);
    } catch {
      // One retry asking Claude to fix the JSON
      const fixResponse = await client.messages.create({
        model: config.CLAUDE_MODEL,
        max_tokens: 1024,
        system,
        messages: [
          { role: 'user', content: userMessage },
          { role: 'assistant', content: raw },
          {
            role: 'user',
            content: 'Your response was not valid JSON. Return ONLY the JSON object, nothing else.',
          },
        ],
      });
      const fixedRaw = fixResponse.content[0].type === 'text' ? fixResponse.content[0].text : '';
      parsed = parseJson(fixedRaw);
      return {
        raw: fixedRaw,
        parsed,
        input_tokens:
          response.usage.input_tokens + fixResponse.usage.input_tokens,
        output_tokens:
          response.usage.output_tokens + fixResponse.usage.output_tokens,
      };
    }

    return {
      raw,
      parsed,
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
    };
  };

  return run();
}

export function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  // claude-sonnet-4-6 pricing (approximate)
  const inputCost = (inputTokens / 1_000_000) * 3.0;
  const outputCost = (outputTokens / 1_000_000) * 15.0;
  return inputCost + outputCost;
}
