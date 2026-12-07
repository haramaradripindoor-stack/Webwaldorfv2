import ADMISION_CONFIG from '@/config/admision';

const yr = ADMISION_CONFIG.activeYear;

export const emailTemplates = [
  {
    id: 'apertura-bigrado-2-3',
    name: `🌟 Convocatoria Bigrado 2° y 3° Básico (${yr})`,
    description: 'Propuesta pedagógica e invitación a visita para el Bigrado 2°-3°.',
    design: {
      body: {
        rows: [
          {
            cells: [1],
            columns: [{
              contents: [
                { type: "image", values: { src: { url: "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_crema_2048px.png" }, altText: "Colegio Waldorf Trekan", containerPadding: "32px 20px 14px", width: "135px" } },
                { type: "divider", values: { containerPadding: "6px 20px 12px", padding: "0px", width: "56px", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#B69B66" } } },
                { type: "heading", values: { headingType: "h2", text: `Convocatoria Bigrado 2° y 3° Básico · Ciclo ${yr}`, color: "#F3EDE0", textAlign: "center", fontFamily: { label: "Georgia", value: "Georgia, serif" }, containerPadding: "4px 28px 30px" } }
              ]
            }],
            values: { backgroundColor: "#3d472f" }
          },
          {
            cells: [1],
            columns: [{
              contents: [
                { type: "text", values: { text: `<p style="text-align: left; color: #2E3328; font-size: 15px; line-height: 1.75; font-family: 'Georgia', serif; padding: 24px 28px 8px;">Estimada familia,<br/><br/>Nos dirigimos a ustedes con especial alegría y gratitud. Hace algún tiempo nos compartieron su interés en formar parte de nuestro colegio para el proceso escolar de su hijo/a, y hoy queremos compartirles una oportunidad muy concreta para el ciclo ${yr}.<br/><br/>Al reunir a las familias interesadas en <strong style="color: #3d472f;">2° y 3° Básico para el ciclo ${yr}</strong>, estamos muy cerca de completar el quórum necesario para abrir el <strong style="color: #3d472f;">Bigrado 2° y 3° Básico</strong>. Por eso estamos convocando directamente a quienes mantienen un interés real en el proyecto, para confirmar juntos este grupo y dar el paso.<br/><br/><strong style="color: #3d472f;">¿Por qué un Bigrado en la pedagogía Waldorf?</strong><br/>Lejos de ser una medida improvisada, el aula multigrado en la tradición Waldorf es un organismo social cercano y profundamente humano:<br/>• <strong style="color: #3d472f;">En 2° Básico (7-8 años):</strong> El niño transita la época de las fábulas y leyendas. Aprende observando con asombro y encuentra en los compañeros mayores un referente cercano, sereno y fraterno.<br/>• <strong style="color: #3d472f;">En 3° Básico (8-9 años):</strong> El niño cruza el silencioso hito del «Rubicón» hacia la época de los oficios y el arraigo en la tierra. Asume un rol natural de cuidado, guía y responsabilidad hacia los más pequeños, fortaleciendo su confianza y empatía.<br/><br/>Esta convivencia entre dos etapas continuas deja atrás la masividad, cuida los ritmos diarios de la infancia y recrea la calidez de un grupo pequeño bajo el acompañamiento de maestros dedicados, con un <strong style="color: #3d472f;">límite estricto de máximo 16 niños</strong>.<br/><br/><strong style="color: #3d472f;">Los invitamos a conocernos de cerca:</strong><br/>Queremos abrirles las puertas de nuestra casona en <strong style="color: #3d472f;">Las Azaleas 96, Parque Ivian 1, Puerto Varas</strong> para recibirlos en una <strong style="color: #3d472f;">visita pedagógica tranquila</strong>: recorrer la sala, respirar el entorno natural y conversar en calma con nuestro equipo sobre el proyecto para confirmar su interés y asegurar el quórum de apertura.<br/><br/>Para coordinar día y horario, pueden responder este correo o escribirnos directamente al WhatsApp de Admisión coordinado por Ivonne haciendo clic en el botón a continuación.<br/><br/>Con afecto y esperanza en la infancia,<br/><strong style="color: #3d472f;">Ivonne y el Equipo Pedagógico</strong><br/><em>Colegio Waldorf Trekan · Puerto Varas</em></p>` } },
                { type: "button", values: { href: { values: { href: `https://wa.me/56967765106?text=${encodeURIComponent(`Hola Ivonne, recibí el correo sobre el Bigrado 2° y 3° Básico ${yr} y nos gustaría coordinar una visita pedagógica.`)}` } }, text: "Coordinar Visita por WhatsApp", backgroundColor: "#3d472f", color: "#F3EDE0", borderRadius: "6px", containerPadding: "14px 20px 6px", padding: "14px 30px", fontWeight: "bold", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
                { type: "button", values: { href: { values: { href: "https://colegiowaldorftrekan.cl/admision" } }, text: `Conocer más sobre Admisión ${yr}`, backgroundColor: "#B85D43", color: "#ffffff", borderRadius: "6px", containerPadding: "6px 20px 24px", padding: "13px 28px", fontWeight: "bold", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
                { type: "divider", values: { containerPadding: "6px 28px", padding: "0px", width: "100%", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#E4E0D5" } } },
                { type: "text", values: { text: "<p style=\"text-align: center; color: #7C8772; font-size: 12px; line-height: 1.6; padding: 8px 20px 20px;\">Colegio Waldorf Trekan · Las Azaleas 96, Parque Ivian 1, Puerto Varas<br/><a href=\"https://www.colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #7C8772; text-decoration: underline;\">Darse de baja de nuestra lista</a></p>" } }
              ]
            }],
            values: { backgroundColor: "#F9F8F5" }
          }
        ],
        values: { backgroundColor: "#EAE6DC", fontFamily: { label: "Georgia", value: "Georgia, serif" } }
      }
    }
  },
  {
    id: 'charla-informativa',
    name: 'Invitación a Charla',
    description: 'Invita a familias nuevas a conocer la pedagogía.',
    design: {
      body: {
        rows: [{
          cells: [1],
          columns: [{
            contents: [
              { type: "image", values: { src: { url: "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_verde_2048px.png" }, altText: "Colegio Waldorf Trekan", containerPadding: "28px 20px 10px", width: "120px" } },
              { type: "divider", values: { containerPadding: "10px", padding: "10px", width: "100%", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#A3B19B" } } },
              { type: "heading", values: { headingType: "h2", text: "🌿 Descubre una educación con sentido", color: "#2F483A", textAlign: "center", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
              { type: "text", values: { text: `<p style="text-align: left; color: #4A4A4A; font-size: 16px; line-height: 1.6; font-family: 'Helvetica', sans-serif; padding: 20px;">Estimada familia,<br/><br/>Creemos profundamente que un colegio no se conoce leyendo un folleto, sino sintiendo el espacio. Por eso, antes de avanzar en nuestro proceso de Admisión ${yr}, queremos extenderles una invitación muy especial.<br/><br/>Nos encantaría que vengan a compartir una jornada con nosotros. Queremos abrirles las puertas de nuestro refugio en Puerto Varas para tomarnos un té, conversar sin apuros y que puedan vivenciar en primera persona cómo acompañamos el aprendizaje y desarrollo de los niños y niñas.<br/><br/>Será una instancia íntima donde podrán resolver todas sus inquietudes sobre nuestra pedagogía, conocer a los maestros y respirar el ambiente en el que sus hijos pasarían sus próximos años.<br/><br/><strong>Como queremos mantener la calidad y calidez de la conversación, los cupos para este encuentro son limitados.</strong><br/><br/>Si desean acompañarnos, por favor confirmen su asistencia haciendo clic en el botón de abajo.<br/><br/>Los esperamos con los brazos abiertos,<br/><strong>Ivonne y el Equipo Trekan</strong></p>` } },
              { type: "button", values: { href: { values: { href: "https://colegiowaldorftrekan.cl/admision" } }, text: "Inscribirse a la Charla", backgroundColor: "#C86240", color: "#ffffff", borderRadius: "8px", containerPadding: "20px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #A3B19B; font-size: 12px; margin-top: 30px;\">Colegio Waldorf Trekan · Puerto Varas<br/><br/><a href=\"https://www.colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #A3B19B; text-decoration: underline;\">Darse de baja de nuestra lista</a></p>" } }
            ]
          }],
          values: { backgroundColor: "#F9F8F5" }
        }],
        values: { backgroundColor: "#EBE8E0", fontFamily: { label: "Arial", value: "arial,helvetica,sans-serif" } }
      }
    }
  },
  {
    id: 'boletin-temporada',
    name: 'Boletín de Temporada',
    description: 'Envía novedades sobre los ritmos y festividades.',
    design: {
      body: {
        rows: [{
          cells: [1],
          columns: [{
            contents: [
              { type: "image", values: { src: { url: "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_verde_2048px.png" }, altText: "Colegio Waldorf Trekan", containerPadding: "28px 20px 10px", width: "120px" } },
              { type: "divider", values: { containerPadding: "10px", padding: "10px", width: "100%", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#A3B19B" } } },
              { type: "heading", values: { headingType: "h2", text: "🍂 El Ritmo del Otoño en la Escuela", color: "#C86240", textAlign: "center", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
              { type: "text", values: { text: "<p style=\"text-align: left; color: #4A4A4A; font-size: 15px; line-height: 1.6; padding: 0 20px; font-family: 'Helvetica', sans-serif;\">Querida comunidad,<br/><br/>A medida que los días se acortan y la naturaleza comienza a replegarse hacia su interior, en la escuela también acompañamos este proceso de recogimiento.<br/><br/>Nuestros niños están preparando sus faroles con mucha dedicación para iluminar las noches frías que se avecinan. La Fiesta de los Faroles nos recuerda que, incluso en la oscuridad, cada uno de nosotros porta una luz interior.<br/><br/>Lee el artículo completo sobre cómo acompañar el ritmo de esta época en casa.</p>" } },
              { type: "button", values: { href: { values: { href: "https://colegiowaldorftrekan.cl/blog" } }, text: "Leer Reflexión Completa", backgroundColor: "#2F483A", color: "#ffffff", borderRadius: "8px", containerPadding: "20px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #A3B19B; font-size: 12px; margin-top: 30px;\">Colegio Waldorf Trekan · Puerto Varas<br/><br/><a href=\"https://www.colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #A3B19B; text-decoration: underline;\">Darse de baja de nuestra lista</a></p>" } }
            ]
          }],
          values: { backgroundColor: "#F9F8F5" }
        }],
        values: { backgroundColor: "#EBE8E0", fontFamily: { label: "Arial", value: "arial,helvetica,sans-serif" } }
      }
    }
  },
  {
    id: 'recordatorio-entrevista',
    name: 'Recordatorio Entrevista',
    description: 'Recordatorio cálido de asistencia a entrevistas.',
    design: {
      body: {
        rows: [{
          cells: [1],
          columns: [{
            contents: [
              { type: "image", values: { src: { url: "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_verde_2048px.png" }, altText: "Colegio Waldorf Trekan", containerPadding: "28px 20px 10px", width: "120px" } },
              { type: "divider", values: { containerPadding: "10px", padding: "10px", width: "100%", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#A3B19B" } } },
              { type: "heading", values: { headingType: "h2", text: "☕ Confirmación de Encuentro", color: "#2F483A", textAlign: "center", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #4A4A4A; font-size: 16px; line-height: 1.6; font-family: 'Helvetica', sans-serif;\">Hola,<br/><br/>Te escribimos desde el equipo de acogida del Colegio Waldorf Trekan para recordarte que se acerca nuestra entrevista familiar.<br/><br/>Para nosotros es un momento muy especial conocer a quienes desean formar parte de esta comunidad educativa. Te esperamos con los brazos abiertos y un té cálido.<br/><br/><span style=\"color: #7A7A7A; font-size: 13px;\">Si por alguna razón necesitas reagendar, por favor avísanos respondiendo a este correo para poder reorganizar nuestros ritmos.</span></p>" } },
              { type: "button", values: { href: { values: { href: "https://wa.me/56967765106" } }, text: "Confirmar Asistencia", backgroundColor: "#A3B19B", color: "#2F483A", borderRadius: "8px", containerPadding: "20px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #A3B19B; font-size: 12px; margin-top: 30px;\">Colegio Waldorf Trekan · Puerto Varas<br/><br/><a href=\"https://www.colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #A3B19B; text-decoration: underline;\">Darse de baja</a></p>" } }
            ]
          }],
          values: { backgroundColor: "#F9F8F5" }
        }],
        values: { backgroundColor: "#EBE8E0", fontFamily: { label: "Arial", value: "arial,helvetica,sans-serif" } }
      }
    }
  },
  {
    id: 'apertura-admision',
    name: `Apertura Admisión ${yr} (Estratégico)`,
    description: 'Anuncio de matrículas con sondaje Multigrado 1ro-3ro.',
    design: {
      body: {
        rows: [{
          cells: [1],
          columns: [{
            contents: [
              { type: "image", values: { src: { url: `https://colegiowaldorftrekan.cl/afiche_${yr}.jpg` }, width: "100%", containerPadding: "0px" } },
              { type: "text", values: { text: `<p style="text-align: left; color: #4A4A4A; font-size: 16px; line-height: 1.6; font-family: 'Helvetica', sans-serif; padding: 20px;">Estimada familia,<br/><br/>Nos dirigimos a ustedes con especial entusiasmo porque, en el pasado, nos confiaron su interés en nuestro proyecto educativo. Hoy, queremos honrar esa cercanía dándoles un aviso prioritario: <strong>hemos abierto oficialmente el proceso de Admisión y Matrículas para el Ciclo Escolar ${yr}.</strong><br/><br/>Sabemos que elegir el entorno donde sus hijos crecerán y se formarán es una de las decisiones más profundas que toman como padres. En el Colegio Waldorf Trekan, no solo ofrecemos un modelo académico, sino un refugio de aprendizaje; un ecosistema donde respetamos los ritmos biológicos de la infancia, alejados de la sobreestimulación y enfocados en el desarrollo integral de cada niño.<br/><br/>Para garantizar la calidad absoluta de este acompañamiento y proteger la calidez de nuestras salas, <strong>mantenemos un límite estricto e innegociable de máximo 16 niños por curso.</strong><br/><br/>Por la naturaleza de nuestro modelo, los cupos disponibles son escasos. Como ustedes ya habían demostrado interés previo, queríamos asegurarnos de que recibieran esta información a tiempo.<br/><br/>Si sienten el llamado de sumarse a nuestra comunidad, los invitamos a dar el siguiente paso. Toda la información sobre nuestra propuesta, valores y el formulario de postulación ya se encuentran disponibles en nuestra plataforma web.<br/><br/><strong>El Equipo del Colegio Waldorf Trekan</strong></p>` } },
              { type: "button", values: { href: { values: { href: "https://colegiowaldorftrekan.cl/admision" } }, text: `Ir al Portal de Admisión ${yr}`, backgroundColor: "#4A5D23", color: "#ffffff", borderRadius: "8px", containerPadding: "10px 20px 10px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "button", values: { href: { values: { href: `https://wa.me/56967765106?text=${encodeURIComponent(`Hola Ivonne, recibí el correo sobre Admisiones ${yr} y tengo una duda.`)}` } }, text: "Escribir a Ivonne por WhatsApp", backgroundColor: "#25D366", color: "#ffffff", borderRadius: "8px", containerPadding: "0px 20px 20px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "image", values: { src: { url: `https://colegiowaldorftrekan.cl/logo_color_${yr}.jpg` }, width: "80px", containerPadding: "20px" } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #A3B19B; font-size: 12px; margin-top: 10px;\">Colegio Waldorf Trekan · Puerto Varas<br/><br/><a href=\"https://colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #A3B19B; text-decoration: underline;\">Darse de baja</a></p>" } }
            ]
          }],
          values: { backgroundColor: "#F9F8F6" }
        }],
        values: { backgroundColor: "#EBE8E0", fontFamily: { label: "Arial", value: "arial,helvetica,sans-serif" } }
      }
    }
  },
  {
    id: 'nurturing-comunidad',
    name: 'Mensaje de los Maestros',
    description: 'Mensaje profundo y cálido sobre educación.',
    design: {
      body: {
        rows: [{
          cells: [1],
          columns: [{
            contents: [
              { type: "image", values: { src: { url: "https://www.colegiowaldorftrekan.cl/brand/trekan_sello_completo_verde_2048px.png" }, altText: "Colegio Waldorf Trekan", containerPadding: "28px 20px 10px", width: "120px" } },
              { type: "divider", values: { containerPadding: "10px", padding: "10px", width: "100%", border: { borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "#A3B19B" } } },
              { type: "heading", values: { headingType: "h2", text: "\"Recibe al niño con reverencia...\"", color: "#2F483A", textAlign: "center", fontFamily: { label: "Georgia", value: "Georgia, serif" } } },
              { type: "text", values: { text: "<p style=\"text-align: left; color: #4A4A4A; font-size: 15px; line-height: 1.6; padding: 0 20px; font-family: 'Helvetica', sans-serif;\"><em>\"...edúcalo con amor y envíalo adelante con libertad.\"</em> - Rudolf Steiner<br/><br/>A ti, que nos leíste hace algún tiempo, queremos enviarte un cálido saludo desde nuestro colegio.<br/><br/>La labor de la crianza en el mundo actual plantea inmensos desafíos. La sobreestimulación y el acelere de los tiempos nos exigen cultivar, más que nunca, espacios de calma, de juego libre y de desarrollo genuino de la voluntad.<br/><br/>Nuestras puertas siguen abiertas si deseas profundizar en este camino con nosotros.</p>" } },
              { type: "button", values: { href: { values: { href: "https://colegiowaldorftrekan.cl" } }, text: "Visitar Nuestra Web", backgroundColor: "#C86240", color: "#ffffff", borderRadius: "8px", containerPadding: "20px", padding: "14px 28px", fontWeight: "bold" } },
              { type: "text", values: { text: "<p style=\"text-align: center; color: #A3B19B; font-size: 12px; margin-top: 30px;\">Colegio Waldorf Trekan · Puerto Varas<br/><br/><a href=\"https://www.colegiowaldorftrekan.cl/darse-de-baja\" style=\"color: #A3B19B; text-decoration: underline;\">Darse de baja</a></p>" } }
            ]
          }],
          values: { backgroundColor: "#F9F8F5" }
        }],
        values: { backgroundColor: "#EBE8E0", fontFamily: { label: "Arial", value: "arial,helvetica,sans-serif" } }
      }
    }
  }
];
