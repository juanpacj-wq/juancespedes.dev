import type { ContactField, ContactIssueCode } from '../../domain/contact/contact-request';
import type { Capability } from '../../domain/project/capability';
import type { ProjectKind, ProjectTrack } from '../../domain/project/project';
import type { Locale } from '../../domain/shared/locale';

/*
 * Interface strings. Content (projects, profile) lives in content/; this file only holds
 * the words of the interface itself. English is typed against Spanish, so a missing or extra key
 * in either language is a compile error.
 */

const es = {
  meta: {
    siteName: 'Juan Céspedes',
    defaultDescription:
      'Ingeniero de sistemas en Barranquilla: desarrollo full-stack, datos y automatización. Siete sistemas en producción, casos de estudio y servicios.',
  },
  a11y: {
    skipToContent: 'Saltar al contenido',
    mainNavigation: 'Navegación principal',
    external: '(se abre en otra pestaña)',
  },
  nav: {
    home: 'Inicio',
    notes: 'Notas',
    now: 'Ahora',
    projects: 'Proyectos',
    skills: 'Stack',
    services: 'Servicios',
    contact: 'Contacto',
    menu: 'Menú',
    close: 'Cerrar',
  },
  language: {
    switchTo: 'Read this page in English',
    short: 'EN',
  },
  availability: {
    available: 'Disponible para proyectos',
  },
  profile: {
    name: 'Juan Céspedes',
    role: 'Ingeniero de sistemas · full-stack · datos · automatización',
    location: 'Barranquilla, Colombia · remoto',
    portraitAlt: 'Retrato de Juan Céspedes',
  },
  footer: {
    sourceCode: 'Código fuente',
    rights: 'Contenido © Juan Pablo Céspedes. Código con licencia MIT.',
    privacy: 'Aviso de privacidad',
    art: 'Narciso: Caravaggio, 1597 a 1599. Flores: Hans Simon Holtzbecker, hacia 1650. Obras en dominio público.',
  },
  metric: {
    source: 'Fuente',
  },
  period: {
    present: 'hoy',
    to: 'a',
  },
  hero: {
    /** Read after the name by screen readers and search engines. */
    headlineText:
      'Hola, soy Juan, ingeniero full-stack, de datos, backend, de automatización y de IA aplicada.',
    pitch:
      'Desde 2020 construyo aplicaciones web, flujos de datos y automatizaciones. Hoy opero los sistemas internos de una generadora de energía. Vivo en Barranquilla, Colombia.',
  },
  art: {
    alt: 'Narciso, de Caravaggio: un joven se inclina sobre el borde del agua para mirar su reflejo.',
    flowers: 'Cinco narcisos en flor de una lámina botánica del siglo XVII.',
  },
  statement:
    'Narciso se quedó en la superficie. Yo construyo la interfaz y también lo que hay debajo: los datos, los servicios y los servidores donde corre.',
  about: {
    title: 'Sobre mí',
    paragraphs: [
      'Trabajo por entregables, a precio fijo y en remoto. Me gusta que el resultado se pueda medir: menos horas manuales, menos errores y datos a tiempo.',
    ],
    experience: 'Experiencia',
    education: 'Formación',
  },
  projects: {
    empty: 'Todavía no hay proyectos publicados con esa capacidad.',
    featuredTitle: 'Proyectos',
    viewCase: 'Ver caso de estudio',
    menu: 'Proyectos por área',
    menuToggle: 'Abrir los proyectos por área',
  },
  capabilities: {
    title: 'Stack',
  },
  impact: {
    title: 'Resultados',
  },
  services: {
    title: 'Servicios',
    from: 'desde',
    quoted: 'Por cotización',
    currencyNote: 'Valores en pesos colombianos (COP).',
    deliverables: 'Recibes',
    processTitle: 'Cómo trabajamos',
    cta: 'Cuéntame tu proyecto',
  },
  credentials: {
    title: 'Certificaciones',
    verify: 'Verificar',
  },
  contact: {
    title: 'Hablemos',
    description: 'Respondo en menos de 24 horas hábiles.',
  },
  form: {
    name: 'Nombre',
    email: 'Correo electrónico',
    message: '¿En qué te puedo ayudar?',
    messageHint: 'Cuéntame el problema, el plazo y cualquier restricción que conozcas.',
    consent: 'Acepto el tratamiento de mis datos para responder esta solicitud, según el',
    consentLink: 'aviso de privacidad',
    submit: 'Enviar mensaje',
    sending: 'Enviando...',
    sent: '¡Gracias! Tu mensaje llegó. Te respondo pronto a tu correo.',
    noScript:
      'Para enviar el formulario se necesita JavaScript (verificación anti-spam). También puedes escribirme directamente al correo.',
    errors: {
      invalid: 'Revisa los campos marcados.',
      'rate-limited': 'Enviaste varios mensajes seguidos. Espera un minuto e inténtalo de nuevo.',
      'verification-failed':
        'No pudimos verificar que eres una persona. Recarga la página e inténtalo de nuevo.',
      'delivery-failed':
        'No se pudo entregar el mensaje. Inténtalo de nuevo o escríbeme directamente al correo.',
      network: 'No hay conexión. Revisa tu internet e inténtalo de nuevo.',
    },
    fieldErrors: {
      'name.required': 'Escribe tu nombre.',
      'name.too-short': 'El nombre es muy corto.',
      'name.too-long': 'El nombre es muy largo.',
      'email.required': 'Escribe tu correo.',
      'email.invalid-email': 'Escribe un correo válido, por ejemplo nombre@empresa.com.',
      'email.too-long': 'El correo es muy largo.',
      'message.required': 'Cuéntame en qué te puedo ayudar.',
      'message.too-short': 'Dame un poco más de contexto (mínimo 20 caracteres).',
      'message.too-long': 'El mensaje supera los 5.000 caracteres.',
      'consent.consent-required': 'Necesito tu autorización para responderte.',
    },
  },
  project: {
    back: 'Todos los proyectos',
    gallery: 'Imágenes del proyecto',
    facts: 'Ficha del proyecto',
    role: 'Rol',
    period: 'Periodo',
    stack: 'Tecnologías',
    links: 'Enlaces públicos',
    anonymizedNote:
      'Sistema interno: el código es privado, y los nombres, datos y diagramas se omitieron o se recrearon.',
    results: 'Resultados',
    problem: 'El problema',
    responsibilities: 'Mi rol',
    constraints: 'Restricciones',
    decisions: 'Decisiones',
    discarded: 'Descartado',
    architecture: 'Arquitectura',
    diagram: 'Diagrama de arquitectura',
    flows: 'Cómo se mueven los datos',
    flowTo: 'hacia',
    lessons: 'Qué haría distinto',
    businessQuestions: 'Preguntas que responde',
    dataSources: 'Fuentes de datos',
    highlightedMeasures: 'Medidas destacadas',
    tool: 'Herramienta',
    repository: 'Repositorio',
    license: 'Licencia',
    install: 'Instalación',
    platform: 'Plataforma',
    automates: 'Qué automatiza',
    more: 'Más proyectos',
    previous: 'Anterior',
    nextCase: 'Siguiente caso',
    solution: 'La solución',
    enlarge: 'Ampliar imagen',
    previousImage: 'Imagen anterior',
    nextImage: 'Imagen siguiente',
    closeImage: 'Cerrar imagen',
    responsive: 'Se adapta a cada pantalla',
    screens: 'Capturas en teléfono y tableta',
    overview: 'En resumen',
    before: 'Antes',
    after: 'Después',
    howIHelped: 'Áreas',
    chapters: 'Secciones del caso',
    previousStep: 'Paso anterior',
    nextStep: 'Paso siguiente',
    ctaTitle: '¿Trabajas en algo parecido?',
    ctaContact: 'Escríbeme',
    liveReport: 'Pruébalo en vivo',
    liveReportOpen: 'Cargar el informe interactivo',
    liveReportNote:
      'Réplica con datos de prueba publicada en Power BI. Se carga desde los servidores de Microsoft solo cuando haces clic.',
    liveReportNewTab: 'Abrir en una pestaña nueva',
  },
  chat: {
    title: 'Pregúntale a mi portafolio',
    label: 'Tu pregunta',
    placeholder: '¿Ha trabajado con Oracle?',
    thinking: 'Pensando...',
    verifying: 'Verificando que eres una persona...',
    you: 'Tú',
    assistant: 'Asistente',
    example1: '¿Ha trabajado con Oracle?',
    example2: '¿Qué hizo en el portal corporativo?',
    example3: '¿Cómo trabaja en un proyecto freelance?',
    disclaimer:
      'Responde un modelo de IA (DeepSeek) solo con lo publicado aquí. Puede equivocarse, las conversaciones no se guardan y no debes escribir datos personales.',
    refused: 'No puedo responder esa pregunta. Prueba con otra sobre mi trabajo o escríbeme.',
    truncated: '(respuesta recortada)',
    clear: 'Nueva conversación',
    open: 'Pregúntame',
    tooltip: 'Pregúntale a mi portafolio',
    name: 'Pregúntame',
    about: 'Sobre el asistente',
    close: 'Cerrar',
    greeting: '👋 Hola, soy el asistente de Juan.',
    intro: 'Respondo con lo que está publicado en este sitio. Prueba con una de estas:',
    send: 'Enviar',
    caseLink: 'Caso de estudio',
    errors: {
      disabled:
        'El asistente no está disponible en este momento. Escríbeme directamente a {email}.',
      invalid: 'Escribe una pregunta de entre 3 y 500 caracteres.',
      'rate-limited': 'Hiciste varias preguntas seguidas. Espera un minuto e inténtalo de nuevo.',
      'verification-failed':
        'No pudimos verificar que eres una persona. Recarga la página e inténtalo de nuevo.',
      paused: 'El asistente está en pausa por ahora. Escríbeme directamente a {email}.',
      'visitor-limit': 'Llegaste al límite de preguntas de hoy. Escríbeme directamente a {email}.',
      'daily-limit': 'El asistente llegó a su límite de hoy. Escríbeme directamente a {email}.',
      failed: 'Algo falló al responder. Inténtalo de nuevo o escríbeme a {email}.',
      network: 'No hay conexión. Revisa tu internet e inténtalo de nuevo.',
    },
  },
  palette: {
    open: 'Buscar',
    title: 'Buscar en el sitio',
    placeholder: 'Páginas, proyectos, notas o acciones',
    results: 'Resultados',
    empty: 'Nada coincide con esa búsqueda.',
    loading: 'Cargando...',
    close: 'Cerrar',
    hint: 'Flechas para moverte, Enter para abrir, Esc para cerrar',
    groups: {
      pages: 'Páginas',
      projects: 'Proyectos',
      notes: 'Notas',
      actions: 'Acciones',
    },
    switchLanguage: 'Ver esta página en inglés',
    copyEmail: 'Copiar mi correo',
    copied: 'Correo copiado',
  },
  notes: {
    title: 'Notas técnicas',
    description:
      'Cómo construí o resolví cosas concretas, con el detalle que no cabe en un caso de estudio.',
    published: 'Publicada el',
    updated: 'Actualizada el',
    tags: 'Temas',
    empty: 'Todavía no hay notas publicadas.',
    back: 'Todas las notas',
    contents: 'En esta nota',
  },
  now: {
    title: 'En qué estoy ahora',
    description:
      'Lo que tiene mi atención en este momento: trabajo, lo que estoy construyendo y lo que estoy aprendiendo.',
    updated: 'Actualizada el',
    about: 'Qué es una página "ahora"',
  },
  notFound: {
    title: 'Esta página no existe',
    description:
      'La dirección cambió o tiene un error. Los proyectos, los servicios y el contacto siguen en el inicio.',
    back: 'Volver al inicio',
  },
  capabilityLabels: {
    frontend: 'Frontend',
    backend: 'Backend',
    'data-bi': 'Datos y BI',
    'automation-ai': 'Automatización e IA',
    infrastructure: 'Infraestructura',
    'legacy-systems': 'Sistemas heredados',
  },
  kindLabels: {
    'case-study': 'Caso de estudio',
    report: 'Informe',
    'open-source': 'Código abierto',
    tool: 'Herramienta',
  },
  trackLabels: {
    'full-stack': {
      label: 'Full-stack',
    },
    analytics: {
      label: 'Analítica',
    },
    automation: {
      label: 'IA y automatización',
    },
  },
} as const satisfies Record<string, unknown> & {
  capabilityLabels: Record<Capability, string>;
  kindLabels: Record<ProjectKind, string>;
  trackLabels: Record<ProjectTrack, { label: string }>;
  form: Record<string, unknown> & {
    fieldErrors: Partial<Record<`${ContactField}.${ContactIssueCode}`, string>>;
  };
};

