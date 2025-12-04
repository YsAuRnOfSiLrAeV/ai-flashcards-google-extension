export type Flashcard = {
  id: string;
  front: string;
  back: string;
  hint?: string;
};

export type GenerateResponse = {
  summary: string;
  flashcards: Flashcard[];
  latencyMs?: number;
};

export type LicenseState = {
  tier: 'free' | 'pro';
  licenseKey?: string;
  email?: string | null;
  status?: 'active' | 'inactive';
  verifiedAt?: number;
};

export type HistoryItem = {
  id: string;
  createdAt: number;
  source?: string;
  summary: string;
  flashcards: Flashcard[];
};

