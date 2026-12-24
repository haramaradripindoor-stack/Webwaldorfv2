'use server'

import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function revalidateNoticiasAction(slug?: string) {
  const auth = await requireAdmin()
  if (!auth.authorized) return { success: false }

  revalidatePath('/')
  revalidatePath('/noticias', 'layout')
  if (slug) {
    revalidatePath(`/noticias/${slug}`)
  }
  return { success: true }
}