type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Dictionary = Widen<typeof es>;

const en: Dictionary = {
  meta: {
    siteName: 'Juan Céspedes',
    defaultDescription:
      'Systems engineer in Barranquilla, Colombia: full-stack development, data and automation. Seven systems in production, case studies and services.',
  },
  a11y: {
    skipToContent: 'Skip to content',
    mainNavigation: 'Main navigation',
    external: '(opens in a new tab)',
  },
  nav: {
    home: 'Home',
    notes: 'Notes',
    now: 'Now',
    projects: 'Projects',
    skills: 'Stack',
    services: 'Services',
    contact: 'Contact',
    menu: 'Menu',
    close: 'Close',
  },
  language: {
    switchTo: 'Leer esta página en español',
    short: 'ES',
  },
  availability: {
    available: 'Available for projects',
  },
  profile: {
    name: 'Juan Céspedes',
    role: 'Systems engineer · full-stack · data · automation',
    location: 'Barranquilla, Colombia · remote',
    portraitAlt: 'Portrait of Juan Céspedes',
  },
  footer: {
    sourceCode: 'Source code',
    rights: 'Content © Juan Pablo Céspedes. Code under the MIT license.',
    privacy: 'Privacy notice',
    art: 'Narcissus: Caravaggio, 1597 to 1599. Flowers: Hans Simon Holtzbecker, about 1650. Works in the public domain.',
  },
  metric: {
    source: 'Source',
  },
  period: {
    present: 'present',
    to: 'to',
  },
  hero: {
    headlineText: "Hi, I'm Juan, a full-stack, data, backend, automation and applied AI engineer.",
    pitch:
      'Building web applications, data pipelines and automations since 2020. Today I run the internal systems of a power generation company. Based in Barranquilla, Colombia.',
  },
  art: {
    alt: "Caravaggio's Narcissus: a young man leans over the edge of the water to look at his reflection.",
    flowers: 'Five narcissi in bloom from a seventeenth-century botanical plate.',
  },
  statement:
    'Narcissus stayed at the surface. I build the interface and also what is underneath: the data, the services and the servers it runs on.',
  about: {
    title: 'About',
    paragraphs: [
      'I work per deliverable, at a fixed price and remotely. I like results you can measure: fewer manual hours, fewer errors and data on time.',
    ],
    experience: 'Experience',
    education: 'Education',
  },
  projects: {
    empty: 'No published projects with that capability yet.',
    featuredTitle: 'Work',
    viewCase: 'View case study',
    menu: 'Projects by area',
    menuToggle: 'Open the projects by area',
  },
  capabilities: {
    title: 'Stack',
  },
  impact: {
    title: 'Results',
  },
  services: {
    title: 'Services',
    from: 'from',
    quoted: 'Custom quote',
    currencyNote: 'Prices in US dollars (USD).',
    deliverables: 'You get',
    processTitle: 'How we work',
    cta: 'Tell me about your project',
  },
  credentials: {
    title: 'Certifications',
    verify: 'Verify',
  },
  contact: {
    title: "Let's talk",
    description: 'I reply within one business day.',
  },
  form: {
    name: 'Name',
    email: 'Email',
    message: 'How can I help?',
    messageHint: 'Tell me the problem, the timeline and any constraints you know of.',
    consent: 'I agree to the processing of my data to answer this request, under the',
    consentLink: 'privacy notice',
    submit: 'Send message',
    sending: 'Sending...',
    sent: 'Thank you! Your message arrived. I will reply to your email soon.',
    noScript:
      'The form needs JavaScript for spam protection. You can also write to me directly by email.',
    errors: {
      invalid: 'Please check the highlighted fields.',
      'rate-limited': 'You sent several messages in a row. Wait a minute and try again.',
      'verification-failed':
        'We could not verify that you are a person. Reload the page and try again.',
      'delivery-failed':
        'The message could not be delivered. Try again or write to me directly by email.',
      network: 'No connection. Check your internet and try again.',
    },
    fieldErrors: {
      'name.required': 'Please enter your name.',
      'name.too-short': 'The name is too short.',
      'name.too-long': 'The name is too long.',
      'email.required': 'Please enter your email.',
      'email.invalid-email': 'Enter a valid email, for example name@company.com.',
      'email.too-long': 'The email is too long.',
      'message.required': 'Tell me how I can help.',
      'message.too-short': 'Give me a bit more context (at least 20 characters).',
      'message.too-long': 'The message is longer than 5,000 characters.',
      'consent.consent-required': 'I need your consent to reply.',
    },
  },
  project: {
    back: 'All projects',
    gallery: 'Project images',
    facts: 'Project facts',
    role: 'Role',
    period: 'Period',
    stack: 'Technologies',
    links: 'Public links',
    anonymizedNote:
      'Internal system: the code is private, and names, data and diagrams were left out or recreated.',
    results: 'Results',
    problem: 'The problem',
    responsibilities: 'My role',
    constraints: 'Constraints',
    decisions: 'Decisions',
    discarded: 'Ruled out',
    architecture: 'Architecture',
    diagram: 'Architecture diagram',
    flows: 'How data moves',
    flowTo: 'to',
    lessons: 'What I would do differently',
    businessQuestions: 'Questions it answers',
    dataSources: 'Data sources',
    highlightedMeasures: 'Key measures',
    tool: 'Tool',
    repository: 'Repository',
    license: 'License',
    install: 'Installation',
    platform: 'Platform',
    automates: 'What it automates',
    more: 'More projects',
    previous: 'Previous',
    nextCase: 'Next case',
    solution: 'The solution',
    enlarge: 'Enlarge image',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    closeImage: 'Close image',
    responsive: 'Fits every screen',
    screens: 'Captures on a phone and a tablet',
    overview: 'At a glance',
    before: 'Before',
    after: 'After',
    howIHelped: 'Areas',
    chapters: 'Case sections',
    previousStep: 'Previous step',
    nextStep: 'Next step',
    ctaTitle: 'Working on something similar?',
    ctaContact: 'Get in touch',
    liveReport: 'Try it live',
    liveReportOpen: 'Load the interactive report',
    liveReportNote:
      "A replica with test data, published on Power BI. It loads from Microsoft's servers only when you click.",
    liveReportNewTab: 'Open in a new tab',
  },
  chat: {
    title: 'Ask my portfolio',
    label: 'Your question',
    placeholder: 'Has he worked with Oracle?',
    thinking: 'Thinking...',
    verifying: 'Checking that you are a person...',
    you: 'You',
    assistant: 'Assistant',
    example1: 'Has he worked with Oracle?',
    example2: 'What did he do on the corporate portal?',
    example3: 'How does he work on a freelance project?',
    disclaimer:
      'An AI model (DeepSeek) answers only from what is published here. It can be wrong, conversations are not stored, and you should not write personal data.',
    refused: 'I cannot answer that question. Try another one about my work, or write to me.',
    truncated: '(answer cut short)',
    clear: 'New conversation',
    open: 'Ask me',
    tooltip: 'Ask my portfolio',
    name: 'Ask me',
    about: 'About the assistant',
    close: 'Close',
    greeting: "👋 Hi, I'm Juan's assistant.",
    intro: 'I answer from what is published on this site. Try one of these:',
    send: 'Send',
    caseLink: 'Case study',
    errors: {
      disabled: 'The assistant is not available right now. Write to me directly at {email}.',
      invalid: 'Write a question between 3 and 500 characters.',
      'rate-limited': 'You asked several questions in a row. Wait a minute and try again.',
      'verification-failed':
        'We could not verify that you are a person. Reload the page and try again.',
      paused: 'The assistant is paused for now. Write to me directly at {email}.',
      'visitor-limit': 'You reached today’s question limit. Write to me directly at {email}.',
      'daily-limit': 'The assistant reached its limit for today. Write to me directly at {email}.',
      failed: 'Something went wrong answering. Try again or write to me at {email}.',
      network: 'No connection. Check your internet and try again.',
    },
  },
  palette: {
    open: 'Search',
    title: 'Search the site',
    placeholder: 'Pages, projects, notes or actions',
    results: 'Results',
    empty: 'Nothing matches that search.',
    loading: 'Loading...',
    close: 'Close',
    hint: 'Arrows to move, Enter to open, Esc to close',
    groups: {
      pages: 'Pages',
      projects: 'Projects',
      notes: 'Notes',
      actions: 'Actions',
    },
    switchLanguage: 'View this page in Spanish',
    copyEmail: 'Copy my email address',
    copied: 'Email address copied',
  },
  notes: {
    title: 'Technical notes',
    description:
      'How I built or solved specific things, with the detail that does not fit in a case study.',
    published: 'Published on',
    updated: 'Updated on',
    tags: 'Topics',
    empty: 'No published notes yet.',
    back: 'All notes',
    contents: 'In this note',
  },
  now: {
    title: 'What I am doing now',
    description:
      'What has my attention at this moment: work, what I am building and what I am learning.',
    updated: 'Updated on',
    about: 'What a "now" page is',
  },
  notFound: {
    title: 'This page does not exist',
    description:
      'The address changed or has a typo. Projects, services and contact are still on the home page.',
    back: 'Back to home',
  },
  capabilityLabels: {
    frontend: 'Frontend',
    backend: 'Backend',
    'data-bi': 'Data and BI',
    'automation-ai': 'Automation and AI',
    infrastructure: 'Infrastructure',
    'legacy-systems': 'Legacy systems',
  },
  kindLabels: {
    'case-study': 'Case study',
    report: 'Report',
    'open-source': 'Open source',
    tool: 'Tool',
  },
  trackLabels: {
    'full-stack': {
      label: 'Full-stack',
    },
    analytics: {
      label: 'Analytics',
    },
    automation: {
      label: 'AI & automation',
    },
  },
};

const dictionaries: Readonly<Record<Locale, Dictionary>> = { es, en };

export const dictionaryFor = (locale: Locale): Dictionary => dictionaries[locale];
