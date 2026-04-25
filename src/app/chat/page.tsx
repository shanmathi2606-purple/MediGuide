import { ChatContainer } from '@/components/chat/chat-container';
import { requirePageSession } from '@/lib/auth/server';

export default async function ChatPage() {
  await requirePageSession('/chat');
  return (
    <div className="-mt-16">
      <ChatContainer />
    </div>
  );
}
