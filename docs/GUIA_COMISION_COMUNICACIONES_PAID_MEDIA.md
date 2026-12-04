# Guía Operativa de Publicidad Digital (Paid Media) — Comisión de Comunicaciones Trekan

> **Objetivo de esta guía:** Que cualquier integrante de la Comisión de Comunicaciones (sin conocimientos previos de marketing digital) entienda cómo funciona nuestra máquina de captación de familias para **Admisión 2027**, qué está corriendo hoy, qué **no** debe tocarse nunca, y cómo trabajar con estándar profesional de agencia.

---

## 1. La foto completa: ¿Cómo llega una familia desde Instagram hasta la matrícula?

En publicidad digital profesional no se "promocionan publicaciones al azar". Todo funciona como un circuito de **5 pasos medibles**:

1. **El Anuncio (Meta Ads: Instagram + Facebook):** Una familia en Puerto Varas / Cuenca del Lago ve un Reel real de Trekan y hace clic en *"Más información"*.
2. **La Página de Destino (`colegiowaldorftrekan.cl/admision`):** En vez de mandar a la gente a comentar "info" en Instagram, la mandamos directo al formulario de admisión web.
3. **Medición Doble (Pixel + CAPI + GA4):** Cuando el apoderado envía el formulario, nuestra web le avisa automáticamente a **Meta** (vía Pixel del navegador + API de Conversiones desde el servidor, sin duplicar) y a **Google Analytics 4 (`G-WNCT5SCLQ9`)** que se consiguió un **Lead** (familia interesada real).
4. **Atención Humana (CRM + Ivonne):** Los datos quedan guardados en la base de admisión para que Ivonne contacte a la familia, agende entrevista/encuentro de bienvenida y haga seguimiento.
5. **Optimización Inteligente:** Como Meta recibe la confirmación de quién llenó el formulario, su algoritmo aprende qué perfil de apoderado sí postula y busca familias parecidas.

---

## 2. ¿Cómo se ordena Meta Ads Manager? (Los 3 pisos)

Cuando abras el Administrador de Anuncios verás 3 pestañas de izquierda a derecha. Imagínalas como una carpeta dentro de otra:

| Piso | Nombre real hoy en Trekan | Qué controla | Estado actual |
| :--- | :--- | :--- | :--- |
| **1. Campaña** *(El "Para qué")* | `[TREKAN] Admisión 2027 - Leads Web Cuenca del Lago` | El objetivo: **Conseguir clientes potenciales (`Leads`) en la web**, no solo "me gusta". | **Activa** (`1` sola campaña activa para no dividir presupuesto) |
| **2. Conjunto de Anuncios** *(El "A quién, dónde y cuánto")* | `ADV+ UNIFICADO - Cuenca del Lago (Base 326 + LAL 3% + Web + IG + FB)` | Presupuesto (`$6.000 CLP/día`), zona (**Puerto Varas + 25 km**), edad sugerida (`28–46`) y **7 públicos unificados** con **Público Advantage+** y **Ubicaciones Advantage+**. | **Activo** (Puntuación de oportunidad: `100`) |
| **3. Anuncios** *(El "Qué ven")* | `AD-01 \| Reel Oficial 48s \| Refugio sin Pantallas`<br>`AD-02 \| Reel Orgánico 64s \| Vida Real en Trekan` | Los videos, textos y el botón *"Más información"* que apunta a `colegiowaldorftrekan.cl/admision`. Compiten entre sí para que Meta muestre más el ganador. | **Ambos Activos** |

### ¿Qué son los 7 Públicos que unimos?
En vez de dejar públicos separados compitiendo entre sí con poco dinero, alimentamos al algoritmo con **todas nuestras señales reales juntas**:
1. **Base Completa Unificada (`326` contactos):** familias históricas (2024–2026) + postulantes de la web, subidos de forma **cifrada (SHA-256)** para proteger la privacidad.
2. **Público Similar 3% Chile (`Lookalike`):** personas de Chile que se parecen estadísticamente a nuestras familias actuales.
3. **Visitantes Web (`180 días`):** quienes entraron a `colegiowaldorftrekan.cl` y aún no postulan.
4. **Engagement Instagram (`365 días`):** quienes dieron like, comentaron, guardaron o visitaron `@waldorftrekanpv`.
5. **Engagement Facebook (`365 días`):** quienes interactuaron con nuestra página de Facebook.
6. **+ 2 listas históricas previas** de respaldo.

