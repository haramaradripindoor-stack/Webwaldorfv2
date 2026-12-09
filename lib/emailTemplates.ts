import ADMISION_CONFIG from '@/config/admision';

const yr = ADMISION_CONFIG.activeYear;
const BASE_URL = 'https://www.colegiowaldorftrekan.cl';

const ASSETS = {
  cremaSeal: `${BASE_URL}/assets/sello-trekan-circular-avatar.png`,
  watercolorLogo: `${BASE_URL}/assets/logo.png`,
  casonaPhoto: `${BASE_URL}/assets/email/casona-parque.jpg`,
  oficiosPhoto: `${BASE_URL}/assets/email/oficios-lana.jpg`,
  jardinPhoto: `${BASE_URL}/assets/email/jardin-cobijo.jpg`,
  salaPhoto: `${BASE_URL}/assets/email/sala-luz.jpg`,
  aficheAdmision: `${BASE_URL}/afiche_${yr}.jpg`,
};

const PALETTE = {
  canvas: '#EFEAE0',
  paper: '#FDFBF7',
  linen: '#F5EFE4',
  alerce: '#2C3E35',
  moss: '#1A3526',
  terracotta: '#B85C3A',
  gold: '#D4A359',
  ink: '#1F2420',
  muted: '#5C665E',
  cream: '#F7F4EE',
  border: '#E5DEC9',
};

const SERIF = { label: 'Georgia', value: 'Georgia, serif' };

type ImageBlockOpts = {
  url: string;
  altText: string;
  width: number;
  height: number;
  maxWidth?: string;
  containerPadding?: string;
};

const imageBlock = ({
  url,
  altText,
  width,
  height,
  maxWidth = `${width}px`,
  containerPadding = '0px',
}: ImageBlockOpts) => ({
  type: 'image',
  values: {
    containerPadding,
    src: {
      url,
      width,
      height,
      autoWidth: false,
      maxWidth,
    },
    textAlign: 'center',
    altText,
  },
});

const dividerBlock = (color = PALETTE.gold, width = '48px', padding = '8px 20px 14px') => ({
  type: 'divider',
  values: {
    containerPadding: padding,
    padding: '0px',
    width,
    textAlign: 'center',
    border: {
      borderTopWidth: '1px',
      borderTopStyle: 'solid',
      borderTopColor: color,
    },
  },
});

const buttonBlock = (
  text: string,
  href: string,
  backgroundColor = PALETTE.alerce,
  color = PALETTE.cream,
  containerPadding = '10px 28px'
) => ({
  type: 'button',
  values: {
    containerPadding,
    href: {
      name: 'web',
      values: { href, target: '_blank' },
    },
    buttonColors: {
      color,
      backgroundColor,
      hoverColor: color,
      hoverBackgroundColor: backgroundColor === PALETTE.alerce ? PALETTE.moss : '#9A482B',
    },
    size: {
      autoWidth: false,
      width: '78%',
    },
    textAlign: 'center',
    lineHeight: '120%',
    padding: '15px 28px',
    borderRadius: '8px',
    fontFamily: SERIF,
    fontSize: '15px',
    fontWeight: 700,
    text: `<span>${text}</span>`,
  },
});

const darkEditorialHeader = (eyebrow: string, title: string, subtitle?: string) => ({
  cells: [1],
  columns: [
    {
      contents: [
        imageBlock({
          url: ASSETS.cremaSeal,
          altText: 'Sello Colegio Waldorf Trekan',
          width: 118,
          height: 118,
          maxWidth: '118px',
          containerPadding: '34px 20px 12px',
        }),
        {
          type: 'text',
          values: {
            containerPadding: '2px 28px 6px',
            text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${PALETTE.gold};font-weight:bold;">${eyebrow}</p>`,
          },
        },
        {
          type: 'heading',
          values: {
            headingType: 'h1',
            text: `<span>${title}</span>`,
            color: PALETTE.cream,
            fontSize: '26px',
            fontWeight: 400,
            lineHeight: '132%',
            textAlign: 'center',
            fontFamily: SERIF,
            containerPadding: '4px 32px 10px',
          },
        },
        ...(subtitle
          ? [
              {
                type: 'text',
                values: {
                  containerPadding: '0px 32px 14px',
                  text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:14px;font-style:italic;color:#DDD5C3;">${subtitle}</p>`,
                },
              },
            ]
          : []),
        dividerBlock(PALETTE.gold, '52px', '4px 20px 28px'),
      ],
    },
  ],
  values: {
    backgroundColor: PALETTE.alerce,
    columnsBackgroundColor: PALETTE.alerce,
    padding: '0px',
  },
});

