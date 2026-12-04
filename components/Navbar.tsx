'use client'

import { useState, useRef, useEffect } from 'react'
import { Menu, X, ChevronDown, Globe, ArrowUpRight } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import Image from 'next/image'
import Link from 'next/link'
import ADMISION_CONFIG from '@/config/admision'

const CURTAIN_LINKS = [
  { label: 'Quiénes Somos', href: '/#quienes-somos', image: '/assets/galeria/galeria_01_casona_parque.webp' },
  { label: 'Pedagogía Waldorf', href: '/#viaje', image: '/assets/pedagogia/septenio_01_jardin_infancia.webp' },
  { label: 'Espacios y Oficios', href: '/#espacios-talleres', image: '/assets/galeria/galeria_02_herramientas_madera.webp' },
  { label: ADMISION_CONFIG.title, href: '/admision', image: '/assets/pilares/comunidad_admision_ronda.webp' },
  { label: 'Noticias & Crónicas', href: '/noticias', image: '/imagenes-web/pentatlon-waldorf-trekan-ronda-2026.webp' },
  { label: 'Contacto & Casona', href: '/#contacto', image: '/assets/pilares/casona_bosque_parque_ivian.webp' },
] as const

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [hoveredCurtainIdx, setHoveredCurtainIdx] = useState(0)
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null)
  const [langOpen, setLangOpen] = useState(false)
  const [currentLang, setCurrentLang] = useState('es')
  const shouldReduceMotion = useReducedMotion()
  
  const navRef = useRef<HTMLElement>(null)

  // Cerrar menús al hacer click afuera o presionar Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setDropdownOpen(null)
        setLangOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDropdownOpen(null)
        setLangOpen(false)
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  const changeLanguage = (lang: string) => {
    setCurrentLang(lang)
    setLangOpen(false)
    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement
    if (select) {
      select.value = lang
      select.dispatchEvent(new Event('change'))
    }
  }

  return (
    <nav 
      ref={navRef} 
      className="fixed top-0 left-0 right-0 z-50 py-3 px-6 md:px-12 flex justify-between items-center bg-[#FAF8F5] border-b border-[var(--color-waldorf-sage)]/20 shadow-xs"
    >
      
      {/* Logo */}
      <Link href="/" className="flex items-center gap-3.5 group no-cursor-scale">
        <div className="relative w-11 h-11 flex-shrink-0 group-hover:scale-105 transition-transform duration-300 origin-left">
          <Image 
            src="/assets/logo.png" 
            alt="Colegio Waldorf Trekan" 
            width={48}
            height={48}
            className="w-full h-full object-contain"
            priority
          />
        </div>
        <div className="flex flex-col leading-tight notranslate">
          <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase text-[var(--color-waldorf-sage)]">
            Colegio Waldorf
          </span>
          <span className="text-lg sm:text-xl font-bold font-serif tracking-tight text-[var(--color-waldorf-moss)]">
            Trekan
          </span>
          <span className="text-[9px] font-serif italic tracking-wide text-[var(--color-waldorf-terracotta)]">
            Educamos para la vida
          </span>
        </div>
      </Link>

      {/* Desktop Menu */}
      <div className="hidden lg:flex items-center gap-6 xl:gap-8">
        <Link 
          href="/" 
          className="text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors"
        >
          Inicio
        </Link>
        
        {/* Dropdown: Nosotros */}
        <div className="relative group">
          <button 
            type="button"
            aria-expanded={dropdownOpen === 'nosotros'}
            aria-haspopup="true"
            className="flex items-center gap-1 text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors py-2"
            onMouseEnter={() => setDropdownOpen('nosotros')}
            onClick={() => {
              if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
                setDropdownOpen('nosotros');
              } else {
                setDropdownOpen(dropdownOpen === 'nosotros' ? null : 'nosotros');
              }
            }}
          >
            Nosotros <ChevronDown size={14} className={`transition-transform duration-200 ${dropdownOpen === 'nosotros' ? 'rotate-180' : ''}`} />
          </button>
          
          <div 
            className={`absolute top-full left-0 mt-1 w-56 bg-[var(--color-waldorf-paper)] rounded-xl earth-shadow border border-[var(--color-waldorf-sage)]/10 flex flex-col py-2 transition-all duration-200 origin-top-left ${dropdownOpen === 'nosotros' ? 'opacity-100 scale-100 visible' : 'opacity-0 scale-95 invisible'}`}
            onMouseLeave={() => setDropdownOpen(null)}
          >
            <Link href="/#quienes-somos" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Quiénes Somos</Link>
            <Link href="/#pedagogia" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Pedagogía Waldorf</Link>
            <Link href="/recursos" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Recursos Waldorf</Link>
            <Link href="/#comunidad" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Comunidad</Link>
            <Link href="/#actividades" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Actividades</Link>
            <Link href="/noticias" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Noticias</Link>
            <Link href="/trabaja-con-nosotros" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Trabaja con Nosotros</Link>
          </div>
        </div>

        {/* Dropdown: Admisión */}
        <div className="relative group">
          <button 
            type="button"
            aria-expanded={dropdownOpen === 'admision'}
            aria-haspopup="true"
            className="flex items-center gap-1 text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors py-2"
            onMouseEnter={() => setDropdownOpen('admision')}
            onClick={() => {
              if (typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches) {
                setDropdownOpen('admision');
              } else {
                setDropdownOpen(dropdownOpen === 'admision' ? null : 'admision');
              }
            }}
          >
            {ADMISION_CONFIG.title} <ChevronDown size={14} className={`transition-transform duration-200 ${dropdownOpen === 'admision' ? 'rotate-180' : ''}`} />
          </button>
          
          <div 
            className={`absolute top-full left-0 mt-1 w-56 bg-[var(--color-waldorf-paper)] rounded-xl earth-shadow border border-[var(--color-waldorf-sage)]/10 flex flex-col py-2 transition-all duration-200 origin-top-left ${dropdownOpen === 'admision' ? 'opacity-100 scale-100 visible' : 'opacity-0 scale-95 invisible'}`}
            onMouseLeave={() => setDropdownOpen(null)}
          >
            <div className="px-5 py-2 border-b border-[var(--color-waldorf-sage)]/10 mb-2">
              <span className="text-[11px] leading-tight text-[var(--color-waldorf-sage)] font-serif italic block">Un proceso pensado para conocernos con calma.</span>
            </div>
            <Link href="/admision" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Valores y Aranceles</Link>
            <Link href="/admision#faq" className="px-5 py-2.5 text-sm text-[var(--color-waldorf-text)] hover:text-[var(--color-waldorf-moss)] hover:bg-[var(--color-waldorf-cream)] transition-colors">Preguntas Frecuentes</Link>
          </div>
        </div>

        <Link 
          href="/arriendo-salon" 
          className="text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors"
        >
          Arriendo de Salón
        </Link>
        <Link 
          href="/economia-fraterna" 
          className="text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors"
        >
          Economía Fraterna
        </Link>
        <Link 
          href="/#contacto" 
          className="text-sm font-semibold text-[var(--color-waldorf-moss)] hover:text-[var(--color-waldorf-terracotta)] transition-colors"
        >
          Contacto
        </Link>

        {/* Dropdown Selector de Idioma (Despliegue Elegante) */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={langOpen}
            aria-haspopup="true"
            onClick={() => setLangOpen(!langOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-white hover:bg-[var(--color-waldorf-cream)] text-[var(--color-waldorf-moss)] border-[var(--color-waldorf-sage)]/30 shadow-xs transition-all duration-300"
            aria-label="Seleccionar idioma"
          >
            <Globe size={13} className="text-[var(--color-waldorf-terracotta)]" />
            <span>{currentLang.toUpperCase()}</span>
            <ChevronDown size={12} className={`transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`} />
          </button>

          {langOpen && (
            <div 
              className="absolute top-full right-0 mt-2 w-36 bg-[var(--color-waldorf-paper)] rounded-xl earth-shadow border border-[var(--color-waldorf-sage)]/15 py-1.5 flex flex-col z-50 text-xs font-medium text-[var(--color-waldorf-text)] animate-in fade-in zoom-in-95 duration-150"
              onMouseLeave={() => setLangOpen(false)}
            >
              <button 
                onClick={() => changeLanguage('es')}
                className={`px-3.5 py-2 text-left hover:bg-[var(--color-waldorf-cream)] flex items-center justify-between transition-colors ${currentLang === 'es' ? 'text-[var(--color-waldorf-moss)] font-bold bg-[var(--color-waldorf-cream)]/50' : ''}`}
              >
                <span>Español</span>
                <span className="text-[10px] opacity-60">ES</span>
              </button>
              <button 
                onClick={() => changeLanguage('de')}
                className={`px-3.5 py-2 text-left hover:bg-[var(--color-waldorf-cream)] flex items-center justify-between transition-colors ${currentLang === 'de' ? 'text-[var(--color-waldorf-moss)] font-bold bg-[var(--color-waldorf-cream)]/50' : ''}`}
              >
                <span>Deutsch</span>
                <span className="text-[10px] opacity-60">DE</span>
              </button>
              <button 
                onClick={() => changeLanguage('en')}
                className={`px-3.5 py-2 text-left hover:bg-[var(--color-waldorf-cream)] flex items-center justify-between transition-colors ${currentLang === 'en' ? 'text-[var(--color-waldorf-moss)] font-bold bg-[var(--color-waldorf-cream)]/50' : ''}`}
              >
                <span>English</span>
                <span className="text-[10px] opacity-60">EN</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-expanded={isOpen}
          aria-controls="curtain-menu"
          className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[var(--color-waldorf-moss)] text-[#FAF9F6] hover:bg-[#12261b] transition-colors cursor-pointer"
        >
          Índice
        </button>
      </div>

      {/* Mobile Actions */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          className="p-2 focus:outline-none text-[var(--color-waldorf-moss)] transition-colors duration-300"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={isOpen}
          aria-controls="curtain-menu"
        >
          {isOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Curtain Menu Overlay Editorial (HorizonX Curtain Menu) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="curtain-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Navegación editorial"
            initial={shouldReduceMotion ? { opacity: 0 } : { y: '-100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { y: '-100%' }}
            transition={{ duration: shouldReduceMotion ? 0.15 : 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] bg-[#1A3526] text-[#FAF9F6] flex flex-col justify-between p-6 sm:p-10 md:p-14 overflow-y-auto"
          >
            <div className="flex items-center justify-between max-w-7xl w-full mx-auto">
              <span className="font-serif font-bold text-lg tracking-wide text-[var(--accent-gold-soft)]">
                Colegio Waldorf Trekan · Puerto Varas
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar menú"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#FAF9F6] transition-colors cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center my-8">
              <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
                {CURTAIN_LINKS.map((item, idx) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onMouseEnter={() => setHoveredCurtainIdx(idx)}
                    onFocus={() => setHoveredCurtainIdx(idx)}
                    onClick={() => setIsOpen(false)}
                    className="group flex items-center justify-between py-2 border-b border-white/10 hover:border-[var(--accent-gold-soft)]/50 transition-colors"
                  >
                    <span className="text-2xl sm:text-4xl md:text-5xl font-serif font-bold text-[#FAF9F6] group-hover:text-[var(--accent-gold-soft)] group-hover:translate-x-2 transition-all duration-300">
                      {item.label}
                    </span>
                    <ArrowUpRight size={22} className="text-white/40 group-hover:text-[var(--accent-gold-soft)] transition-colors" />
                  </Link>
                ))}
              </div>

              <div className="hidden lg:flex lg:col-span-5 flex-col gap-5">
                <div className="relative aspect-[4/3] w-full rounded-[2rem] overflow-hidden border border-white/15 shadow-2xl">
                  <Image
                    src={CURTAIN_LINKS[hoveredCurtainIdx].image}
                    alt={CURTAIN_LINKS[hoveredCurtainIdx].label}
                    fill
                    sizes="440px"
                    className="object-cover transition-all duration-500"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-[#D8D2C5]/80 px-1">
                  <span>{ADMISION_CONFIG.coursesRange}</span>
                  <span>+56 9 6776 5106</span>
                </div>
              </div>
            </div>

            <div className="max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-[#D8D2C5]/75">
              <span>Las Azaleas 96, Parque Ivian 1, Puerto Varas</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => changeLanguage('es')} className={`px-2.5 py-1 rounded-full ${currentLang === 'es' ? 'bg-[var(--accent-gold-soft)] text-[#1A3526] font-bold' : 'bg-white/10'}`}>ES</button>
                <button type="button" onClick={() => changeLanguage('de')} className={`px-2.5 py-1 rounded-full ${currentLang === 'de' ? 'bg-[var(--accent-gold-soft)] text-[#1A3526] font-bold' : 'bg-white/10'}`}>DE</button>
                <button type="button" onClick={() => changeLanguage('en')} className={`px-2.5 py-1 rounded-full ${currentLang === 'en' ? 'bg-[var(--accent-gold-soft)] text-[#1A3526] font-bold' : 'bg-white/10'}`}>EN</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
