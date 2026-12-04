import crypto from 'crypto';
import { NextResponse } from 'next/server';

function safeBearerMatch(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader) return false;
  const expected = `Bearer ${expectedSecret}`;
  const a = crypto.createHash('sha256').update(authHeader).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    const authHeader = request.headers.get('authorization');
    if (!safeBearerMatch(authHeader, secret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await request.json();

    // Aquí se puede procesar el evento (ej: un nuevo contacto, un cambio en supabase)
    console.log('Recibido webhook de automatización:', payload);

    return NextResponse.json({ success: true, message: 'Webhook procesado correctamente' }, { status: 200 });
  } catch (error) {
    console.error('Error procesando webhook:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
