'use client'

import Image from 'next/image'

interface FacultyMember {
  name: string
  discipline: string
  detail: string
}

const FACULTY_MEMBERS: FacultyMember[] = [
  {
    name: 'Yabel Painemil',
    discipline: 'Interculturalidad y Gimnasia Bothmer',
    detail: 'Comunicadora audiovisual y docente bilingüe.',
  },
  {
    name: 'Javiera Ortega',
    discipline: 'Profesora General Básica',
    detail: 'Lenguaje, narración viva y dibujo de formas.',
  },
  {
    name: 'Hanna Lowen',
    discipline: 'Lengua Inglesa',
    detail: 'Rimas, canciones tradicionales y dramatización.',
  },
  {
    name: 'Matías Valiente',
    discipline: 'Carpintería y Oficios',
    detail: 'Trabajo manual en madera y cuidado de herramientas.',
  },
  {
    name: 'Verónica Sepúlveda',
    discipline: 'Educación Musical y Canto Coral',
    detail: 'Flauta pentatónica, cítara y canto a voces.',
  },
]

export default function TeamSection() {
  return (
    <section
      id="quienes-somos"
      className="py-24 md:py-28 px-6 md:px-12 max-w-7xl mx-auto"
    >
      {/* 1. Encabezado Editorial (sin kicker redundante) */}
      <div className="mb-14 md:mb-16 max-w-3xl">
        <h2 className="text-4xl md:text-6xl font-serif font-light text-[var(--accent-moss)] leading-[1.1] mb-6">
          Educadores y familias{' '}
          <span className="italic text-[var(--accent-mustard)]">
            al cuidado de la infancia
          </span>
        </h2>
        <p className="text-[var(--ink-muted)] text-lg font-light leading-relaxed">
          El colegio es guiado de forma colegiada por su claustro docente y las
          familias fundadoras en Parque Ivian.
        </p>
      </div>

      {/* 2. Bloque Principal: Claustro Colectivo & Coordinación */}
      <div className="mb-16 md:mb-20 bg-[var(--surface-paper)] border border-[var(--border-subtle)] rounded-[var(--radius-card)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 relative min-h-[340px] sm:min-h-[420px] lg:min-h-[460px]">
          <Image
            src="/imagenes-web/equipoescolar.jpg"
            alt="Claustro de profesores del Colegio Waldorf Trekan en Puerto Varas"
            fill
            priority={false}
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover object-center"
          />
        </div>

        <div className="lg:col-span-5 p-8 md:p-12 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)]">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent-terracotta)] mb-2">
            Coordinación y Convivencia Escolar
          </p>
          <h3 className="text-2xl md:text-3xl font-serif font-normal text-[var(--ink-primary)] mb-4">
            Ivonne Parada
          </h3>
          <p className="text-sm md:text-base text-[var(--ink-muted)] font-light leading-relaxed">
            Trabajadora Social de la Universidad de Valparaíso, especialista en
            convivencia escolar y peritaje social, con formación en enfoque
            polivagal y gestalt. Como parte de las familias fundadoras, acompaña
            el vínculo cotidiano entre la escuela y cada hogar.
          </p>
        </div>
      </div>

      {/* 3. Directorio Editorial de Maestros (sin badges, íconos ni pies repetidos) */}
      <div>
        <h3 className="text-2xl md:text-3xl font-serif font-normal text-[var(--ink-primary)] mb-8">
          Maestros guías
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
          {FACULTY_MEMBERS.map((member) => (
            <article
              key={member.name}
              className="pt-5 border-t border-[var(--border-subtle)]"
            >
              <h4 className="text-xl font-serif font-normal text-[var(--ink-primary)] mb-1">
                {member.name}
              </h4>
              <p className="text-sm font-medium text-[var(--accent-terracotta)] mb-2">
                {member.discipline}
              </p>
              <p className="text-sm text-[var(--ink-muted)] font-light leading-relaxed">
                {member.detail}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
