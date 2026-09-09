import { ChatWorkspace } from "@/features/chat/chat-workspace";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const [conversations, prompts] = await Promise.all([serverApi.listConversations(), serverApi.listPrompts()]);
  return <ChatWorkspace initialConversations={conversations.data} prompts={prompts.data} />;
}