const lightEditorialHeader = (eyebrow: string, title: string, subtitle?: string) => ({
  cells: [1],
  columns: [
    {
      contents: [
        imageBlock({
          url: ASSETS.watercolorLogo,
          altText: 'Colegio Waldorf Trekan',
          width: 112,
          height: 112,
          maxWidth: '112px',
          containerPadding: '30px 20px 10px',
        }),
        {
          type: 'text',
          values: {
            containerPadding: '4px 28px 6px',
            text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${PALETTE.terracotta};font-weight:bold;">${eyebrow}</p>`,
          },
        },
        {
          type: 'heading',
          values: {
            headingType: 'h1',
            text: `<span>${title}</span>`,
            color: PALETTE.moss,
            fontSize: '26px',
            fontWeight: 400,
            lineHeight: '132%',
            textAlign: 'center',
            fontFamily: SERIF,
            containerPadding: '4px 32px 8px',
          },
        },
        ...(subtitle
          ? [
              {
                type: 'text',
                values: {
                  containerPadding: '0px 32px 10px',
                  text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:14px;font-style:italic;color:${PALETTE.muted};">${subtitle}</p>`,
                },
              },
            ]
          : []),
        dividerBlock(PALETTE.gold, '52px', '6px 20px 22px'),
      ],
    },
  ],
  values: {
    backgroundColor: PALETTE.paper,
    columnsBackgroundColor: PALETTE.paper,
    padding: '0px',
  },
});

const photoRow = (url: string, altText: string) => ({
  cells: [1],
  columns: [
    {
      contents: [
        imageBlock({
          url,
          altText,
          width: 560,
          height: 290,
          maxWidth: '100%',
          containerPadding: '0px 28px 8px',
        }),
      ],
    },
  ],
  values: {
    backgroundColor: PALETTE.paper,
    columnsBackgroundColor: PALETTE.paper,
    padding: '0px',
  },
});

const editorialFooter = (signature = 'Ivonne y el Equipo Pedagógico') => ({
  cells: [1],
  columns: [
    {
      contents: [
        {
          type: 'text',
          values: {
            containerPadding: '22px 32px 10px',
            text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:${PALETTE.ink};">Con afecto y respeto por la infancia,<br/><strong style="color:${PALETTE.moss};">${signature}</strong><br/><span style="font-style:italic;color:${PALETTE.muted};font-size:13px;">Colegio Waldorf Trekan · Educamos para la vida</span></p>`,
          },
        },
        dividerBlock(PALETTE.border, '100%', '10px 32px'),
        {
          type: 'text',
          values: {
            containerPadding: '6px 28px 26px',
            text: `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:12px;line-height:1.7;color:${PALETTE.muted};">Las Azaleas 96, Parque Ivian 1 · Puerto Varas, Chile<br/><a href="${BASE_URL}" style="color:${PALETTE.alerce};text-decoration:none;font-weight:bold;">colegiowaldorftrekan.cl</a> · <a href="${BASE_URL}/darse-de-baja" style="color:${PALETTE.muted};text-decoration:underline;">Darse de baja de esta lista</a></p>`,
          },
        },
      ],
    },
  ],
  values: {
    backgroundColor: PALETTE.linen,
    columnsBackgroundColor: PALETTE.linen,
    padding: '0px',
  },
});

const wrapDesign = (rows: unknown[]) => ({
  schemaVersion: 16,
  body: {
    rows,
    values: {
      backgroundColor: PALETTE.canvas,
      contentWidth: '620px',
      fontFamily: SERIF,
      textColor: PALETTE.ink,
    },
  },
});

const bodyParagraph = (html: string, padding = '22px 32px 12px') => ({
  type: 'text',
  values: {
    containerPadding: padding,
    text: `<div style="font-family:Georgia,serif;font-size:15.5px;line-height:1.78;color:${PALETTE.ink};text-align:left;">${html}</div>`,
  },
});

const twoColumnHighlightRow = (
  left: { eyebrow: string; title: string; body: string },
  right: { eyebrow: string; title: string; body: string }
) => {
  const renderCard = (card: { eyebrow: string; title: string; body: string }) => ({
    contents: [
      {
        type: 'text',
        values: {
          containerPadding: '18px 20px',
          text: `<div style="border-top:2px solid ${PALETTE.gold};padding-top:12px;font-family:Georgia,serif;color:${PALETTE.ink};">
                    <p style="margin:0 0 6px;font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:${PALETTE.terracotta};font-weight:bold;">${card.eyebrow}</p>
                    <p style="margin:0 0 8px;font-size:16px;font-weight:bold;color:${PALETTE.moss};">${card.title}</p>
                    <p style="margin:0;font-size:14px;line-height:1.65;color:${PALETTE.ink};">${card.body}</p>
                  </div>`,
        },
      },
    ],
    values: { backgroundColor: PALETTE.linen, padding: '4px' },
  });

  return {
    cells: [1, 1],
    columns: [renderCard(left), renderCard(right)],
    values: {
      backgroundColor: PALETTE.paper,
      columnsBackgroundColor: PALETTE.linen,
      padding: '6px 28px 14px',
    },
  };
};

