import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

export async function POST(req: Request) {
  try {
    const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
    if (!mpToken) {
      return new NextResponse('MercadoPago verification not configured', { status: 503 });
    }

    const body = await req.json();

    if (body.action === 'payment.created' || body.type === 'payment') {
      const paymentId = body.data?.id;
      if (!paymentId || !/^\d+$/.test(String(paymentId))) {
        return new NextResponse('Invalid payment id', { status: 400 });
      }

      const verifyRes = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId))}`, {
        headers: { Authorization: `Bearer ${mpToken}` },
        cache: 'no-store',
      });
      if (!verifyRes.ok) {
        return new NextResponse('Failed to verify payment with MercadoPago', { status: 502 });
      }

      const paymentData = await verifyRes.json();
      if (paymentData.status === 'approved') {
        console.log(`[PAYMENT WEBHOOK] Pago verificado aprobado: ${paymentId}`);
      }
    }

    return new NextResponse('Webhook recibido', { status: 200 });
  } catch (error) {
    console.error('Webhook Error:', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
