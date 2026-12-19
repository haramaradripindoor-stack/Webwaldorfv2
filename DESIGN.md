# DESIGN.md — Colegio Waldorf Trekan (Agent-Ready Design System)

> Contrato visual, editorial y estructural de `Webwaldorfv2` para diseñadores y agentes de IA. Basado en tokens reales de `app/globals.css`.

## 1. Visual Theme & Atmosphere
- **Dirección:** Orgánica, noble y cálida (estética de papel acuarela prensado en frío), fiel a la pedagogía Waldorf en Puerto Varas.
- **Directriz Editorial (Universal vs Local):** Al referirse a principios pedagógicos, neurociencia o historia antroposófica usar **"una Escuela Waldorf"** / **"las Escuelas Waldorf"**. Reservar **"Colegio Waldorf Trekan"** para hechos locales, admisión, equipo y territorio en Puerto Varas.

## 2. Color Palette & Tokens (`app/globals.css`)
| Token CSS | Valor | Rol |
| :--- | :--- | :--- |
| `--color-waldorf-cream` | `#FAF9F6` | Lienzo principal (60%) |
| `--color-waldorf-paper` | `#FDFBF7` | Superficies editoriales y tarjetas |
| `--color-waldorf-moss` | `#1A3526` | Color institucional primario y titulares (WCAG AA) |
| `--color-waldorf-sage` | `#527361` | Acentos secundarios, estados actualizados y bordes suaves |
| `--color-waldorf-terracotta` | `#A84126` | Acento editorial cálido y fechas |
| `--color-waldorf-mustard` | `#946820` | CTA de conversión (`--action-cta-bg`) |
| `--color-waldorf-premium-forest` | `#263A24` | Secciones profundas de contraste |
| `--color-waldorf-premium-ivory` | `#F4EEDF` | Texto/superficie inversa cálida |
| `--color-waldorf-premium-gold` | `#D9A940` | Destacados puntuales |
| `--color-waldorf-text` / `--color-waldorf-text-light` | `#1C1B1A` / `#484542` | Tinta principal y secundaria |

## 3. Typography (`app/globals.css` & `app/layout.tsx`)
| Token CSS | Familia | Uso |
| :--- | :--- | :--- |
| `--font-sans` | `Nunito Sans` | Cuerpo de texto, UI y navegación |
| `--font-serif` | `Merriweather` (Light en `h1`/`h2`) | Titulares editoriales y diario |
| `--font-antroposofia` | `Antroposofia` (`/fonts/antroposofia.woff2`) | Acento identitario puntual |

## 4. Component Stylings & Accessibility
- **Skip link:** `#main-content` en `app/layout.tsx` con foco visible `ring-[#EBBA7A]`.
- **Tokens semánticos de botón:** `--action-primary-bg` (`--color-waldorf-moss`), `--action-cta-bg` (`--color-waldorf-mustard`), `--radius-pill: 9999px`, `--radius-card: 24px`.
- **Textura:** `.awwwards-noise` sutil en background, sin romper legibilidad WCAG AA (> 4.5:1).

## Agent Usage Contract (When-to-Use & Slots)
| Patrón / Componente | Cuándo usar | Cuándo NO usar | Slots / Props obligatorios |
| :--- | :--- | :--- | :--- |
| **Artículo de Diario (`app/noticias/[slug]`)** | Noticias y reflexiones pedagógicas con Schema `BlogPosting`. | Nunca igualar `dateModified` a `datePublished` ignorando `last_reviewed_at` o `updated_at`. | `publishedIso`, `modifiedIso`, `<time dateTime>`, chip `Actualizado` si difiere > 24h. |
| **`trackLeadConversion()`** (`lib/tracking.ts`) | Envío exitoso de formularios de admisión/arancel (dedup CAPI + GA4). | No enviar datos sensibles de menores/apoderados a GA4/dataLayer. | `content_name`, adjunta automáticamente `ai_referrer` e `is_ai_referrer`. |
| **Directriz Anti-Slop (`npm run lint:slop`)** | Ejecutar antes de cada commit que toque UI o estilos. | No introducir colores neón, estética gamer ni `bg-blue-600`. | Usar tokens `--color-waldorf-*`. |
