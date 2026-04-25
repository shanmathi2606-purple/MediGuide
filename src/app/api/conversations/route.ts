import type { StoredConversation } from '@/types';
import { requireApiSession } from '@/lib/auth/api';
import {
  deleteConversationForUser,
  getConversationForUser,
  listConversationsForUser,
  upsertConversationForUser,
} from '@/lib/auth/user-data';

export const runtime = 'nodejs';

type ConversationPayload = {
  conversation?: StoredConversation;
};

export async function GET(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  const userId = auth.session!.user.id;

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim();

  if (id) {
    const conversation = getConversationForUser(userId, id);
    if (!conversation) {
      return Response.json({ error: 'Conversation not found.' }, { status: 404 });
    }
    return Response.json({ conversation });
  }

  const conversations = listConversationsForUser(userId);
  return Response.json({ conversations });
}

export async function POST(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  const userId = auth.session!.user.id;

  try {
    const body = (await request.json()) as ConversationPayload;
    const conversation = body.conversation;
    if (!conversation?.id) {
      return Response.json({ error: 'Conversation payload is required.' }, { status: 400 });
    }

    upsertConversationForUser(userId, conversation);
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to save conversation.';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  const userId = auth.session!.user.id;

  const url = new URL(request.url);
  const id = url.searchParams.get('id')?.trim();
  if (!id) {
    return Response.json({ error: 'Conversation id is required.' }, { status: 400 });
  }

  const deleted = deleteConversationForUser(userId, id);
  if (!deleted) {
    return Response.json({ error: 'Conversation not found.' }, { status: 404 });
  }

  return Response.json({ ok: true });
}
