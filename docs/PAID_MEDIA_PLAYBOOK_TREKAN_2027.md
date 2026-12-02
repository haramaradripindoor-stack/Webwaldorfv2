# Playbook Práctico Paid Media + IA + MCP — Colegio Waldorf Trekan (2027)

Guía operativa diseñada para dominar el estándar completo de **Paid Media (Meta Ads + Google Ads + GA4 + CAPI + Looker + Agentes/MCP)** usando como laboratorio real **Colegio Waldorf Trekan** (`www.colegiowaldorftrekan.cl`, cuenta Meta `act_179839693305358`, GTM `GTM-NWT7GVSD`, GA4 `G-WNCT5SCLQ9`).

---

## 1. Línea Base Auditada (Estado Técnico Actual)

* **GTM & GA4 en vivo:** `GTM-NWT7GVSD` carga `G-WNCT5SCLQ9` (`page_view` HTTP 204 en `/` y `/admision`).
* **Meta Pixel & CAPI:** Pixel `1351193506984796` activo en cliente + AWS CAPI Gateway + CAPI server-side (`app/api/leads/route.ts`).
* **Deduplicación & Match Quality:** `lib/tracking.ts` genera un `event_id` único compartido entre `fbq('track', 'Lead', ..., { eventID })` y `fireMetaCAPI` (`event_id`, `_fbp`, `_fbc`, teléfono normalizado `569...`, `country: cl`), además de empujar `generate_lead` a `dataLayer` y capturar clics en `wa.me` con `Contact` (`components/TrackingListener.tsx`).
* **Pendiente de credencial Meta Ads:** `META_MANAGEMENT_TOKEN` en `.env.local` expiró por cierre de sesión de usuario; debe reemplazarse por un **System User Token** permanente en Meta Business Manager con permisos `ads_read` y `ads_management`.

---

## 2. Meta Ads — Estructura de Testing Creativo (Presupuesto Inicial: \$6.000–\$10.000 CLP/día)

### Arquitectura de Campaña (`OUTCOME_LEADS` o `OUTCOME_TRAFFIC` optimizado a Lead)
1. **Campaña:** `[TREKAN] Admisión 2027 - Testing Creativo Cuenca del Lago` (presupuesto a nivel de AdSet/ABO para forzar gasto parejo por test).
2. **AdSet 1 — Frío Hiperlocal (Puerto Varas + 25 km):**
   * Edad `28–46`, Frutillar / Llanquihue / Puerto Varas / Puerto Montt norte.
   * `advantage_audience: 0` para no fugar presupuesto fuera de Los Lagos.
3. **AdSet 2 — Retargeting BoFu (`30 días`):**
   * Visitantes de `colegiowaldorftrekan.cl` + interactuadores IG 90d + listas de prospectos (`inject_custom_audiences.js`).

### Matriz de Hipótesis Creativas (4 Ángulos en Paralelo)
| ID | Formato | Gancho (primeros 3s / titular) | Hipótesis | Métrica Primaria |
| :--- | :--- | :--- | :--- | :--- |
| `CR-01` | Reel 9:16 (15s) | *"¿Tus hijos pasan el recreo mirando cemento o bosque?"* | El contraste pantallas/naturaleza genera mayor **Hook Rate (>25%)** en padres 28–40. | Hook Rate, CTR, CPL |
| `CR-02` | Reel 9:16 (12s) | *"Así empieza la mañana en Jardín Trekan (3 a 5 años)"* (pan + ronda) | Mostrar ritmo y calidez reduce fricción antes de pedir visita. | CPL (`<= $7.000 CLP`) |
| `CR-03` | Carrusel 4:5 | *"4 razones por las que familias de Puerto Varas eligen Waldorf"* | Educar en progresión curricular (Jardín a 8° Básico) filtra curiosos y sube calidad del lead. | CTR enlace (`>= 1.5%`) |
| `CR-04` | Estático BoFu | *"Admisión 2027 · Agenda tu encuentro de bienvenida en Parque Ivian"* | CTA directo con foto real de la casona convierte tráfico tibio al menor CPL. | Tasa de Lead -> Entrevista |

### Reglas de Decisión Semanal (Cada 72h / 7 días)
* **Matar anuncio:** Si gastó `>= 2x CPL objetivo` (ej. \$14.000 CLP) con `0 leads` o `CTR < 0.8%`.
* **Iterar gancho:** Si `CTR >= 1.5%` pero `0 leads`, el anuncio atrae clic pero la landing `/admision` no convierte (revisar copy/fold).
* **Escalar ganador:** Duplicar ganador a AdSet de escala o subir presupuesto `+20%` cada 48–72h.

---

## 3. Google Ads Search — Blueprint para Trekan

Trekan capta intención activa de búsqueda local (padres recién llegados a Puerto Varas o buscando alternativa pedagógica). No usar Performance Max ni Shopping aquí porque no hay feed de SKU físico.

