export interface FaqSchemaItem {
  question: string
  answer: string
}

export const TREKAN_FAQ_SCHEMA_ITEMS: FaqSchemaItem[] = [
  {
    question: '¿Qué es la educación Waldorf?',
    answer:
      'La pedagogía Waldorf acompaña el desarrollo integral del niño —mente, corazón y manos— a través de experiencias vivenciales, arte, naturaleza y comunidad. No solo enseñamos contenidos académicos: cultivamos curiosidad, creatividad, templanza y voluntad creadora para toda la vida.',
  },
  {
    question: '¿Cuántos estudiantes hay por curso?',
    answer:
      'Funcionamos con un máximo de 16 niñas y niños por sala. Este tamaño reducido protege la intimidad pedagógica, evita la sobreestimulación sensorial y garantiza un acompañamiento personalizado donde cada docente conoce profundamente el ritmo madurativo de cada estudiante.',
  },
  {
    question: '¿Cómo es la evaluación y el seguimiento del aprendizaje?',
    answer:
      'La evaluación es cualitativa y continua, documentada mediante informes narrativos biográficos y los propios cuadernos de época (portafolios vivenciales). No utilizamos notas numéricas de castigo ni clasificaciones que generen estrés infantil.',
  },
  {
    question: '¿Qué significa que el establecimiento no tenga reconocimiento oficial del Mineduc?',
    answer:
      'Significa que, de acuerdo con la legislación educacional chilena, los estudiantes de proyectos pedagógicos independientes validan sus estudios rindiendo los Exámenes Libres de Validación de Estudios ante establecimientos examinadores designados por el Ministerio de Educación. Al aprobar, el Mineduc emite certificados oficiales de curso o nivel con el mismo valor legal y académico que los de cualquier colegio del país.',
  },
  {
    question: '¿Cómo les va a los estudiantes Waldorf en los exámenes libres del Mineduc?',
    answer:
      'Los estudiantes de escuelas Waldorf en Chile obtienen consistentemente calificaciones de buenas a sobresalientes en los exámenes de validación; cerca del 90% obtiene notas entre 5,0 y 7,0, con aprobación casi total y comprensión profunda de ciencias, lenguaje y matemática.',
  },
  {
    question: '¿Hay talleres extracurriculares y oficios?',
    answer:
      'Sí. Oficios como carpintería en madera nativa, tejido y telar, acuarela, cocina consciente, música coral e instrumental, huerta biodinámica, euritmia y juego en el bosque están incorporados dentro del ritmo de la jornada escolar.',
  },
  {
    question: '¿Existe servicio de transporte o alimentación?',
    answer:
      'Actualmente el colegio no cuenta con servicio institucional de transporte ni casino centralizado. Fomentamos que las familias acompañen la llegada y despedida de sus hijos, y cada estudiante trae su colación y almuerzo en envases nobles.',
  },
  {
    question: '¿Podemos visitar la Casona y las salas antes de postular?',
    answer:
      'Sí. Coordinamos visitas personalizadas guiadas durante las mañanas escolares en Parque Ivian para que las familias conozcan el proyecto, el ambiente de las salas y los senderos en su cotidianidad.',
  },
  {
    question: '¿Cuándo se abren las postulaciones?',
    answer:
      'El proceso de admisión permanece abierto de forma continua mientras existan cupos en el curso respectivo (límite de 16 estudiantes). Recomendamos postular con anticipación para iniciar las entrevistas familiares y asegurar vacante.',
  },
  {
    question: '¿Cómo nos contactamos rápidamente con Admisión?',
    answer:
      'Puedes escribir directamente al WhatsApp institucional (+56 9 6776 5106) del equipo de Admisión o completar el formulario en línea en /admision para recibir la ficha informativa detallada y los aranceles vigentes.',
  },
]

export function buildFaqJsonLd(pageUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${pageUrl}#faq`,
    mainEntity: TREKAN_FAQ_SCHEMA_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}
