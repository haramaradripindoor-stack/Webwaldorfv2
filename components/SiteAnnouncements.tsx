'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';

export interface SiteAnnouncement {
  id: string;
  title: string;
  badge?: string;
  body: string;
  image_url?: string;
  mode: 'bar' | 'modal' | 'both';
  scope: 'global' | 'routes';
  routes: string[];
  frequency: 'always' | 'once_session' | 'once_day' | 'every_n_days' | 'once_ever';
  frequency_days: number;
  delay_seconds: number;
  cta_label?: string;
  cta_href?: string;
  dismiss_label?: string;
  starts_at?: string | null;
  ends_at?: string | null;
  is_active: boolean;
  priority: number;
}

function matchesRoute(announcement: SiteAnnouncement, pathname: string): boolean {
  if (announcement.scope === 'global') return true;
  const routes = announcement.routes || [];
  return routes.some((r) => {
    if (r.endsWith('/*')) {
      const prefix = r.slice(0, -1);
      return pathname.startsWith(prefix);
    }
    return pathname === r;
  });
}

function isWithinDates(announcement: SiteAnnouncement): boolean {
  const now = Date.now();
  if (announcement.starts_at && new Date(announcement.starts_at).getTime() > now) return false;
  if (announcement.ends_at && new Date(announcement.ends_at).getTime() < now) return false;
  return true;
}

function shouldDisplayByFrequency(announcement: SiteAnnouncement, suffix: 'bar' | 'modal'): boolean {
  if (typeof window === 'undefined') return false;
  if (announcement.frequency === 'always') return true;
  const key = `trekan_ann_${announcement.id}_${suffix}`;
  try {
    if (announcement.frequency === 'once_session') {
      return window.sessionStorage.getItem(key) !== '1';
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) return true;
    if (announcement.frequency === 'once_ever') return false;
    const lastTs = Number(raw);
    if (!Number.isFinite(lastTs)) return true;
    const days = announcement.frequency === 'once_day' ? 1 : Math.max(1, announcement.frequency_days || 3);
    return Date.now() - lastTs >= days * 24 * 60 * 60 * 1000;
  } catch {
    return true;
  }
}

function markDismissed(announcement: SiteAnnouncement, suffix: 'bar' | 'modal') {
  if (typeof window === 'undefined') return;
  const key = `trekan_ann_${announcement.id}_${suffix}`;
  try {
    if (announcement.frequency === 'once_session') {
      window.sessionStorage.setItem(key, '1');
    } else if (announcement.frequency !== 'always') {
      window.localStorage.setItem(key, String(Date.now()));
    }
  } catch {
    // ignore storage errors
  }
}

export default function SiteAnnouncements() {
  const pathname = usePathname() || '/';
  const [barItem, setBarItem] = useState<SiteAnnouncement | null>(null);
  const [modalItem, setModalItem] = useState<SiteAnnouncement | null>(null);

  const isAdminRoute = pathname.startsWith('/admin') || pathname.startsWith('/login');

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    fetch('/api/admin/announcements', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.items) return;
        const list = (data.items as SiteAnnouncement[]).filter(
          (a) => a.is_active && isWithinDates(a) && matchesRoute(a, pathname)
        );

        const nextBar = list.find(
          (a) => (a.mode === 'bar' || a.mode === 'both') && shouldDisplayByFrequency(a, 'bar')
        );
        setBarItem(nextBar || null);

        const nextModal = list.find(
          (a) => (a.mode === 'modal' || a.mode === 'both') && shouldDisplayByFrequency(a, 'modal')
        );
        if (nextModal) {
          const delayMs = Math.max(0, nextModal.delay_seconds || 0) * 1000;
          timer = setTimeout(() => {
            if (active) setModalItem(nextModal);
          }, delayMs);
        } else {
          setModalItem(null);
        }
      })
      .catch(() => {
        // silent
      });

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [pathname, isAdminRoute]);

  if (isAdminRoute) return null;

  const closeBar = () => {
    if (barItem) markDismissed(barItem, 'bar');
    setBarItem(null);
  };

  const closeModal = () => {
    if (modalItem) markDismissed(modalItem, 'modal');
    setModalItem(null);
  };

  const isExternal = (href?: string) => Boolean(href && /^(https?:\/\/|mailto:|tel:)/i.test(href));

  return (
    <>
      {barItem && (
        <div className="relative z-[60] bg-[#1B2B24] text-[#FAF8F5] border-b border-white/10 px-4 py-2.5 text-xs sm:text-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 pr-8 text-center">
            {barItem.badge && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[var(--color-waldorf-terracotta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <Sparkles className="h-3 w-3" /> {barItem.badge}
              </span>
            )}
            <span className="font-medium">
              <strong className="font-serif">{barItem.title}</strong>
              {barItem.body ? ` — ${barItem.body}` : ''}
            </span>
            {barItem.cta_label && barItem.cta_href && (
              isExternal(barItem.cta_href) ? (
                <a
                  href={barItem.cta_href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-waldorf-mustard)] px-3 py-1 text-xs font-bold text-[#1a2e25] hover:opacity-90"
                >
                  {barItem.cta_label} <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <Link
                  href={barItem.cta_href}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-waldorf-mustard)] px-3 py-1 text-xs font-bold text-[#1a2e25] hover:opacity-90"
                >
                  {barItem.cta_label} <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )
            )}
            <button
              type="button"
              onClick={closeBar}
              aria-label="Cerrar barra de aviso"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {modalItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[85] flex items-center justify-center bg-[#0B1710]/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--color-waldorf-sage)]/30 bg-[var(--color-waldorf-paper)] text-[var(--color-waldorf-moss)] shadow-2xl">
            <button
              type="button"
              onClick={closeModal}
              aria-label="Cerrar aviso"
              className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition"
            >
              <X className="h-4 w-4" />
            </button>

            {modalItem.image_url && (
              <div className="relative h-52 w-full bg-[var(--color-waldorf-cream)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={modalItem.image_url}
                  alt={modalItem.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-4 p-6 sm:p-8">
              {modalItem.badge && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-waldorf-moss)]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[var(--color-waldorf-moss)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--color-waldorf-terracotta)]" />
                  {modalItem.badge}
                </span>
              )}
              <h3 className="font-serif text-2xl sm:text-3xl font-bold leading-tight">
                {modalItem.title}
              </h3>
              {modalItem.body && (
                <p className="text-sm sm:text-base leading-relaxed text-[var(--color-waldorf-text-light)]">
                  {modalItem.body}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {modalItem.cta_label && modalItem.cta_href ? (
                  isExternal(modalItem.cta_href) ? (
                    <a
                      href={modalItem.cta_href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={closeModal}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--color-waldorf-terracotta)] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90"
                    >
                      {modalItem.cta_label} <ArrowUpRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <Link
                      href={modalItem.cta_href}
                      onClick={closeModal}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--color-waldorf-terracotta)] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:opacity-90"
                    >
                      {modalItem.cta_label} <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-full border border-[var(--color-waldorf-sage)]/30 px-5 py-2.5 text-xs font-semibold text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)]"
                >
                  {modalItem.dismiss_label || 'Cerrar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
