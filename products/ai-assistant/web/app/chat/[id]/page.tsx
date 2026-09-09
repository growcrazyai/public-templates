import { ChatWorkspace } from "@/features/chat/chat-workspace";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [conversations, conversation, prompts] = await Promise.all([
    serverApi.listConversations(),
    serverApi.getConversation(id),
    serverApi.listPrompts(),
  ]);
  return <ChatWorkspace initialConversation={conversation.data} initialConversations={conversations.data} prompts={prompts.data} />;
}
