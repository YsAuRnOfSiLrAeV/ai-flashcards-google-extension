import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { query } from '@/lib/db';
import { logEvent } from '@/lib/telemetry';

type Flashcard = {
  front: string;
  back: string;
  hint?: string;
};

type GenerateBody = {
  notes: string;
  meta?: Record<string, unknown>;
  userId?: string;
};

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const FREE_MODEL = 'openai/gpt-oss-20b:free';
const PRO_MODEL = 'openai/gpt-4o-mini';
const FREE_DAILY_LIMIT = 5;

async function countTodayUsage(userId: string) {
  const rows = await query<{ count: string }>(
    `select count(*) from events 
     where user_id = $1 
       and event_type = 'generate' 
       and created_at::date = now()::date`,
    [userId],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as GenerateBody;

  if (!body?.notes || typeof body.notes !== 'string') {
    return NextResponse.json({ error: 'The "notes" field is required.' }, { status: 400 });
  }

  const startedAt = Date.now();
  const userId = body.userId ?? 'anonymous';

  const usage = await countTodayUsage(userId);
  if (usage >= FREE_DAILY_LIMIT && body.meta?.tier !== 'pro') {
    return NextResponse.json(
      {
        error: `Free tier limit of ${FREE_DAILY_LIMIT} generations per day exceeded.`,
        nextReset: new Date().setHours(24, 0, 0, 0),
      },
      { status: 429 },
    );
  }

  try {
    const model = body.meta?.tier === 'pro' ? PRO_MODEL : FREE_MODEL;

    const payload = {
      model,
      messages: [
        {
          role: 'system',
          content:
            'You help students turn notes into concise summaries and flashcards. Respond in JSON with a "summary" and an array of flashcards (front/back).',
        },
        {
          role: 'user',
          content: `Create a brief summary and 4 flashcards for these notes:\n${body.notes}`,
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'flashcards',
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              summary: { type: 'string' },
              flashcards: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['summary', 'flashcards'],
          },
        },
      },
    };

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const raw = await response.text();
      console.error('OpenRouter error body:', raw);
      throw new Error(`OpenRouter error: ${response.status} ${response.statusText}`);
    }

    const json = await response.json();
    const content = json.choices?.[0]?.message?.content;
    const parsed =
      typeof content === 'string'
        ? JSON.parse(content)
        : typeof content?.[0]?.text === 'string'
          ? JSON.parse(content[0].text)
          : content;

    const result = parsed as { summary: string; flashcards: Flashcard[] };
    const latencyMs = Date.now() - startedAt;

    await logEvent({
      userId,
      eventType: 'generate',
      latencyMs,
      status: 'success',
      meta: { source: body.meta?.source },
    });

    return NextResponse.json({
      summary: result.summary,
      flashcards: result.flashcards ?? [],
      latencyMs,
    });
  } catch (error) {
    const latencyMs = Date.now() - startedAt;
    await logEvent({
      userId,
      eventType: 'error',
      latencyMs,
      status: 'error',
      meta: { message: (error as Error).message },
    });

    console.error('Generate failed', error);
    return NextResponse.json(
      {
        error: 'Unable to generate flashcards. Check the API key or try again later.',
      },
      { status: 500 },
    );
  }
}