Todo eso vive dentro de **Puerto Varas + 25 km** (Puerto Varas, Llanquihue, Frutillar, Puerto Montt norte) con **Advantage+** encendido para que Meta priorice a quienes ya nos conocen y a la vez encuentre familias nuevas en la zona sin quedarse sin alcance.

---

## 3. Reglas de Oro: Qué NO hacer nunca (Cuidado Operativo)

1. **NO activar "Aplicación automática" de recomendaciones en Meta:** Si aparece el botón azul *"Configurar aplicación automática"*, **ciérralo con la `X`**. Si lo activas, Meta cambia presupuestos o públicos sin pedir permiso.
2. **NO encender las campañas antiguas en paralelo:** En la cuenta aparecen ~29 campañas viejas en estado `Desactivado`. **Déjalas apagadas.** Con `$6.000 CLP/día`, encender más campañas divide el presupuesto y encarece cada familia interesada.
3. **NO conectar el WhatsApp personal de Ivonne a la API / "Mensajes de marketing de WhatsApp":**
   - Si ves una tarjeta en Meta que dice *"Termina de configurar los mensajes de marketing de WhatsApp"* con un número `+1 555-454-2192` (número ficticio de prueba de Meta), **ignórala**.
   - **Importante:** Registrar un número personal en la API de WhatsApp **inhabilita la app normal de WhatsApp en el celular de esa persona**. Ivonne debe seguir respondiendo desde el flujo web/personal como siempre. Si algún día el colegio automatiza WhatsApp o hace pauta directa a WhatsApp, debe comprarse un **chip exclusivo del colegio**.
4. **NO apretar el botón azul "Promocionar publicación" desde Instagram:** Eso gasta plata optimizando para likes o visitas al perfil, no para formularios de admisión. Toda inversión pagada se hace desde el **Administrador de Anuncios**.
5. **Privacidad estricta (Cero filtración de datos):** Nunca subir excels con correos o teléfonos de apoderados a chats de IA abiertos o carpetas públicas. Todo cruce de audiencias se realiza cifrando los datos localmente con `scripts/sync_trekan_audiences.mjs`.

---

## 4. Rutina Semanal de la Comisión (15 minutos cada lunes y jueves)

### Paso 1: Revisar bien las fechas en Ads Manager
Arriba a la derecha del Administrador de Anuncios hay un selector de fecha. Por defecto a veces muestra hasta ayer (`2 nov - 1 dic`). Cámbialo siempre a **Últimos 7 días** o **Hoy** antes de sacar conclusiones.

### Paso 2: Mirar solo 4 métricas clave (en español claro)

| Métrica | Qué significa | Meta sana para Trekan |
| :--- | :--- | :--- |
| **Gasto + Impresiones** | Cuánto se invirtió y cuántas veces se mostró el video. | Que ambos anuncios reciban entregas estables. |
| **CTR (Porcentaje de clics)** | De cada 100 veces que se muestra el anuncio, cuántos hacen clic hacia la web. | Ideal **`>= 1%` – `1.5%`**. Si es `< 0.8%`, el inicio del video no engancha. |
| **Costo por resultado (CPL)** | Cuánto costó cada formulario enviado según Meta. | Referencia objetivo: **`<= $7.000 – $8.000 CLP`**. |
| **Leads reales (con Ivonne / CRM)** | Familias reales que agendaron o conversaron con Ivonne. | Es la verdad final: si Meta marca leads pero nadie contesta, revisar calidad del formulario. |

