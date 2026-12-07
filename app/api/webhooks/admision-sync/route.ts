import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  LeadAdmisionRecord,
  notifyIvonne,
  pushRowToGoogleSheet,
  toSheetRowPayload,
} from '@/lib/admision-sync';

function safeSecretMatch(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Recibe Supabase Database Webhook (INSERT en public.leads_admision),
 * sincroniza el lead a Google Sheets y notifica a Ivonne sin tocar su WhatsApp.
 */
export async function POST(req: Request) {
  try {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'WEBHOOK_SECRET not configured' }, { status: 500 });
    }

    const authHeader = req.headers.get('authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const provided = req.headers.get('x-webhook-secret') || bearer;

    if (!safeSecretMatch(provided, secret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    // Soporta payload estándar de Supabase Webhook ({ type, table, record }) o envío directo ({ lead })
    if (body?.type && body.type !== 'INSERT') {
      return NextResponse.json({ skipped: true, reason: `Evento ${body.type} ignorado` });
    }

    const record: LeadAdmisionRecord | undefined = body?.record || body?.lead;
    if (!record || !record.nombre_apoderado) {
      return NextResponse.json({ error: 'Missing lead record' }, { status: 400 });
    }

    const row = toSheetRowPayload(record);
    const sheetResult = await pushRowToGoogleSheet(row);

    // /api/leads ya envía email por Resend para Formulario Web y Formulario Completo;
    // para evitar correos dobles, solo avisamos aquí si viene de otros canales (WhatsApp, IG, manual)
    // o si ya está activado Telegram push.
    const origen = (record.origen || '').toLowerCase();
    const alreadyEmailedByFormRoute = origen === 'formulario web' || origen === 'formulario completo';
    const notifyResult = alreadyEmailedByFormRoute && !process.env.IVONNE_TELEGRAM_CHAT_ID
      ? { emailSent: false, telegramSent: false }
      : await notifyIvonne(row);

    return NextResponse.json({
      ok: true,
      sheet: sheetResult,
      notify: notifyResult,
    });
  } catch (err: any) {
    console.error('[AdmisionSync] Error:', err);
    return NextResponse.json({ error: err?.message || 'Internal error' }, { status: 500 });
  }
}
