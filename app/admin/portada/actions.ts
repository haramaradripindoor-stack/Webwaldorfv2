'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { supabaseAdmin } from '@/lib/supabase-admin'

export type HomepageSnapshot = {
  id: string
  mode: 'draft' | 'published' | 'rollback'
  saved_by: string | null
  created_at: string
  snapshot: {
    hero_section?: Record<string, unknown>
    text_reveal?: string
    masonry_gallery?: Array<Record<string, unknown>>
  }
}

export async function saveHomepageContent(
  content: {
    hero_section?: Record<string, unknown>
    text_reveal?: string
    masonry_gallery?: Array<Record<string, unknown>>
  },
  mode: 'draft' | 'publish' = 'publish'
) {
  const auth = await requireAdmin()
  if (!auth.authorized) {
    return { success: false, error: auth.error }
  }

  const savedBy = auth.user?.email || 'admin'
  const payload = {
    hero_section: content.hero_section ?? {},
    text_reveal: content.text_reveal ?? '',
    masonry_gallery: content.masonry_gallery ?? [],
  }

  if (mode === 'publish') {
    const { error } = await supabaseAdmin
      .from('homepage_content')
      .upsert({
        id: 1,
        ...payload,
        updated_at: new Date().toISOString(),
      })

    if (error) {
      console.error('Error publishing homepage content:', error)
      return { success: false, error: error.message }
    }

    // Registrar historial sin bloquear la publicación si la tabla aún no existe
    await supabaseAdmin
      .from('homepage_content_history')
      .insert({
        mode: 'published',
        saved_by: savedBy,
        snapshot: payload,
      })
      .then(() => undefined, () => undefined)

    revalidatePath('/')
    return { success: true, mode: 'publish' as const }
  }

  const { error: draftErr } = await supabaseAdmin
    .from('homepage_content_history')
    .insert({
      mode: 'draft',
      saved_by: savedBy,
      snapshot: payload,
    })

  if (draftErr) {
    return {
      success: false,
      error:
        'Aplica la migración 20261221_lidr_admin_standard_v2.sql en Supabase para guardar borradores en la nube.',
    }
  }

  return { success: true, mode: 'draft' as const }
}

export async function getHomepageHistory(): Promise<{
  available: boolean
  items: HomepageSnapshot[]
}> {
  const auth = await requireAdmin()
  if (!auth.authorized) return { available: false, items: [] }

  const { data, error } = await supabaseAdmin
    .from('homepage_content_history')
    .select('id, mode, saved_by, created_at, snapshot')
    .order('created_at', { ascending: false })
    .limit(8)

  if (error || !data) {
    return { available: false, items: [] }
  }

  return { available: true, items: data as HomepageSnapshot[] }
}

export async function rollbackHomepageVersion(historyId: string) {
  const auth = await requireAdmin()
  if (!auth.authorized) {
    return { success: false, error: auth.error }
  }

  const { data: row, error: fetchErr } = await supabaseAdmin
    .from('homepage_content_history')
    .select('snapshot')
    .eq('id', historyId)
    .maybeSingle()

  if (fetchErr || !row?.snapshot) {
    return { success: false, error: 'Versión no encontrada en el historial.' }
  }

  const snap = row.snapshot as HomepageSnapshot['snapshot']
  const { error: upsertErr } = await supabaseAdmin.from('homepage_content').upsert({
    id: 1,
    hero_section: snap.hero_section ?? {},
    text_reveal: snap.text_reveal ?? '',
    masonry_gallery: snap.masonry_gallery ?? [],
    updated_at: new Date().toISOString(),
  })

  if (upsertErr) {
    return { success: false, error: upsertErr.message }
  }

  await supabaseAdmin
    .from('homepage_content_history')
    .insert({
      mode: 'rollback',
      saved_by: auth.user?.email || 'admin',
      snapshot: snap,
    })
    .then(() => undefined, () => undefined)

  revalidatePath('/')
  return { success: true, snapshot: snap }
}