type ConvocatoriaTemplateOpts = {
  id: string;
  name: string;
  description: string;
  defaultSubject: string;
  eyebrow: string;
  headerTitle: string;
  headerSubtitle: string;
  photoUrl: string;
  photoAlt: string;
  introHtml: string;
  sectionTitle: string;
  leftCard: { eyebrow: string; title: string; body: string };
  rightCard: { eyebrow: string; title: string; body: string };
  closingHtml: string;
  visitBoxTitle: string;
  visitBoxBody: string;
  whatsappText: string;
};

const buildConvocatoriaTemplate = (opts: ConvocatoriaTemplateOpts) => ({
  id: opts.id,
  name: opts.name,
  description: opts.description,
  defaultSubject: opts.defaultSubject,
  design: wrapDesign([
    darkEditorialHeader(opts.eyebrow, opts.headerTitle, opts.headerSubtitle),
    {
      cells: [1],
      columns: [
        {
          contents: [
            imageBlock({
              url: opts.photoUrl,
              altText: opts.photoAlt,
              width: 560,
              height: 290,
              maxWidth: '100%',
              containerPadding: '24px 28px 6px',
            }),
            bodyParagraph(opts.introHtml, '20px 32px 18px'),
            {
              type: 'text',
              values: {
                containerPadding: '4px 32px 10px',
                text: `<h2 style="margin:0;font-family:Georgia,serif;font-size:19px;font-weight:normal;color:${PALETTE.moss};text-align:left;">${opts.sectionTitle}</h2>`,
              },
            },
          ],
        },
      ],
      values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
    },
    twoColumnHighlightRow(opts.leftCard, opts.rightCard),
    {
      cells: [1],
      columns: [
        {
          contents: [
            bodyParagraph(
              `${opts.closingHtml}
               <div style="background-color:${PALETTE.linen};border-left:3px solid ${PALETTE.gold};padding:14px 18px;margin:18px 0;border-radius:4px;">
                 <p style="margin:0 0 6px;font-weight:bold;color:${PALETTE.moss};">${opts.visitBoxTitle}</p>
                 <p style="margin:0;font-size:14.5px;line-height:1.65;">${opts.visitBoxBody}</p>
               </div>
               <p style="margin:0;">Para coordinar día y horario, pueden responder este correo o escribir directamente al WhatsApp de Admisión coordinado por Ivonne:</p>`,
              '14px 32px 16px'
            ),
            buttonBlock(
              'Coordinar Visita por WhatsApp',
              `https://wa.me/56967765106?text=${encodeURIComponent(opts.whatsappText)}`,
              PALETTE.alerce,
              PALETTE.cream,
              '6px 28px 8px'
            ),
            buttonBlock(
              `Conocer más sobre Admisión ${yr}`,
              `${BASE_URL}/admision`,
              PALETTE.terracotta,
              '#FFFFFF',
              '4px 28px 28px'
            ),
          ],
        },
      ],
      values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
    },
    editorialFooter('Ivonne y el Equipo Pedagógico'),
  ]),
});

