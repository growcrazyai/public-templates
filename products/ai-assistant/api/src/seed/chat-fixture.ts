import type { Conversation } from "../chat/schema.js";

const dates = ["2026-09-03T08:55:00.000Z", "2026-09-02T15:20:00.000Z", "2026-09-01T12:10:00.000Z", "2026-08-30T09:40:00.000Z", "2026-08-28T17:15:00.000Z", "2026-08-24T10:05:00.000Z"];
const titles = ["Launch brief review", "Customer interview themes", "Quarterly planning outline", "Welcome email draft", "API migration questions", "Provider timeout investigation"];
const statuses: Conversation["status"][] = ["complete", "complete", "stopped", "complete", "complete", "error"];

export const conversationsFixture: Conversation[] = titles.map((title, index) => {
  const date = dates[index]!;
  const messages = index === 2
    ? [{ id: `65b0000000000000000000${index}1`, role: "user" as const, content: "Organize the next quarter into three practical priorities.", createdAt: date }]
    : index === 5
      ? [{ id: `65b0000000000000000000${index}1`, role: "user" as const, content: "Summarize the provider incident notes.", createdAt: date }]
      : [
          { id: `65b0000000000000000000${index}1`, role: "user" as const, content: `Help me with ${title.toLocaleLowerCase()}.`, createdAt: date },
          { id: `65b0000000000000000000${index}2`, role: "assistant" as const, content: `Here is a concise starting point for ${title.toLocaleLowerCase()}, grounded in the available context.`, createdAt: date },
        ];
  return {
    id: `66a00000000000000000000${index + 1}`,
    title,
    status: statuses[index]!,
    messages,
    usage: { inputTokens: 18 + index * 3, outputTokens: index === 5 ? 0 : 42 + index * 4, totalTokens: index === 5 ? 33 : 60 + index * 7 },
    createdAt: date,
    updatedAt: date,
  };
});
