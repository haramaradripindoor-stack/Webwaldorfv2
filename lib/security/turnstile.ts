export interface TurnstileVerificationResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Turnstile solo se exige cuando tanto la Site Key pública como la Secret Key
 * están configuradas; evita bloquear envíos si solo se cargó una llave.
 */
export function isTurnstileEnabled(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY?.trim() &&
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  );
}

export function isHoneypotTriggered(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export function extractTurnstileToken(
  payload: Record<string, unknown> | FormData
): string | null {
  if (typeof FormData !== 'undefined' && payload instanceof FormData) {
    const raw =
      payload.get('cf-turnstile-response') ?? payload.get('turnstile_token');
    return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
  }

  const record = payload as Record<string, unknown>;
  const raw = record.turnstile_token ?? record['cf-turnstile-response'];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null;
}

export function getClientIpFromHeaders(headerSource: Headers): string | undefined {
  const cfIp = headerSource.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const forwarded = headerSource.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  return headerSource.get('x-real-ip')?.trim() || undefined;
}

export async function verifyTurnstileToken({
  token,
  remoteIp,
}: {
  token?: string | null;
  remoteIp?: string;
}): Promise<TurnstileVerificationResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();

  if (!secret || !siteKey) {
    return { ok: true, skipped: true };
  }

  const cleanToken = token?.trim();
  if (!cleanToken) {
    return {
      ok: false,
      error: 'Completa la verificación anti-spam e intenta nuevamente.',
    };
  }

  const body = new URLSearchParams({
    secret,
    response: cleanToken,
  });
  if (remoteIp) {
    body.set('remoteip', remoteIp);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      // No bloquear apoderados reales si Cloudflare siteverify presenta caída temporal
      console.error('[Turnstile] HTTP error en siteverify:', response.status);
      return { ok: true, skipped: true };
    }

    const result = (await response.json()) as {
      success?: boolean;
      'error-codes'?: string[];
    };

    if (result.success) {
      return { ok: true, skipped: false };
    }

    console.warn('[Turnstile] Token rechazado:', result['error-codes']);
    return {
      ok: false,
      error: 'La verificación anti-spam expiró o no es válida. Intenta nuevamente.',
    };
  } catch (err) {
    // Fail-open ante corte de red hacia Cloudflare; honeypot sigue protegiendo
    console.error('[Turnstile] Error de red en siteverify:', err);
    return { ok: true, skipped: true };
  }
}
