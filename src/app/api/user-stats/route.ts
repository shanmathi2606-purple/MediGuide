import { requireApiSession } from '@/lib/auth/api';
import { getDashboardStatsForUser, recordQuestionForUser } from '@/lib/auth/user-data';

export const runtime = 'nodejs';

type RecordQuestionPayload = {
  question?: string;
  sources?: string[];
  conversationId?: string;
};

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  const stats = getDashboardStatsForUser(auth.session!.user.id);
  return Response.json({ stats });
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;

  try {
    const body = (await request.json()) as RecordQuestionPayload;
    const question = body.question?.trim() ?? '';
    const conversationId = body.conversationId?.trim() ?? '';
    const sources = Array.isArray(body.sources) ? body.sources.filter(Boolean) : [];

    if (!question || !conversationId) {
      return Response.json(
        { error: 'question and conversationId are required.' },
        { status: 400 },
      );
    }

    const stats = recordQuestionForUser(auth.session!.user.id, question, sources, conversationId);
    return Response.json({ stats });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update stats.';
    return Response.json({ error: message }, { status: 500 });
  }
}