export const emailTemplates = [
  {
    id: 'apertura-bigrado-2-3',
    name: `Convocatoria Bigrado 2° y 3° Básico (${yr})`,
    description: 'Propuesta pedagógica e invitación a visita para el Bigrado 2°-3°.',
    defaultSubject: `🌿 Convocatoria Bigrado 2° y 3° Básico ${yr} en Trekan`,
    design: wrapDesign([
      darkEditorialHeader(
        `Ciclo Escolar ${yr} · Puerto Varas`,
        'Convocatoria Bigrado 2° y 3° Básico',
        'Educamos para la vida en grupos pequeños y cercanos'
      ),
      {
        cells: [1],
        columns: [
          {
            contents: [
              imageBlock({
                url: ASSETS.casonaPhoto,
                altText: 'Casona del Colegio Waldorf Trekan en Parque Ivian, Puerto Varas',
                width: 560,
                height: 290,
                maxWidth: '100%',
                containerPadding: '24px 28px 6px',
              }),
              bodyParagraph(
                `<p style="margin:0 0 16px;">Estimada familia,</p>
                 <p style="margin:0 0 16px;">Nos dirigimos a ustedes con especial alegría y gratitud. Hace algún tiempo nos compartieron su interés en formar parte de nuestro colegio para el camino escolar de su hijo/a, y hoy queremos compartirles una oportunidad muy concreta para el ciclo ${yr}.</p>
                 <p style="margin:0;">Al reunir a las familias interesadas en <strong style="color:${PALETTE.moss};">2° y 3° Básico (${yr})</strong>, estamos muy cerca de completar el quórum para confirmar la apertura del <strong style="color:${PALETTE.moss};">Bigrado 2° y 3° Básico</strong>. Por ello convocamos directamente a quienes mantienen un interés vivo en el proyecto para dar este paso juntos.</p>`,
                '20px 32px 18px'
              ),
              {
                type: 'text',
                values: {
                  containerPadding: '4px 32px 10px',
                  text: `<h2 style="margin:0;font-family:Georgia,serif;font-size:19px;font-weight:normal;color:${PALETTE.moss};text-align:left;">¿Por qué un Bigrado en la pedagogía Waldorf?</h2>`,
                },
              },
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      twoColumnHighlightRow(
        {
          eyebrow: '7 – 8 años',
          title: '2° Básico',
          body: 'El niño transita la época de las fábulas y leyendas. Aprende desde el asombro y encuentra en los compañeros mayores un referente sereno y fraterno.',
        },
        {
          eyebrow: '8 – 9 años',
          title: '3° Básico',
          body: 'Cruza el hito del «Rubicón» hacia los oficios y el arraigo en la tierra, asumiendo un rol natural de cuidado y guía hacia los más pequeños.',
        }
      ),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">Esta convivencia entre dos etapas continuas deja atrás la masividad, cuida los ritmos diarios de la infancia y preserva la calidez de una sala pequeña bajo el acompañamiento de maestros dedicados, con un <strong style="color:${PALETTE.moss};">límite estricto de máximo 16 niños</strong>.</p>
                 <div style="background-color:${PALETTE.linen};border-left:3px solid ${PALETTE.gold};padding:14px 18px;margin:18px 0;border-radius:4px;">
                   <p style="margin:0 0 6px;font-weight:bold;color:${PALETTE.moss};">Los invitamos a una visita pedagógica tranquila</p>
                   <p style="margin:0;font-size:14.5px;line-height:1.65;">Abrimos las puertas de nuestra casona en <strong>Las Azaleas 96, Parque Ivian 1, Puerto Varas</strong> para recorrer la sala, respirar el entorno natural y conversar en calma sobre su confirmación y el quórum de apertura.</p>
                 </div>
                 <p style="margin:0;">Para coordinar día y horario, pueden responder este correo o escribir directamente al WhatsApp de Admisión coordinado por Ivonne:</p>`,
                '14px 32px 16px'
              ),
              buttonBlock(
                'Coordinar Visita por WhatsApp',
                `https://wa.me/56967765106?text=${encodeURIComponent(`Hola Ivonne, recibí el correo sobre el Bigrado 2° y 3° Básico ${yr} y nos gustaría coordinar una visita pedagógica.`)}`,
                PALETTE.alerce,
                PALETTE.cream,
                '6px 28px 8px'
              ),
              buttonBlock(
                `Conocer más sobre Admisión ${yr}`,
                `${BASE_URL}/admision`,
                PALETTE.terracotta,
                '#FFFFFF',
                '4px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('Ivonne y el Equipo Pedagógico'),
    ]),
  },
  buildConvocatoriaTemplate({
    id: 'apertura-bigrado-4-5',
    name: `Convocatoria Bigrado 4° y 5° Básico (${yr})`,
    description: 'Propuesta pedagógica e invitación a visita para el Bigrado 4°-5°.',
    defaultSubject: `🌿 Convocatoria Bigrado 4° y 5° Básico ${yr} en Trekan`,
    eyebrow: `Ciclo Escolar ${yr} · Puerto Varas`,
    headerTitle: 'Convocatoria Bigrado 4° y 5° Básico',
    headerSubtitle: 'Arraigo, oficio y armonía en grupos pequeños',
    photoUrl: ASSETS.oficiosPhoto,
    photoAlt: 'Estudiantes trabajando con lana natural y oficios en Colegio Waldorf Trekan',
    introHtml: `<p style="margin:0 0 16px;">Estimada familia,</p>
      <p style="margin:0 0 16px;">Nos dirigimos a ustedes con especial alegría. Hace algún tiempo nos compartieron su interés en nuestro colegio para el camino escolar de su hijo/a, y hoy queremos presentarles una oportunidad concreta para el ciclo ${yr}.</p>
      <p style="margin:0;">Al reunir a las familias interesadas en <strong style="color:${PALETTE.moss};">4° y 5° Básico (${yr})</strong>, estamos avanzando para consolidar el grupo de nuestro <strong style="color:${PALETTE.moss};">Bigrado 4° y 5° Básico</strong>. Convocamos directamente a quienes buscan una educación viva, profunda y sin apuros para esta etapa.</p>`,
    sectionTitle: '¿Cómo acompañamos esta etapa en un Bigrado Waldorf?',
    leftCard: {
      eyebrow: '9 – 10 años',
      title: '4° Básico',
      body: 'Tras el hito de los nueve años, el niño observa el mundo con mayor arraigo. Trabaja la mitología nórdica, la zoología comparada, las fracciones y la geografía local.',
    },
    rightCard: {
      eyebrow: '10 – 11 años',
      title: '5° Básico',
      body: 'Transita la armonía de la infancia media junto a la botánica, las antiguas civilizaciones y la Grecia Clásica, fortaleciendo la confianza y el ejemplo sereno hacia los menores.',
    },
    closingHtml: `<p style="margin:0 0 16px;">En una escuela Waldorf, aprender entre dos cursos cercanos fortalece la colaboración por sobre la competencia, cuidando los ritmos diarios y el trabajo con las manos en salas con un <strong style="color:${PALETTE.moss};">límite estricto de máximo 16 niños</strong>.</p>`,
    visitBoxTitle: 'Los invitamos a una visita pedagógica tranquila',
    visitBoxBody: `Abrimos las puertas de nuestra casona en <strong>Las Azaleas 96, Parque Ivian 1, Puerto Varas</strong> para conocer la sala, conversar con el equipo pedagógico y revisar juntos las vacantes ${yr} de 4° y 5° Básico.`,
    whatsappText: `Hola Ivonne, recibí el correo sobre el Bigrado 4° y 5° Básico ${yr} y nos gustaría coordinar una visita pedagógica.`,
  }),
  buildConvocatoriaTemplate({
    id: 'apertura-bigrado-6-7',
    name: `Convocatoria Bigrado 6° y 7° Básico (${yr})`,
    description: 'Propuesta pedagógica e invitación a visita para el Bigrado 6°-7°.',
    defaultSubject: `🌿 Convocatoria Bigrado 6° y 7° Básico ${yr} en Trekan`,
    eyebrow: `Ciclo Escolar ${yr} · Puerto Varas`,
    headerTitle: 'Convocatoria Bigrado 6° y 7° Básico',
    headerSubtitle: 'Pensamiento vivo, observación rigurosa y autonomía',
    photoUrl: ASSETS.salaPhoto,
    photoAlt: 'Sala de clases luminosa con materiales nobles en Colegio Waldorf Trekan',
    introHtml: `<p style="margin:0 0 16px;">Estimada familia,</p>
      <p style="margin:0 0 16px;">Nos ponemos en contacto con ustedes porque en su momento nos manifestaron interés en una educación más humana y consciente para esta etapa decisiva del crecimiento. Hoy queremos compartirles nuestra propuesta para el ciclo ${yr}.</p>
      <p style="margin:0;">Junto a las familias interesadas en <strong style="color:${PALETTE.moss};">6° y 7° Básico (${yr})</strong>, estamos convocando a quienes desean confirmar un cupo en nuestro <strong style="color:${PALETTE.moss};">Bigrado 6° y 7° Básico</strong>, un espacio cuidado para entrar a la preadolescencia con solidez y sentido.</p>`,
    sectionTitle: '¿Qué distingue al Bigrado 6° y 7° en la pedagogía Waldorf?',
    leftCard: {
      eyebrow: '11 – 12 años',
      title: '6° Básico',
      body: 'Despierta el pensamiento causal y el juicio propio a través de Roma, la Edad Media, la geometría con compás, la mineralogía y los primeros experimentos de física.',
    },
    rightCard: {
      eyebrow: '12 – 13 años',
      title: '7° Básico',
      body: 'Se abre a los descubrimientos del Renacimiento, la astronomía, el álgebra y la química fenomenológica, canalizando su fuerza interior en proyectos concretos.',
    },
    closingHtml: `<p style="margin:0 0 16px;">Lejos de la masividad y de la sobreexposición a pantallas, este grupo aprende desde la observación directa del fenómeno, la palabra viva y el diálogo cercano con maestros dedicados, manteniendo un <strong style="color:${PALETTE.moss};">límite estricto de máximo 16 estudiantes</strong>.</p>`,
    visitBoxTitle: 'Los invitamos a conversar en nuestra casona',
    visitBoxBody: `Las puertas de <strong>Las Azaleas 96, Parque Ivian 1, Puerto Varas</strong> están abiertas para recibirlos en una visita tranquila, recorrer el espacio y conversar sobre la organización del grupo y las vacantes ${yr}.`,
    whatsappText: `Hola Ivonne, recibí el correo sobre el Bigrado 6° y 7° Básico ${yr} y nos gustaría coordinar una visita pedagógica.`,
  }),
  {
    id: 'apertura-kinder',
    name: `Convocatoria Jardín Infantil y Kínder (${yr})`,
    description: 'Invitación pedagógica y visita a la sala del Primer Septenio (3 a 5 años).',
    defaultSubject: `🌱 Jardín Infantil y Kínder ${yr} en Trekan`,
    design: wrapDesign([
      darkEditorialHeader(
        `Primer Septenio · Ciclo ${yr}`,
        'Jardín Infantil y Kínder en Trekan',
        'Juego libre, ritmo y cobijo entre los 3 y 5 años'
      ),
      {
        cells: [1],
        columns: [
          {
            contents: [
              imageBlock({
                url: ASSETS.jardinPhoto,
                altText: 'Sala de Jardín Infantil y Kínder con madera y materiales nobles en Colegio Waldorf Trekan',
                width: 560,
                height: 290,
                maxWidth: '100%',
                containerPadding: '24px 28px 6px',
              }),
              bodyParagraph(
                `<p style="margin:0 0 16px;">Estimada familia,</p>
                 <p style="margin:0 0 16px;">Hace un tiempo se acercaron a conocernos consultando por nuestro <strong style="color:${PALETTE.moss};">Jardín Infantil y Kínder (${yr})</strong>. Hoy queremos contarles cómo cuidamos esta primera etapa y extenderles una invitación personal a conocer nuestra sala en Puerto Varas.</p>
                 <p style="margin:0;">En la pedagogía Waldorf, el primer septenio vive bajo una certeza sencilla y profunda: <strong style="color:${PALETTE.moss};">el mundo es bueno</strong>. En Trekan protegemos ese tiempo sin apuros ni pantallas, permitiendo que cada niño madure desde el movimiento, la imitación y el juego genuino.</p>`,
                '20px 32px 18px'
              ),
              {
                type: 'text',
                values: {
                  containerPadding: '4px 32px 10px',
                  text: `<h2 style="margin:0;font-family:Georgia,serif;font-size:19px;font-weight:normal;color:${PALETTE.moss};text-align:left;">¿Cómo viven el día en nuestro Jardín?</h2>`,
                },
              },
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      twoColumnHighlightRow(
        {
          eyebrow: '3 – 5 años · Sala hogareña',
          title: 'Materiales nobles e imaginación',
          body: 'Maderas, sedas y lanas dejan espacio a lo que el niño crea por sí mismo. Sin sobreestimulación ni juguetes cerrados, la voluntad crece desde el hacer.',
        },
        {
          eyebrow: 'Respiración diaria',
          title: 'Ritmo, pan y naturaleza',
          body: 'La jornada alterna rondas, cuentos, amasado de pan y juego libre al aire libre en el entorno verde de Parque Ivian, dando seguridad y calma.',
        }
      ),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">Cuidamos un ambiente íntimo y familiar con un <strong style="color:${PALETTE.moss};">límite estricto de máximo 16 niños</strong>, acompañados con calidez y presencia por nuestras educadoras de jardín.</p>
                 <div style="background-color:${PALETTE.linen};border-left:3px solid ${PALETTE.gold};padding:14px 18px;margin:18px 0;border-radius:4px;">
                   <p style="margin:0 0 6px;font-weight:bold;color:${PALETTE.moss};">Los invitamos a conocer la sala de Jardín en persona</p>
                   <p style="margin:0;font-size:14.5px;line-height:1.65;">Más allá de cualquier descripción, un jardín se siente al entrar. Las puertas de nuestra casona en <strong>Las Azaleas 96, Parque Ivian 1, Puerto Varas</strong> están abiertas para recibirlos en una visita tranquila y conversar sobre las vacantes ${yr}.</p>
                 </div>
                 <p style="margin:0;">Pueden responder este correo o escribirnos directamente al WhatsApp de Admisión para coordinar su visita:</p>`,
                '14px 32px 16px'
              ),
              buttonBlock(
                'Coordinar Visita al Jardín por WhatsApp',
                `https://wa.me/56967765106?text=${encodeURIComponent(`Hola Ivonne, recibí el correo sobre Jardín Infantil y Kínder ${yr} y nos gustaría coordinar una visita pedagógica.`)}`,
                PALETTE.alerce,
                PALETTE.cream,
                '6px 28px 8px'
              ),
              buttonBlock(
                `Conocer más sobre Admisión ${yr}`,
                `${BASE_URL}/admision`,
                PALETTE.terracotta,
                '#FFFFFF',
                '4px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('Ivonne y el Equipo de Jardín Trekan'),
    ]),
  },
  {
    id: 'charla-informativa',
    name: 'Invitación a Charla Informativa',
    description: 'Invita a familias nuevas a conocer la casona y la pedagogía.',
    design: wrapDesign([
      lightEditorialHeader(
        `Encuentro Presencial · Admisión ${yr}`,
        'Descubre una educación con sentido',
        'Una conversación tranquila en nuestra casona de Parque Ivian'
      ),
      photoRow(ASSETS.salaPhoto, 'Sala de clases y trabajo manual en Colegio Waldorf Trekan'),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">Estimada familia,</p>
                 <p style="margin:0 0 16px;">Creemos profundamente que un colegio no se conoce leyendo un folleto, sino sintiendo el espacio. Por eso, antes de avanzar en nuestro proceso de <strong style="color:${PALETTE.moss};">Admisión ${yr}</strong>, queremos extenderles una invitación muy especial.</p>
                 <p style="margin:0 0 16px;">Nos encantaría abrirles las puertas de nuestro refugio en Puerto Varas para tomarnos un té, conversar sin apuros y que puedan vivenciar en primera persona cómo acompañamos el aprendizaje y desarrollo de los niños y niñas.</p>
                 <p style="margin:0;">Será una instancia íntima donde podrán resolver todas sus inquietudes sobre nuestra pedagogía, conocer a los maestros y respirar el ambiente donde sus hijos pasarán sus próximos años. <strong style="color:${PALETTE.moss};">Los cupos para este encuentro son limitados.</strong></p>`,
                '20px 32px 18px'
              ),
              buttonBlock(
                'Inscribirse a la Charla',
                `${BASE_URL}/admision`,
                PALETTE.terracotta,
                '#FFFFFF',
                '6px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('Ivonne y el Equipo Trekan'),
    ]),
  },
  {
    id: 'boletin-temporada',
    name: 'Boletín de Temporada y Ritmos',
    description: 'Envía novedades sobre los ritmos y festividades de la escuela.',
    design: wrapDesign([
      darkEditorialHeader(
        'Crónica de la Comunidad',
        'El Ritmo de las Estaciones en Trekan',
        'Cuidar el tiempo interior de la infancia'
      ),
      photoRow(ASSETS.oficiosPhoto, 'Estudiantes tejiendo con lana natural en Colegio Waldorf Trekan'),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">Querida comunidad,</p>
                 <p style="margin:0 0 16px;">A medida que cambia la luz del sur y la naturaleza transforma sus colores alrededor de nuestra casona, en la escuela también acompañamos cada época con gestos concretos, música, trabajo manual y relato vivo.</p>
                 <p style="margin:0;">Nuestros niños preparan con dedicación sus oficios, sus faroles y sus cuadernos de época, recordándonos que el aprendizaje duradero nace de la calma, del hacer con las manos y del encuentro entre familias y maestros.</p>`,
                '20px 32px 18px'
              ),
              buttonBlock(
                'Leer Crónicas en Nuestra Web',
                `${BASE_URL}/noticias`,
                PALETTE.alerce,
                PALETTE.cream,
                '6px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('Comunidad y Maestros Trekan'),
    ]),
  },
  {
    id: 'recordatorio-entrevista',
    name: 'Recordatorio de Entrevista Familiar',
    description: 'Recordatorio cálido de asistencia a entrevistas.',
    design: wrapDesign([
      lightEditorialHeader(
        'Equipo de Acogida',
        'Confirmación de Encuentro Familiar',
        'Los esperamos con calma y un té cálido'
      ),
      photoRow(ASSETS.jardinPhoto, 'Espacio de madera y juego libre en Colegio Waldorf Trekan'),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">Hola,</p>
                 <p style="margin:0 0 16px;">Te escribimos desde el equipo de acogida del <strong style="color:${PALETTE.moss};">Colegio Waldorf Trekan</strong> para recordarte que se acerca nuestra entrevista familiar.</p>
                 <p style="margin:0 0 16px;">Para nosotros es un momento muy especial conocer a quienes desean caminar junto a esta comunidad educativa. Te esperamos en nuestra casona de Las Azaleas 96, Parque Ivian 1, Puerto Varas.</p>
                 <p style="margin:0;font-size:14px;color:${PALETTE.muted};">Si por algún motivo necesitan reagendar, por favor avísanos respondiendo a este correo o por WhatsApp para organizar nuestros ritmos.</p>`,
                '20px 32px 18px'
              ),
              buttonBlock(
                'Confirmar Asistencia por WhatsApp',
                'https://wa.me/56967765106',
                PALETTE.alerce,
                PALETTE.cream,
                '6px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('Ivonne · Admisión y Acogida'),
    ]),
  },
  {
    id: 'apertura-admision',
    name: `Apertura Admisión ${yr} (Estratégico)`,
    description: 'Anuncio oficial de matrículas y vacantes en grupos reducidos.',
    design: wrapDesign([
      darkEditorialHeader(
        `Admisión Oficial ${yr}`,
        `Matrículas Abiertas · Ciclo ${yr}`,
        'Raíces para crecer libres en Puerto Varas'
      ),
      {
        cells: [1],
        columns: [
          {
            contents: [
              imageBlock({
                url: ASSETS.aficheAdmision,
                altText: `Afiche Admisión ${yr} Colegio Waldorf Trekan`,
                width: 420,
                height: 746,
                maxWidth: '420px',
                containerPadding: '26px 28px 8px',
              }),
              bodyParagraph(
                `<p style="margin:0 0 16px;">Estimada familia,</p>
                 <p style="margin:0 0 16px;">Nos dirigimos a ustedes con especial entusiasmo porque, en el pasado, nos confiaron su interés en nuestro proyecto educativo. Hoy queremos honrar esa cercanía dándoles un aviso prioritario: <strong style="color:${PALETTE.moss};">hemos abierto oficialmente el proceso de Admisión y Matrículas para el Ciclo Escolar ${yr}.</strong></p>
                 <p style="margin:0 0 16px;">En el Colegio Waldorf Trekan cultivamos un refugio de aprendizaje donde respetamos los ritmos biológicos de la infancia, alejados de la sobreestimulación y enfocados en el desarrollo integral de cada niño.</p>
                 <p style="margin:0;">Para cuidar la calidad humana de nuestras salas, <strong style="color:${PALETTE.moss};">mantenemos un límite estricto de máximo 16 niños por curso</strong>. Si sienten el llamado de sumarse a nuestra comunidad, pueden revisar nuestra propuesta y postular en línea:</p>`,
                '18px 32px 18px'
              ),
              buttonBlock(
                `Ir al Portal de Admisión ${yr}`,
                `${BASE_URL}/admision`,
                PALETTE.alerce,
                PALETTE.cream,
                '6px 28px 8px'
              ),
              buttonBlock(
                'Escribir a Ivonne por WhatsApp',
                `https://wa.me/56967765106?text=${encodeURIComponent(`Hola Ivonne, recibí el correo sobre Admisiones ${yr} y tengo una duda.`)}`,
                PALETTE.terracotta,
                '#FFFFFF',
                '4px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('El Equipo del Colegio Waldorf Trekan'),
    ]),
  },
  {
    id: 'nurturing-comunidad',
    name: 'Mensaje de los Maestros',
    description: 'Mensaje profundo y cálido sobre pedagogía y ritmo infantil.',
    design: wrapDesign([
      lightEditorialHeader(
        'Carta de los Maestros',
        '«Recibe al niño con reverencia...»',
        '«...edúcalo con amor y envíalo adelante con libertad.» — Rudolf Steiner'
      ),
      photoRow(ASSETS.casonaPhoto, 'Entorno natural del Colegio Waldorf Trekan en Puerto Varas'),
      {
        cells: [1],
        columns: [
          {
            contents: [
              bodyParagraph(
                `<p style="margin:0 0 16px;">A ustedes, que se acercaron a conocernos hace algún tiempo, queremos enviarles un saludo cálido desde nuestra escuela.</p>
                 <p style="margin:0 0 16px;">Acompañar la crianza hoy plantea desafíos profundos. Frente al acelere cotidiano y la sobreestimulación, en Trekan protegemos espacios de silencio, juego libre, contacto vivo con la naturaleza y desarrollo genuino de la voluntad.</p>
                 <p style="margin:0;">Nuestras puertas siguen abiertas si desean conversar o visitar la casona para profundizar juntos en este camino.</p>`,
                '20px 32px 18px'
              ),
              buttonBlock(
                'Visitar Nuestra Web',
                BASE_URL,
                PALETTE.terracotta,
                '#FFFFFF',
                '6px 28px 28px'
              ),
            ],
          },
        ],
        values: { backgroundColor: PALETTE.paper, columnsBackgroundColor: PALETTE.paper, padding: '0px' },
      },
      editorialFooter('El Claustro de Maestros · Trekan'),
    ]),
  },
];
