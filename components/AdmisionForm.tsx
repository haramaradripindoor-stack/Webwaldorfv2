'use client'

import { useState } from 'react'
import { Send, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, Check, Sparkles } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ADMISION_CONFIG, CURSOS_DISPONIBLES } from '@/config/admision'
import { trackLeadConversion } from '@/lib/tracking'

export default function AdmisionForm() {
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [monthOffset, setMonthOffset] = useState(0)
  const [selectedCourses, setSelectedCourses] = useState<string[]>(['Jardín Infantil (3 a 5 años)'])
  
  // Handlers para el form
  const [formData, setFormData] = useState({
    parentName: '',
    phone: '',
    email: '',
    childrenNamesAges: '',
    message: ''
  })

  const isHermanoMode = selectedCourses.length >= 2

  const toggleCourse = (curso: string) => {
    setSelectedCourses(prev => {
      if (prev.includes(curso)) {
        if (prev.length === 1) return prev // Mínimo 1 curso seleccionado
        return prev.filter(c => c !== curso)
      } else {
        return [...prev, curso]
      }
    })
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleWhatsAppRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const serializedCourses = selectedCourses.join(', ')

    const isLocalPreview =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    if (isLocalPreview) {
      console.info('[Preview SafeMode] AdmisionForm simulado localmente:', {
        serializedCourses,
        selectedDay,
      });
    } else {
      // Disparar Eventos de Conversión Meta Pixel (deduplicado) y DataLayer/GA4
      const trackingMeta = trackLeadConversion({
        content_name: serializedCourses,
        content_category: 'Admisión ' + ADMISION_CONFIG.activeYear,
        currency: 'CLP',
        value: 0,
        cursos: serializedCourses,
        modo_hermanos: isHermanoMode,
      });

      // 1. Guardar silenciosamente el lead en Supabase CRM antes del redirect
      try {
        let leadOrigen = 'Formulario Web';
        if (typeof window !== 'undefined' && window.location.search) {
          const params = new URLSearchParams(window.location.search);
          const utmSource = params.get('utm_source');
          const utmContent = params.get('utm_content');
          const utmCampaign = params.get('utm_campaign');
          if (utmSource || utmContent || utmCampaign) {
            const src = (utmSource || '').toLowerCase();
            if (src.includes('google')) {
              leadOrigen = `Google Ads: ${utmCampaign || utmContent || 'search'}`;
            } else if (src.includes('ig') || src.includes('instagram') || utmContent) {
              leadOrigen = `IG Story: ${utmContent || utmSource} (${utmCampaign || 'admision'})`;
            } else {
              leadOrigen = `UTM ${utmSource || 'web'}: ${utmContent || utmCampaign || 'admision'}`;
            }
          }
        }

        await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nombre_apoderado: formData.parentName,
            telefono_apoderado: formData.phone || 'Vía WhatsApp (Pendiente)', 
            email_apoderado: formData.email || 'Pendiente',
            nombre_nino: formData.childrenNamesAges || (isHermanoMode ? 'Hermanos' : 'Postulante'),
            edad_nino: formData.childrenNamesAges,
            curso_postula: `${serializedCourses} | Visita: ${selectedDay || 'Cualquier día'}${formData.message ? ` | Notas: ${formData.message}` : ''}`,
            origen: leadOrigen,
            ...trackingMeta,
          })
        });
      } catch (error) {
        console.error('Error saving lead to CRM', error);
        // Si falla, continuamos igual al WhatsApp para no bloquear al apoderado
      }
    }

    // 2. Redirigir a WhatsApp con texto adaptado
    const cursosText = isHermanoMode ? `cursos: ${serializedCourses}` : `curso: ${serializedCourses}`;
    const ninosText = formData.childrenNamesAges ? ` para: ${formData.childrenNamesAges}` : '';
    const text = `Hola Ivonne, soy ${formData.parentName}, me gustaría coordinar una visita al Colegio Waldorf Trekan para la Admisión ${ADMISION_CONFIG.activeYear} (${cursosText}${ninosText}).${formData.message ? ` Mensaje: ${formData.message}.` : ''} Día preferido: ${selectedDay || 'por coordinar'}.`;
    const whatsappUrl = `https://wa.me/56967765106?text=${encodeURIComponent(text)}`;
    
    window.location.href = whatsappUrl;
  }

  return (
    <div className="w-full max-w-2xl mx-auto mt-10 bg-[var(--color-waldorf-moss)] p-8 md:p-10 rounded-[2.5rem] border border-[var(--accent-gold-soft)]/25 shadow-2xl text-left">
      <AnimatePresence mode="wait">
        <motion.div 
          key="form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <form onSubmit={handleWhatsAppRoute} className="space-y-6">
            <div className="text-center mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-gold-soft)] mb-2">
                Admisión {ADMISION_CONFIG.activeYear}
              </p>
              <h3 className="text-3xl font-serif font-bold text-white mb-5">Agenda tu Visita a la Escuela</h3>
              
              <div className="flex items-center gap-4 bg-white/10 rounded-2xl p-4 border border-white/15 text-left max-w-lg mx-auto">
                <img 
                  src="/assets/Coordinadora.webp" 
                  alt="Ivonne Parada Aravena" 
                  width={56}
                  height={56}
                  className="w-14 h-14 rounded-full object-cover border-2 border-[var(--accent-gold-soft)] shadow-md shrink-0 bg-white/10"
                />
                <div>
                  <div className="text-white font-bold text-base font-serif">Ivonne Parada Aravena</div>
                  <div className="text-[var(--accent-gold-soft)] text-xs font-semibold">Coordinadora General · Trekan</div>
                  <p className="text-white/85 text-xs mt-1 leading-snug">
                    Te recibiré con cariño para conversar sobre tu familia y coordinar el día de tu visita a la escuela.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="parentName" className="block text-sm font-medium text-white/95 mb-1">Tu Nombre Completo *</label>
                <input 
                  type="text" 
                  id="parentName"
                  name="parentName"
                  required 
                  value={formData.parentName}
                  onChange={handleChange}
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-white/55 focus:outline-none focus:border-[var(--accent-gold-soft)] transition-colors"
                  placeholder="Ej: María González"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-white/95 mb-1">Tu WhatsApp *</label>
                <input 
                  type="tel" 
                  id="phone"
                  name="phone"
                  required 
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-white/55 focus:outline-none focus:border-[var(--accent-gold-soft)] transition-colors"
                  placeholder="Ej: +569 1234 5678"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-white/95 mb-1">Tu Correo Electrónico (Opcional)</label>
                <input 
                  type="email" 
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-white/55 focus:outline-none focus:border-[var(--accent-gold-soft)] transition-colors"
                  placeholder="Ej: maria@ejemplo.cl"
                />
              </div>

              {/* Selector Táctil Multicurso (Regla CRO) */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-white/95">
                    Cursos a Postular * <span className="text-xs text-white/75">(puedes seleccionar varios)</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {CURSOS_DISPONIBLES.map(curso => {
                    const isSelected = selectedCourses.includes(curso)
                    return (
                      <button
                        key={curso}
                        type="button"
                        onClick={() => toggleCourse(curso)}
                        className={`py-2.5 px-3 rounded-xl border transition-colors transition-transform text-xs font-semibold flex items-center justify-between gap-1.5 cursor-pointer text-left ${
                          isSelected
                            ? 'bg-[var(--accent-gold-soft)] text-[var(--surface-moss-deep)] border-transparent shadow-md scale-[1.02]'
                            : 'bg-white/10 border-white/20 text-white/95 hover:bg-white/15 hover:border-white/35'
                        }`}
                      >
                        <span className="truncate">{curso}</span>
                        {isSelected && <Check size={14} className="shrink-0 stroke-[3]" />}
                      </button>
                    )
                  })}
                </div>

                {/* Banner Modo Hermanos Dinámico */}
                <AnimatePresence>
                  {isHermanoMode && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="bg-[var(--accent-gold-soft)]/15 border border-[var(--accent-gold-soft)]/40 rounded-xl p-3 flex items-center gap-2.5 text-xs text-[var(--accent-gold-soft)] font-semibold"
                    >
                      <Sparkles size={16} className="shrink-0" />
                      <span>Modo Hermanos Activo: Postulación familiar conjunta ({selectedCourses.length} cursos seleccionados).</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label htmlFor="childrenNamesAges" className="block text-sm font-medium text-white/95 mb-1">
                  {isHermanoMode ? 'Nombres y edades de tus hijos/as *' : 'Nombre y edad de tu hijo/a *'}
                </label>
                <input 
                  type="text" 
                  id="childrenNamesAges"
                  name="childrenNamesAges"
                  required
                  value={formData.childrenNamesAges}
                  onChange={handleChange}
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-white/55 focus:outline-none focus:border-[var(--accent-gold-soft)] transition-colors"
                  placeholder={isHermanoMode ? "Ej: Sofía (4 años) y Mateo (7 años)" : "Ej: Sofía (4 años)"}
                />
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-white/95 mb-1">Mensaje o consulta breve (Opcional)</label>
                <textarea 
                  id="message"
                  name="message"
                  rows={2}
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full bg-white/10 border border-white/25 rounded-xl px-4 py-3 text-white placeholder-white/55 focus:outline-none focus:border-[var(--accent-gold-soft)] transition-colors resize-none"
                  placeholder="¿Hay algo más que debamos saber?"
                />
              </div>
            </div>

            {/* Selector de Días + Animated Date Picker Integrado */}
            <div className="bg-black/20 p-6 rounded-2xl border border-white/15 mt-8 mb-6 relative">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-lg font-bold flex items-center gap-3 text-white">
                  <CalendarClock className="text-[var(--accent-gold-soft)]" />
                  Día preferido para la visita
                </h3>
                <button
                  type="button"
                  onClick={() => setCalendarOpen((o) => !o)}
                  aria-expanded={calendarOpen}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-[var(--accent-gold-soft)] transition-colors cursor-pointer"
                >
                  <CalendarDays size={14} />
                  <span>{calendarOpen ? 'Ocultar calendario' : 'Elegir fecha exacta'}</span>
                </button>
              </div>

              <AnimatePresence>
                {calendarOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="mb-5 p-4 rounded-2xl bg-[var(--surface-moss-deep)] border border-[var(--accent-gold-soft)]/30 shadow-xl"
                  >
                    {(() => {
                      const base = new Date()
                      const viewDate = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1)
                      const year = viewDate.getFullYear()
                      const month = viewDate.getMonth()
                      const monthName = viewDate.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })
                      const firstWeekday = (viewDate.getDay() + 6) % 7
                      const daysInMonth = new Date(year, month + 1, 0).getDate()
                      const todayStart = new Date(base.getFullYear(), base.getMonth(), base.getDate())

                      return (
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <button
                              type="button"
                              onClick={() => setMonthOffset((m) => Math.max(0, m - 1))}
                              disabled={monthOffset === 0}
                              aria-label="Mes anterior"
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"
                            >
                              <ChevronLeft size={16} />
                            </button>
                            <span className="text-sm font-serif font-bold capitalize text-[var(--accent-gold-soft)]">
                              {monthName}
                            </span>
                            <button
                              type="button"
                              onClick={() => setMonthOffset((m) => Math.min(3, m + 1))}
                              disabled={monthOffset >= 3}
                              aria-label="Mes siguiente"
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-30 text-white cursor-pointer"
                            >
                              <ChevronRight size={16} />
                            </button>
                          </div>

                          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono uppercase text-white/55 mb-1.5">
                            {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((d) => (
                              <div key={d}>{d}</div>
                            ))}
                          </div>

                          <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: firstWeekday }).map((_, i) => (
                              <div key={`empty-${i}`} />
                            ))}
                            {Array.from({ length: daysInMonth }).map((_, idx) => {
                              const dayNum = idx + 1
                              const cellDate = new Date(year, month, dayNum)
                              const weekday = cellDate.getDay()
                              const isWeekend = weekday === 0 || weekday === 6
                              const isPast = cellDate <= todayStart
                              const disabled = isWeekend || isPast
                              const label = cellDate.toLocaleDateString('es-CL', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'long',
                              })
                              const formatted = `${label.charAt(0).toUpperCase() + label.slice(1)} (Mañana)`
                              const active = selectedDay === formatted

                              return (
                                <button
                                  key={dayNum}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => {
                                    setSelectedDay(formatted)
                                    setCalendarOpen(false)
                                  }}
                                  className={`h-8 rounded-lg text-xs font-medium transition-all ${
                                    active
                                      ? 'bg-[var(--accent-gold-soft)] text-[var(--surface-moss-deep)] font-bold shadow-md'
                                      : disabled
                                        ? 'text-white/25 cursor-not-allowed'
                                        : 'text-white/90 hover:bg-white/15 cursor-pointer'
                                  }`}
                                >
                                  {dayNum}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map(dia => (
                  <button 
                    key={dia} 
                    type="button"
                    onClick={() => setSelectedDay(dia)}
                    className={`py-3 px-2 md:px-4 rounded-xl border transition-colors text-sm font-medium cursor-pointer ${selectedDay === dia ? 'bg-[var(--accent-gold-soft)] text-[var(--surface-moss-deep)] border-transparent scale-105 shadow-lg font-bold' : 'bg-white/10 border-white/15 hover:bg-white/20 hover:border-white/30 text-white'}`}
                  >
                    {dia} <br/>
                    <span className={`text-xs ${selectedDay === dia ? 'opacity-90' : 'opacity-80'}`}>Mañana</span>
                  </button>
                ))}
              </div>
              {selectedDay && !['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].includes(selectedDay) && (
                <p className="mt-3 text-xs text-[var(--accent-gold-soft)] font-medium">
                  Fecha seleccionada: {selectedDay}
                </p>
              )}
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className={`w-full text-[var(--surface-moss-deep)] py-4.5 rounded-2xl font-bold transition-colors transition-shadow duration-300 flex items-center justify-center gap-2 mt-8 mb-4 text-lg shadow-[0_0_20px_rgba(235,186,122,0.2)] hover:shadow-[0_0_30px_rgba(235,186,122,0.4)] active:scale-[0.98] cursor-pointer ${
                isSubmitting ? 'bg-[var(--accent-gold-soft)]/70 cursor-not-allowed' : 'bg-[var(--accent-gold-soft)] hover:bg-[#f2cb96]'
              }`}
            >
              <Send size={20} className={isSubmitting ? "animate-pulse" : ""} />
              {isSubmitting ? 'Conectando...' : 'Coordinar Visita por WhatsApp con Ivonne'}
            </button>
          </form>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