### Paso 3: Reglas simples para decidir (cada 72h–7 días)
- **No tocar nada las primeras 48–72 horas** después de activar o editar: Meta está aprendiendo.
- **Si un Reel gasta `~2x` el costo objetivo (ej. `~$14.000 CLP`) con `0` leads o `CTR < 0.8%`:** se apaga solo ese anuncio (switch azul del anuncio) y queda corriendo el ganador.
- **Si mucha gente hace clic (`CTR >= 1.5%`) pero `0` llenan el formulario:** el problema NO es el video, es la página `/admision` (está muy larga, lenta o confusa).
- **Rol creativo de la Comisión:** Ideal tener siempre **1 o 2 videos nuevos de respaldo** por mes (ej: recorrido por salas de madera, testimonios reales de apoderados, mañana en Jardín sin pantallas, vida en Parque Ivian) con **gancho fuerte en los primeros 3 segundos** y sin texto tapado arriba/abajo (formato vertical `9:16`).

---

## 5. ¿Estamos 100% a nivel de Agencia Paid Media? (Semáforo Real)

Esta tabla muestra con total honestidad qué ya está funcionando como agencia profesional y qué piezas faltan para completar el ecosistema completo:

| Pilar de Agencia | Estado | Detalle real hoy |
| :--- | :--- | :--- |
| **Meta Ads (Estructura limpia + Advantage+ + Públicos unificados + Creativos A/B)** | **Listo y Activo** | Campaña única `ACTIVE` (`$6.000 CLP/día`), `7` públicos unidos (`326` leads + Lookalike 3% + Web + IG + FB) y `2` Reels compitiendo. |
| **Tracking Técnico (Pixel + Meta CAPI deduplicado + GTM + GA4)** | **Listo en Web** | Código implementado en producción (`colegiowaldorftrekan.cl`) con `event_id` compartido y eventos `Lead` / `generate_lead`. |
| **Prueba E2E en vivo de conversión** | **Pendiente (10 min)** | Hacer 1 envío de prueba real en `/admision` verificando que caiga deduplicado en Meta Events Manager y GA4 (y marcar `generate_lead` como *Evento Clave* en GA4). |
| **Google Ads Search (Búsqueda activa en Google)** | **Pendiente** | Captar padres que buscan *"colegio waldorf puerto varas"* o *"jardín infantil puerto varas"* en Google. Requiere crear campaña Search (el diseño ya está en `PAID_MEDIA_PLAYBOOK_TREKAN_2027.md`). |
| **Reportería Automática (Looker Studio / Excel semanal)** | **Listo en Scripts / Falta conectar tablero** | Ya existe `scripts/trekan_paid_media_report.mjs` para exportar CSV/Excel y cruzar CRM vs Meta. Falta publicar la vista compartida en Looker Studio para la asamblea/directorio. |
| **Disciplina semanal de Creativos (Testing 72h)** | **En curso** | Esperar 48–72h de datos reales de `AD-01` vs `AD-02` para decidir primer ganador y preparar `AD-03` / `AD-04`. |
| **Token Permanente de Meta (`System User`)** | **Pendiente** | Hoy las automatizaciones locales usan token temporal; falta generar un *System User Token* que no expire para reportes automáticos. |

---

## 6. Próximos 4 pasos ordenados para cerrar el estándar completo de agencia

1. **Esperar 48–72 horas** con la campaña actual corriendo y revisar qué Reel (`AD-01` o `AD-02`) trae clics y leads más baratos.
2. **Hacer 1 prueba E2E del formulario `/admision`** para confirmar 100% la llegada del evento `Lead` en Meta y marcar `generate_lead` como Evento Clave en GA4.
3. **Encender Google Ads Search** (solo Búsqueda en Cuenca del Lago con lista de palabras negativas) cuando haya presupuesto asignado, para no depender solo de redes sociales.
4. **Reportar 1 vez por semana** usando `node scripts/trekan_paid_media_report.mjs` (o Google Sheet + Looker Studio) mostrando a la Comisión: **Inversión -> Visitas -> Leads -> Entrevistas -> Matrículas**.

> **Documentos relacionados en el proyecto:**
> - Detalle técnico completo (Meta + Google Ads + E-Commerce + Looker): `docs/PAID_MEDIA_PLAYBOOK_TREKAN_2027.md`
> - Guion de atención de admisión: `docs/GUION_ADMISION_IVONNE.md`
