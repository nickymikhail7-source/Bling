import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/*
 * The one place Bling talks to Claude.
 *
 * Why this fixes the prototype: every call sends a JSON schema as
 * output_config.format (structured outputs), so the API itself constrains
 * Claude's answer to the shape Bling reads. We still validate with zod and
 * retry once, so a bad answer never reaches the client.
 */

export const MODEL = process.env.BLING_MODEL || "claude-opus-5-5";

export function isDemo(): boolean {
  return process.env.BLING_DEMO === "1" || !process.env.ANTHROPIC_API_KEY;
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ maxRetries: 2 });
  return client;
}

export class BlingAIError extends Error {
  constructor(
    public code: "refused" | "bad_shape" | "rate_limited" | "api" | "truncated",
    message: string,
  ) {
    super(message);
  }
}

type Effort = "low" | "medium" | "high" | "xhigh";

function textOf(msg: Anthropic.Beta.BetaMessage): string {
  return msg.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

function wrapError(e: unknown): never {
  if (e instanceof BlingAIError) throw e;
  if (e instanceof Anthropic.RateLimitError) throw new BlingAIError("rate_limited", "Claude is busy. Try again in a minute.");
  if (e instanceof Anthropic.APIError) throw new BlingAIError("api", `Claude API error ${e.status ?? ""}: ${e.message}`);
  throw new BlingAIError("api", e instanceof Error ? e.message : String(e));
}

/** One Claude call whose answer must match `schema`. Streams so long answers never time out. */
export async function structured<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  user: string;
  /** Extra content blocks (such as images) placed before the text. */
  blocks?: Anthropic.Beta.BetaContentBlockParam[];
  effort?: Effort;
  maxTokens?: number;
}): Promise<z.infer<S>> {
  const format = zodOutputFormat(opts.schema);
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    let msg: Anthropic.Beta.BetaMessage;
    try {
      const stream = getClient().beta.messages.stream({
        model: MODEL,
        max_tokens: opts.maxTokens ?? 32000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: {
          effort: opts.effort ?? "medium",
          format: { type: "json_schema", schema: format.schema },
        },
        system: opts.system,
        messages: [
          {
            role: "user",
            content: [
              ...(opts.blocks ?? []),
              { type: "text", text: attempt === 0 ? opts.user : `${opts.user}\n\nYour last answer did not match the schema (${lastErr}). Answer again, matching it exactly.` },
            ],
          },
        ],
      });
      msg = await stream.finalMessage();
    } catch (e) {
      wrapError(e);
    }
    if (msg.stop_reason === "refusal") throw new BlingAIError("refused", "Claude declined this one. Try rewording.");
    if (msg.stop_reason === "max_tokens") {
      lastErr = "answer was cut off, keep it shorter";
      continue;
    }
    try {
      return format.parse(textOf(msg)) as z.infer<S>;
    } catch (e) {
      lastErr = e instanceof Error ? e.message.slice(0, 300) : "invalid";
    }
  }
  throw new BlingAIError("bad_shape", `Claude's answer did not match the expected shape twice: ${lastErr}`);
}

/** A web research call. Returns Claude's notes as plain text with the URLs it found. */
export async function research(opts: { system: string; user: string; maxSearches?: number }): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: opts.user }];
  let out = "";
  try {
    // Server tools can pause a long turn; continue it a few times at most.
    for (let i = 0; i < 4; i++) {
      const stream = getClient().beta.messages.stream({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: "low" },
        system: opts.system,
        tools: [{ type: "web_search_20260209", name: "web_search", max_uses: opts.maxSearches ?? 6 }],
        messages,
      });
      const msg = await stream.finalMessage();
      if (msg.stop_reason === "refusal") throw new BlingAIError("refused", "Claude declined the competitor search.");
      out += textOf(msg);
      for (const b of msg.content) {
        if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
          out += "\n" + b.content.map((r) => `[source] ${r.title} ${r.url}`).join("\n");
        }
      }
      if (msg.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: msg.content as Anthropic.Beta.BetaContentBlockParam[] });
    }
  } catch (e) {
    wrapError(e);
  }
  return out;
}
