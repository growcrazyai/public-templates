import type { ChatMessage, Usage } from "./schema.js";

export type ChatProviderRequest = {
  messages: ChatMessage[];
  instruction: string;
  signal: AbortSignal;
};

export type ChatProviderResult = { chunks: AsyncIterable<string>; usage: Usage };

export interface ChatProvider {
  complete(request: ChatProviderRequest): Promise<ChatProviderResult>;
}

export class ChatProviderError extends Error {
  constructor(readonly code: "RATE_LIMITED" | "PROVIDER_ERROR") {
    super(code === "RATE_LIMITED" ? "The demo limit was reached. Try again in a moment." : "The provider could not complete this answer.");
    this.name = "ChatProviderError";
  }
}

function tokenCount(value: string): number {
  return Math.max(1, Math.ceil(value.length / 4));
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Stopped", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, milliseconds);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Stopped", "AbortError"));
    }, { once: true });
  });
}

export function createFakeChatProvider(options: {
  delayMs?: number;
  onRequest?: (request: ChatProviderRequest) => void;
} = {}): ChatProvider {
  return {
    async complete(request) {
      options.onRequest?.(request);
      const prompt = request.messages.findLast((message) => message.role === "user")?.content ?? "";
      if (prompt.includes("fixture:rate-limit")) throw new ChatProviderError("RATE_LIMITED");
      if (prompt.includes("fixture:provider-error")) throw new ChatProviderError("PROVIDER_ERROR");
      const cleanPrompt = prompt.replace("fixture:slow", "").trim();
      const opening = request.instruction.startsWith("Write")
        ? "Here is a working draft."
        : request.instruction.startsWith("Turn")
          ? "Here is a practical plan."
          : "Here is a direct answer.";
      const answer = `${opening} The request is: ${cleanPrompt} The deterministic provider keeps this streamed demo repeatable. It also leaves a clear seam for a real provider adapter.`;
      const cutOne = Math.ceil(answer.length / 3);
      const cutTwo = Math.ceil((answer.length * 2) / 3);
      const parts = [answer.slice(0, cutOne), answer.slice(cutOne, cutTwo), answer.slice(cutTwo)];
      const delayMs = options.delayMs ?? 0;
      const chunks = (async function* () {
          for (const part of parts) {
            if (delayMs > 0) await delay(delayMs, request.signal);
            if (request.signal.aborted) throw new DOMException("Stopped", "AbortError");
            yield part;
          }
        })();
      return {
        chunks,
        usage: {
          inputTokens: tokenCount(request.messages.map((message) => message.content).join(" ")),
          outputTokens: tokenCount(answer),
          totalTokens: tokenCount(request.messages.map((message) => message.content).join(" ")) + tokenCount(answer),
        },
      };
    },
  };
}
