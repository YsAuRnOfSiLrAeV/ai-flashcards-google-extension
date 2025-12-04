import { query } from './db';

export type SubscriptionStatus = 'active' | 'inactive' | 'past_due';

export type SubscriptionRow = {
  id: number;
  license_key: string;
  email: string | null;
  full_name: string | null;
  tier: string;
  status: SubscriptionStatus;
  gumroad_sale_id: string | null;
  user_id: string | null;
  created_at: string;
  updated_at: string;
};

type UpsertSubscriptionInput = {
  licenseKey: string;
  email?: string | null;
  fullName?: string | null;
  tier: string;
  status: SubscriptionStatus;
  gumroadSaleId?: string | null;
  userId?: string | null;
};

export async function upsertSubscription(
  payload: UpsertSubscriptionInput,
): Promise<SubscriptionRow | null> {
  const rows = await query<SubscriptionRow>(
    `
    insert into subscriptions (
      license_key,
      email,
      full_name,
      tier,
      status,
      gumroad_sale_id,
      user_id,
      updated_at
    )
    values ($1, $2, $3, $4, $5, $6, $7, now())
    on conflict (license_key) do update
      set email = excluded.email,
          full_name = excluded.full_name,
          tier = excluded.tier,
          status = excluded.status,
          gumroad_sale_id = excluded.gumroad_sale_id,
          user_id = excluded.user_id,
          updated_at = now()
    returning *
  `,
    [
      payload.licenseKey,
      payload.email ?? null,
      payload.fullName ?? null,
      payload.tier,
      payload.status,
      payload.gumroadSaleId ?? null,
      payload.userId ?? null,
    ],
  );

  return rows[0] ?? null;
}

export async function getSubscriptionByLicense(
  licenseKey: string,
): Promise<SubscriptionRow | null> {
  const rows = await query<SubscriptionRow>(
    `select * from subscriptions where license_key = $1 limit 1`,
    [licenseKey],
  );
  return rows[0] ?? null;
}

