import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { upsertSubscription } from '@/lib/payments';
import { parseGumroadProductIdentifier } from '@/lib/gumroad';

type GumroadWebhookPayload = {
  product_name?: string;
  product_id?: string;
  product_permalink?: string;
  email?: string;
  purchaser_id?: string;
  full_name?: string;
  purchase_id?: string;
  price?: string;
  license_key?: string;
  sale_timestamp?: string;
  variants?: string;
  refunded?: string;
  dispute_won?: string;
  cancel_url?: string;
  subscription_status?: string;
};

export async function POST(req: NextRequest) {
  const body = await req.formData();
  const payload: GumroadWebhookPayload = Object.fromEntries(
    Array.from(body.entries()) as [string, string][],
  );

  const { productId, permalink } = parseGumroadProductIdentifier(env.GUMROAD_PRODUCT_ID);

  if (productId && payload.product_id && payload.product_id !== productId) {
    return NextResponse.json({ error: 'Unknown product' }, { status: 400 });
  }

  if (!productId && permalink && payload.product_permalink && payload.product_permalink !== permalink) {
    return NextResponse.json({ error: 'Unknown product' }, { status: 400 });
  }

  if (!payload.license_key) {
    return NextResponse.json({ error: 'Missing license key' }, { status: 400 });
  }

  try {
    const status =
      payload.subscription_status === 'cancelled' || payload.refunded === 'true'
        ? 'inactive'
        : 'active';

    await upsertSubscription({
      licenseKey: payload.license_key,
      email: payload.email,
      fullName: payload.full_name,
      tier: 'pro',
      status,
      gumroadSaleId: payload.purchase_id,
      userId: payload.purchaser_id,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Gumroad webhook error', error);
    return NextResponse.json({ error: 'Failed to persist webhook' }, { status: 500 });
  }
}

