import { type NextRequest, type NextFetchEvent } from 'next/server'
import { updateSession } from './utils/supabase/middleware'

const AI_BOT_SIGNATURES: Array<{ name: string; pattern: RegExp }> = [
  { name: 'OAI-SearchBot', pattern: /OAI-SearchBot/i },
  { name: 'ChatGPT-User', pattern: /ChatGPT-User/i },
  { name: 'GPTBot', pattern: /GPTBot/i },
  { name: 'PerplexityBot', pattern: /PerplexityBot/i },
  { name: 'ClaudeBot', pattern: /ClaudeBot|Claude-Web|anthropic-ai/i },
  { name: 'Google-Extended', pattern: /Google-Extended/i },
  { name: 'Applebot-Extended', pattern: /Applebot-Extended/i },
]

function detectAiBot(ua: string | null): string | null {
  if (!ua) return null
  for (const bot of AI_BOT_SIGNATURES) {
    if (bot.pattern.test(ua)) return bot.name
  }
  return null
}

function logBotCrawl(botName: string, pathname: string, ua: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) return

  return fetch(`${supabaseUrl}/rest/v1/ai_bot_crawls`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      bot_name: botName,
      path: pathname.slice(0, 200),
      user_agent: ua.slice(0, 240),
    }),
    signal: AbortSignal.timeout(400),
  }).catch(() => undefined)
}

export async function middleware(request: NextRequest, event?: NextFetchEvent) {
  const pathname = request.nextUrl.pathname

  if (
    request.method === 'GET' &&
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/api') &&
    !pathname.startsWith('/login')
  ) {
    const ua = request.headers.get('user-agent')
    const botName = detectAiBot(ua)
    if (botName && ua) {
      const task = logBotCrawl(botName, pathname, ua)
      if (task && event && typeof event.waitUntil === 'function') {
        event.waitUntil(task)
      }
    }
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm|woff2)$).*)',
  ],
}
