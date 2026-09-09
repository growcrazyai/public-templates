import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const chatMessageSchema = z
  .object({
    id: z.string().min(1),
    role: z.enum(["user", "assistant"]),
    content: z.string(),
    createdAt: z.iso.datetime(),
  })
  .strict();

export const usageSchema = z
  .object({ inputTokens: z.number().int().min(0), outputTokens: z.number().int().min(0), totalTokens: z.number().int().min(0) })
  .strict();

export const conversationSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{24}$/),
    title: z.string().min(1).max(80),
    status: z.enum(["empty", "submitted", "streaming", "stopped", "complete", "rate_limited", "error"]),
    messages: z.array(chatMessageSchema),
    usage: usageSchema,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict();

export const conversationParamsSchema = z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }).strict();
export const createConversationSchema = z.object({}).strict();
export const sendMessageSchema = z
  .object({
    content: z.string().trim().min(1, "Enter a message").max(8_000),
    promptTemplateId: z.enum(["answer", "draft", "plan"]).default("answer"),
  })
  .strict();
export const regenerateSchema = z.object({ promptTemplateId: z.enum(["answer", "draft", "plan"]).default("answer") }).strict();

export type ChatMessage = z.infer<typeof chatMessageSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type Usage = z.infer<typeof usageSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type RegenerateInput = z.infer<typeof regenerateSchema>;
