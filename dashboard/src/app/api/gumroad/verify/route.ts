import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';
import { getSubscriptionByLicense, upsertSubscription } from '@/lib/payments';
import { parseGumroadProductIdentifier } from '@/lib/gumroad';

type VerifyBody = {
  licenseKey?: string;
  email?: string;
};

type GumroadVerifyResponse = {
  success: boolean;
  purchase?: {
    id: string;
    product_id: string;
    email: string;
    full_name: string;
    user_id: string;
    refunded: boolean;
    cancelled: boolean;
    created_at: string;
    price: number;
    quantity: number;
    variants?: string;
  };
  license_key?: {
    key: string;
    uses: number;
    user_id?: string;
  };
  message?: string;
};

export async function POST(req: NextRequest) {
  let body: VerifyBody;
  try {
    body = (await req.json()) as VerifyBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (!body.licenseKey) {
    return NextResponse.json({ error: 'licenseKey is required' }, { status: 400 });
  }

  const existing = await getSubscriptionByLicense(body.licenseKey);
  if (existing) {
    return NextResponse.json({
      valid: existing.status === 'active',
      tier: existing.tier,
      subscription: existing,
    });
  }

  const { productId, permalink } = parseGumroadProductIdentifier(env.GUMROAD_PRODUCT_ID);

  try {
    const gumroadResponse = await fetch(env.GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        ...(productId ? { product_id: productId } : {}),
        ...(permalink ? { product_permalink: permalink } : {}),
        license_key: body.licenseKey,
        increment_uses_count: 'false',
      }),
    });

    const data = (await gumroadResponse.json()) as GumroadVerifyResponse;

    if (!data.success || !data.purchase) {
      return NextResponse.json(
        { valid: false, error: data.message ?? 'License not found' },
        { status: 400 },
      );
    }

    const subscription = await upsertSubscription({
      licenseKey: body.licenseKey,
      email: data.purchase.email ?? body.email,
      fullName: data.purchase.full_name,
      tier: 'pro',
      status: data.purchase.cancelled ? 'inactive' : 'active',
      gumroadSaleId: data.purchase.id,
      userId: data.purchase.user_id ?? data.license_key?.user_id ?? null,
    });

    return NextResponse.json({
      valid: true,
      tier: subscription?.tier ?? 'pro',
      subscription,
    });
  } catch (error) {
    console.error('Gumroad verify error', error);
    return NextResponse.json(
      { error: 'Could not verify license' },
      { status: 500 },
    );
  }
}

