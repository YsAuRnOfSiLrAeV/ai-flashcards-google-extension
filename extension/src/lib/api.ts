import type { GenerateResponse } from './types';

const API_BASE =
  import.meta.env.VITE_API_BASE?.replace(/\/$/, '') ?? 'http://localhost:3000/api';

type GeneratePayload = {
  notes: string;
  userId: string;
  meta?: Record<string, unknown>;
};

export async function generateFlashcards(
  payload: GeneratePayload,
): Promise<GenerateResponse> {
  const res = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error ?? 'Failed to generate flashcards');
  }

  const data = (await res.json()) as GenerateResponse;
  return {
    summary: data.summary,
    flashcards: (data.flashcards ?? []).map((card, index) => ({
      ...card,
      id: card.id ?? `${Date.now()}-${index}`,
    })),
    latencyMs: data.latencyMs,
  };
}

export type VerifyResponse = {
  valid: boolean;
  tier: 'free' | 'pro';
  subscription?: {
    license_key: string;
    email: string | null;
    status: string;
    full_name: string | null;
  };
  error?: string;
};

export async function verifyLicense(licenseKey: string): Promise<VerifyResponse> {
  const res = await fetch(`${API_BASE}/gumroad/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey }),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    return {
      valid: false,
      tier: 'free',
      error: errorBody.error ?? 'License verification failed',
    };
  }

  return (await res.json()) as VerifyResponse;
}

