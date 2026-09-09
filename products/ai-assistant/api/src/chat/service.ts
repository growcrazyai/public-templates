import { ObjectId } from "mongodb";

import { AppError } from "../errors/app-error.js";
import type { ChatProvider } from "./provider.js";
import { ChatProviderError } from "./provider.js";
import { getPromptTemplate, promptTemplates } from "./prompts.js";
import type { ChatRepository } from "./repository.js";
import type { ChatMessage, Conversation, RegenerateInput, SendMessageInput, Usage } from "./schema.js";

export type ChatStreamEvent =
  | { event: "status"; data: { status: "submitted" | "streaming" } }
  | { event: "delta"; data: { content: string } }
  | { event: "complete"; data: { status: "complete"; conversation: Conversation } }
  | { event: "stopped"; data: { status: "stopped"; conversation: Conversation } }
  | { event: "error"; data: { status: "rate_limited" | "error"; code: "RATE_LIMITED" | "PROVIDER_ERROR"; message: string } };

const emptyUsage: Usage = { inputTokens: 0, outputTokens: 0, totalTokens: 0 };

function titleFrom(content: string): string {
  return content.replace(/^fixture:[^ ]+\s*/, "").split(/\s+/).slice(0, 5).join(" ").replace(/[.!?]+$/, "") || "New conversation";
}

function message(role: ChatMessage["role"], content: string): ChatMessage {
  return { id: new ObjectId().toHexString(), role, content, createdAt: new Date().toISOString() };
}

export function createChatService(repository: ChatRepository, provider: ChatProvider) {
  const active = new Map<string, AbortController>();

  async function requireConversation(id: string): Promise<Conversation> {
    const conversation = await repository.get(id);
    if (!conversation) throw new AppError(404, "CONVERSATION_NOT_FOUND", "Conversation not found.");
    return conversation;
  }

  async function run(
    conversation: Conversation,
    promptTemplateId: "answer" | "draft" | "plan",
    emit: (event: ChatStreamEvent) => void,
  ): Promise<void> {
    const controller = new AbortController();
    active.get(conversation.id)?.abort();
    active.set(conversation.id, controller);
    conversation.status = "submitted";
    conversation.updatedAt = new Date().toISOString();
    await repository.save(conversation);
    emit({ event: "status", data: { status: "submitted" } });
    conversation.status = "streaming";
    await repository.save(conversation);
    emit({ event: "status", data: { status: "streaming" } });

    let content = "";
    try {
      const boundedHistory = conversation.messages.slice(-20);
      const result = await provider.complete({
        messages: boundedHistory,
        instruction: getPromptTemplate(promptTemplateId).instruction,
        signal: controller.signal,
      });
      for await (const chunk of result.chunks) {
        content += chunk;
        emit({ event: "delta", data: { content: chunk } });
      }
      conversation.messages.push(message("assistant", content));
      conversation.usage = result.usage;
      conversation.status = "complete";
      conversation.updatedAt = new Date().toISOString();
      await repository.save(conversation);
      emit({ event: "complete", data: { status: "complete", conversation } });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (content) conversation.messages.push(message("assistant", content));
        conversation.status = "stopped";
        conversation.updatedAt = new Date().toISOString();
        await repository.save(conversation);
        emit({ event: "stopped", data: { status: "stopped", conversation } });
      } else if (error instanceof ChatProviderError) {
        conversation.status = error.code === "RATE_LIMITED" ? "rate_limited" : "error";
        conversation.updatedAt = new Date().toISOString();
        await repository.save(conversation);
        emit({ event: "error", data: { status: conversation.status, code: error.code, message: error.message } });
      } else {
        throw error;
      }
    } finally {
      if (active.get(conversation.id) === controller) active.delete(conversation.id);
    }
  }

  return {
    list: () => repository.list(),
    prompts: () => structuredClone(promptTemplates),
    async get(id: string) {
      return requireConversation(id);
    },
    async create() {
      const now = new Date().toISOString();
      return repository.create({
        id: new ObjectId().toHexString(),
        title: "New conversation",
        status: "empty",
        messages: [],
        usage: emptyUsage,
        createdAt: now,
        updatedAt: now,
      });
    },
    async send(id: string, input: SendMessageInput, emit: (event: ChatStreamEvent) => void) {
      const conversation = await requireConversation(id);
      conversation.messages.push(message("user", input.content));
      if (conversation.title === "New conversation") conversation.title = titleFrom(input.content);
      await run(conversation, input.promptTemplateId, emit);
    },
    async regenerate(id: string, input: RegenerateInput, emit: (event: ChatStreamEvent) => void) {
      const conversation = await requireConversation(id);
      if (conversation.messages.at(-1)?.role === "assistant") conversation.messages.pop();
      if (!conversation.messages.some((item) => item.role === "user")) {
        throw new AppError(409, "NOTHING_TO_REGENERATE", "Send a message before regenerating an answer.");
      }
      await run(conversation, input.promptTemplateId, emit);
    },
    async stop(id: string) {
      const conversation = await requireConversation(id);
      const controller = active.get(id);
      if (!controller) throw new AppError(409, "NOT_STREAMING", "This conversation is not currently streaming.");
      controller.abort();
      conversation.status = "stopped";
      conversation.updatedAt = new Date().toISOString();
      return repository.save(conversation);
    },
  };
}

export type ChatService = ReturnType<typeof createChatService>;