### Estructura Recomendada (\$5.000–\$8.000 CLP/día)
* **Campaña:** `[SEARCH] Trekan - Admisión Puerto Varas 2027`
* **Objetivo:** Leads (`generate_lead` importado desde GA4 `G-WNCT5SCLQ9` o etiqueta Google Ads vía `GTM-NWT7GVSD`).
* **Redes:** Solo Búsqueda de Google (**desactivar** Red de Display y Socios de búsqueda al inicio).
* **Ubicación:** Presencia en Puerto Varas, Llanquihue, Frutillar, Puerto Montt ("Presencia: personas que se encuentran en tus ubicaciones objetivo").

#### Grupos de Anuncios (Concordancia de Frase `"..."` y Exacta `[...]`)
1. **Grupo 1 — Pedagogía Waldorf (Alta Intención):**
   * `[colegio waldorf puerto varas]` · `"colegio waldorf puerto varas"` · `"escuela waldorf los lagos"` · `"jardin waldorf puerto varas"` · `"colegio trekan"`
2. **Grupo 2 — Alternativa Educativa Local:**
   * `"colegios en puerto varas"` · `"educacion alternativa puerto varas"` · `"colegio sin pantallas puerto varas"` · `"admision colegio puerto varas 2027"`
3. **Grupo 3 — Jardín / Preescolar:**
   * `"jardin infantil puerto varas"` · `"jardin infantil naturaleza puerto varas"` · `"kinder puerto varas"`

#### Palabras Negativas Obligatorias (Nivel Campaña)
`gratis`, `municipal`, `subvencionado`, `trabajo`, `empleo`, `curriculum`, `sueldo`, `profesor oferta`, `pdf`, `ppt`, `resumen`, `rudolf steiner biografia`, `universidad`, `online`, `santiago`, `valdivia`, `temuco`.

#### Anuncio Responsivo de Búsqueda (RSA — Ejemplo Base)
* **Titulares (máx 30 chars):**
  1. `Colegio Waldorf Trekan`
  2. `Admisión 2027 Puerto Varas`
  3. `Jardín a 8° Básico en Bosque`
  4. `Educación Viva sin Pantallas`
  5. `Agenda tu Visita a Parque Ivian`
* **Descripciones (máx 90 chars):**
  1. `Pedagogía Waldorf en Puerto Varas para niños de 3 a 14 años. Conoce el colegio hoy.`
  2. `Grupos contenidos, naturaleza y ritmo orgánico. Postula online en 2 minutos.`
* **URL Final:** `https://www.colegiowaldorftrekan.cl/admision?utm_source=google&utm_medium=cpc&utm_campaign=search_admision_2027`

---

## 4. Módulo Práctica E-Commerce (Google Shopping + Performance Max)

Cuando apliques esto a una tienda Shopify/Next.js (como el caso **PedalCity** que revisamos o un e-commerce de cliente):
1. **Google Merchant Center (GMC):** Conectar feed de productos (`id`, `title` = `[Marca + Tipo + Modelo + Color/Talla]`, `price` en CLP, `availability`, `gtin`/`identifier_exists`, `image_link` limpia sin texto promocional encima).
2. **Tracking E-Commerce Obligatorio:** `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (con `value` exacto en CLP + `transaction_id` para deduplicar).
3. **Estructura PMax vs. Shopping Estándar:**
   * Usar **PMax** segmentada por **margen o categoría rentable** (ej. *Patines Infantiles* vs *Bicicletas*), agregando lista de **marca negativa** si quieres medir adquisición real de clientes nuevos sin inflar el ROAS con búsquedas de tu propio nombre.
   * Métrica de corte: **ROAS mínimo de equilibrio** = `1 / Margen Bruto` (ej. si el margen es 35%, tu break-even ROAS es `2.85x`; nunca escales bajo eso).

---

## 5. Reportería Looker Studio + Excel + Auditoría MCP

### Flujo semanal (10 minutos)
1. Ejecutar `node scripts/trekan_paid_media_report.mjs` -> genera:
   * `reports/trekan_paid_media_report.xlsx` (para directorio/reunión con Ivonne y Felipe).
   * `reports/trekan_looker_leads.csv` y `reports/trekan_looker_ads.csv` (para subir/sincronizar en Google Sheets conectado a **Looker Studio**).
2. Bloques mínimos del tablero Looker Studio:
   * **Scorecards:** Inversión Total (CLP), Leads Totales, CPL (CLP), Tasa Visita->Lead (`%`), Leads Matriculados.
   * **Tendencia semanal:** Gasto vs. Leads por semana.
   * **Desglose por Origen/Ángulo:** `Formulario Web`, `Formulario Completo`, `IG Story`, `Boton WhatsApp`, `google/cpc`.
   * **Salud del Embudo CRM:** `nuevo` -> `entrevista` -> `evaluacion` -> `matriculado`.
3. Consultar al agente vía **MCP local** (`scripts/trekan_ads_mcp.mjs`):
   * `trekan_audit_campaigns` -> detecta anuncios con bajo CTR o CPL disparado.
   * `trekan_funnel_metrics` -> cruza leads reales de Supabase contra lo reportado por Meta/GA4.
   * `trekan_pixel_health` -> valida estado del Pixel y tokens antes de activar campañas.
