/**
 * Textos de la web en español (la base). en.mjs y pt.mjs siguen la misma forma.
 *
 * Marcadores que `build.mjs` reemplaza: {operator}, {country}, {email}, {emailLink},
 * {updated}, {year}, {homePath}, {privacyPath} y {termsPath}.
 * Se permite HTML simple (<strong>, <a>). Un texto es un párrafo; una lista de textos, una lista.
 */
export default {
  lang: 'es',
  htmlLang: 'es',
  locale: 'es-PE',
  name: 'Español',
  paths: { home: '/', privacy: '/privacidad/', terms: '/terminos/' },

  ui: {
    skip: 'Saltar al contenido',
    nav: { flow: 'Cómo funciona', clona: 'Clona', faq: 'Preguntas', privacy: 'Privacidad', terms: 'Términos' },
    language: 'Idioma',
    updated: 'Última actualización: {updated}',
    summary: 'En corto',
    contents: 'Contenido',
    back: 'Volver al inicio',
    contact: 'Contacto',
    rights: '© {year} {operator}. MiMain es un proyecto de fans.',
    draft: 'Borrador: faltan datos en web/site.local.json. No publiques esta versión.',
  },

  home: {
    title: 'MiMain · Tu main, tus partidas y tu ánimo',
    description:
      'App gratuita para Android que muestra tu campeón principal de League of Legends, tu historial y tu nivel de estrés. Con Clona, una mascota que crece contigo.',
    hero: {
      kicker: 'App gratuita para Android',
      h1: 'Tu main, tus partidas y tu ánimo, de un vistazo',
      lead:
        'MiMain te muestra tu campeón principal, tus últimas partidas y cómo va tu sesión de League of Legends. Y te acompaña Clona, una mascota que crece cada vez que terminas una partida.',
      store: 'Descargar en Google Play',
      storeSoon: 'Pronto en Google Play',
      test: 'Quiero probarla',
      testSubject: 'Quiero probar MiMain',
      note: 'Sin anuncios. Sin contraseñas. Tus datos se quedan en tu teléfono.',
      artAlt:
        'Clona en su forma Ancestral: una criatura verde con un brote en la cabeza, armadura dorada, espada rúnica y alas de hojas doradas.',
    },
    flow: {
      h: 'Cómo funciona',
      intro: 'No hace falta crear una cuenta: escribes tu Riot ID y listo.',
      sample: 'Capturas de la app con datos de ejemplo.',
      steps: [
        {
          img: 'login',
          h: 'Escribe tu Riot ID',
          p: 'Pon tu nombre, tu tag y tu servidor, tal como aparecen en el cliente de LoL. MiMain nunca te pide tu contraseña.',
          alt: 'Pantalla de entrada con los campos de Riot ID, tag y servidor.',
        },
        {
          img: 'home',
          h: 'Mira a tu main',
          p: 'Tu campeón más jugado, con su arte, tu maestría y tu rango de Solo/Dúo. El fondo toma el color de tu liga.',
          alt: 'Tarjeta del campeón principal con su arte, la maestría y el rango.',
        },
        {
          img: 'history',
          h: 'Revisa tus partidas',
          p: 'Tus últimas 20 partidas, sin ruido: campeón, cola, resultado, KDA y duración. También las de Arena.',
          alt: 'Historial con la lista de partidas recientes, ganadas y perdidas.',
        },
        {
          img: 'stress',
          h: '¿Cómo te sientes?',
          p: 'Eliges verde, amarillo o rojo. MiMain te muestra lo que ve en tu sesión, como derrotas seguidas u horas de juego, y te sugiere una pausa. La decisión es tuya.',
          alt: 'Pantalla de nivel de estrés con los botones verde, amarillo y rojo.',
        },
        {
          img: 'pet',
          h: 'Cuida a Clona',
          p: 'Gana experiencia cuando terminas partidas sin AFK, juegas en equipo o cumples el descanso que elegiste.',
          alt: 'Pantalla de Clona con su nivel, su ánimo y su progreso.',
        },
      ],
    },
    clona: {
      h: 'Conoce a Clona',
      lead:
        'Clona nace como un brote el día que instalas MiMain y crece con tus partidas. Cada forma trae equipo nuevo, y no lo pierde nunca.',
      points: [
        '<strong>Su nivel nunca baja.</strong> La experiencia solo se suma.',
        '<strong>Premia jugar bien, no solo ganar.</strong> Terminar partidas sin AFK y jugar en equipo da más experiencia que ganar.',
        '<strong>Su ánimo te acompaña.</strong> Sube y baja con tus partidas recientes, y se recupera con el tiempo.',
        '<strong>Descansar también cuenta.</strong> Si cumples la pausa que elegiste, Clona gana experiencia.',
      ],
      level: (n) => `Nivel ${n}`,
      stages: [
        { key: 'brote', name: 'Brote', level: 1 },
        { key: 'aprendiz', name: 'Aprendiz', level: 3 },
        { key: 'escudero', name: 'Escudera', level: 6 },
        { key: 'guardian', name: 'Guardiana', level: 10 },
        { key: 'ancestral', name: 'Ancestral', level: 15 },
      ],
    },
    principles: {
      h: 'Hecha para jugadores',
      items: [
        { h: 'Gratis y sin anuncios', p: 'Todo lo que ves en esta página es gratis, y la app no muestra publicidad.' },
        { h: 'Sin contraseñas', p: 'Solo escribes tu Riot ID. Nunca te pediremos la contraseña de tu cuenta de Riot.' },
        { h: 'Tus datos, en tu teléfono', p: 'Tu Riot ID y el progreso de Clona se guardan en tu teléfono, no en un servidor nuestro.' },
        { h: 'Solo datos oficiales', p: 'Todo sale de la API oficial de Riot Games. Nada de datos ocultos ni calculadoras de MMR.' },
      ],
    },
    faq: {
      h: 'Preguntas frecuentes',
      items: [
        {
          q: '¿MiMain es de Riot Games?',
          a: 'No. Es una app hecha por fans que usa la API oficial de Riot. Riot Games no la respalda ni la patrocina.',
        },
        { q: '¿Funciona en iPhone?', a: 'Por ahora solo en Android. La versión para iPhone llegará más adelante.' },
        { q: '¿En qué servidores funciona?', a: 'LAN, LAS, NA, BR, EUW, EUNE, TR, KR, JP y OCE.' },
        {
          q: '¿Por qué no entro con mi cuenta de Riot?',
          a: 'Hoy MiMain solo necesita tu Riot ID, porque usa datos públicos del juego. Cuando Riot habilite su inicio de sesión para MiMain, podrás entrar con tu cuenta sin escribir nada.',
        },
        {
          q: '¿La app puede cerrar League of Legends?',
          a: 'No. MiMain no toca tu PC ni el juego. Si eliges rojo, cierra tu sesión en la app y te recuerda cerrar el juego tú.',
        },
        {
          q: '¿Cómo borro mis datos?',
          a: 'Cierra sesión en la app o borra sus datos desde los ajustes de Android. Los detalles están en la <a href="{privacyPath}#borrar">política de privacidad</a>.',
        },
      ],
    },
  },

  privacy: {
    title: 'Política de privacidad',
    description: 'Qué datos usa MiMain, dónde se guardan, con quién se comparten y cómo borrarlos.',
    intro: [
      'Esta política explica qué datos usan <strong>MiMain</strong>, la app para Android, y esta web; con quién se comparten y cómo puedes borrarlos.',
    ],
    summary: [
      'No te pedimos crear una cuenta ni tu contraseña de Riot.',
      'Tu Riot ID y el progreso de Clona se guardan solo en tu teléfono.',
      'No hay anuncios, analítica ni rastreo. No vendemos datos.',
      'Para mostrar tus partidas, la app consulta la API oficial de Riot Games a través del servidor de MiMain.',
    ],
    sections: [
      {
        id: 'responsable',
        h: '1. Quién es responsable',
        blocks: ['El responsable de MiMain es {operator}, en {country}. Para cualquier consulta sobre privacidad, escríbenos a {emailLink}.'],
      },
      {
        id: 'datos',
        h: '2. Qué datos usa la app',
        blocks: [
          [
            '<strong>Tu Riot ID y tu servidor.</strong> Los escribes al entrar (por ejemplo, «Nombre#LAN»). Riot devuelve además el identificador público de tu cuenta (PUUID). Se guardan en tu teléfono para no pedírtelos cada vez.',
            '<strong>Datos públicos del juego</strong> de esa cuenta: nivel de invocador, rango, maestría de campeones e historial de partidas. La app los pide a la API de Riot al abrirla o actualizarla, y los mantiene en la memoria del teléfono mientras la usas.',
            '<strong>El progreso de Clona:</strong> nivel, experiencia, ánimo y qué partidas ya contó. Se calcula y se guarda solo en tu teléfono.',
            '<strong>Un identificador aleatorio de instalación:</strong> 32 caracteres al azar que la app crea la primera vez que se abre. No se obtiene de tu cuenta ni de tu teléfono, y no permite saber quién eres. Sirve solo para repartir el límite de consultas del servidor entre las instalaciones.',
            '<strong>Si entras con tu cuenta de Riot</strong> (cuando Riot lo habilite para MiMain): inicias sesión en la página de Riot, no en MiMain, y Riot te pide permiso. El servidor de MiMain recibe un acceso temporal, lo usa una sola vez para saber tu Riot ID, tu PUUID y tu servidor, y lo descarta sin guardarlo. MiMain nunca ve tu contraseña. En tu teléfono, la cuenta queda marcada como verificada.',
            '<strong>El idioma y el país de tu teléfono.</strong> Se leen en el propio teléfono para elegir el idioma de la app y tu servidor por defecto. No se envían a ningún lado.',
          ],
          'Lo que eliges en «¿Cómo te sientes ahora?» (verde, amarillo o rojo) no se envía a ningún servidor. Clona solo anota si cumpliste la pausa o el descanso, para darte experiencia, y eso también se queda en tu teléfono.',
          'La app no usa tu ubicación, tus contactos, tu cámara, tu micrófono ni tus archivos.',
        ],
      },
      {
        id: 'servidor',
        h: '3. Qué pasa con tus consultas',
        blocks: [
          'La app no habla directamente con la API de Riot: pasa por el servidor de MiMain, que funciona en Cloudflare Workers. Ese servidor añade la clave de la API (que nunca está dentro de la app), revisa que la consulta sea una de las que MiMain necesita y la reenvía a Riot. Para hacerlo, recibe:',
          [
            'la consulta, que incluye el Riot ID o el PUUID de la cuenta que buscas;',
            'tu dirección IP, como cualquier sitio de internet;',
            'el identificador aleatorio de instalación.',
          ],
          'Con la IP y el identificador, el servidor cuenta cuántas consultas se hacen por minuto, para frenar abusos. Ese conteo es temporal y no se guarda.',
          'Cloudflare guarda registros técnicos de cada consulta (qué se pidió, cuándo, el resultado y el país aproximado) durante un máximo de 7 días. Los usamos solo para encontrar errores y abusos.',
          'Las respuestas de Riot, que son datos públicos del juego, quedan en la caché de Cloudflare hasta 7 días, para no repetirle a Riot las mismas consultas.',
        ],
      },
      {
        id: 'terceros',
        h: '4. Con quién se comparten',
        blocks: [
          [
            '<strong>Riot Games</strong> recibe las consultas a su API desde el servidor de MiMain. Además, tu teléfono descarga directamente de los servidores de Riot (Data Dragon) las imágenes de los campeones y otros datos del juego, así que Riot ve tu IP en esas descargas. Consulta su <a href="https://www.riotgames.com/en/privacy-notice">aviso de privacidad</a>.',
            '<strong>Cloudflare</strong> aloja el servidor de MiMain y esta web. Consulta su <a href="https://www.cloudflare.com/privacypolicy/">política de privacidad</a>.',
            '<strong>Google</strong>, si instalas MiMain desde Google Play, trata los datos de la descarga según sus propias políticas.',
          ],
          'Riot y Cloudflare pueden tratar estos datos fuera de tu país, por ejemplo en Estados Unidos.',
          'No vendemos ni alquilamos datos, ni los compartimos con anunciantes. Solo los entregaríamos a una autoridad si la ley nos obliga.',
        ],
      },
      {
        id: 'web',
        h: '5. Esta web',
        blocks: [
          'Esta web no usa cookies, analítica, ni fuentes o scripts de otros sitios. Solo recuerda en tu navegador el idioma que eliges. Cloudflare, que la aloja, procesa tu IP para mostrártela.',
        ],
      },
      {
        id: 'plazos',
        h: '6. Cuánto tiempo se guardan',
        blocks: [
          [
            'En tu teléfono: tu Riot ID, hasta que cierres sesión en la app; todo lo demás, hasta que borres los datos de la app o la desinstales.',
            'Registros técnicos del servidor: hasta 7 días.',
            'Caché de respuestas de Riot: hasta 7 días.',
          ],
        ],
      },
      {
        id: 'borrar',
        h: '7. Cómo borrar tus datos',
        blocks: [
          [
            '<strong>Cerrar sesión</strong> en MiMain olvida tu Riot ID. El progreso de Clona de esa cuenta se queda en el teléfono, para que no la pierdas si vuelves a entrar.',
            'Para borrarlo todo, ve a <strong>Ajustes → Apps → MiMain → Almacenamiento → Borrar datos</strong>, o desinstala la app.',
          ],
          'MiMain no guarda tus datos en un servidor propio, así que no hay una cuenta que borrar. Si tienes dudas, escríbenos a {emailLink}.',
        ],
      },
      {
        id: 'derechos',
        h: '8. Tus derechos',
        blocks: [
          'Puedes pedir acceder a tus datos, corregirlos, borrarlos u oponerte a su uso, según la ley de tu país (en el Perú, la Ley 29733 de Protección de Datos Personales). Como casi todo vive en tu teléfono, puedes hacerlo tú con los pasos de arriba. Para lo demás, escríbenos a {emailLink}. También puedes acudir a la autoridad de protección de datos de tu país.',
        ],
      },
      {
        id: 'menores',
        h: '9. Menores de edad',
        blocks: [
          'MiMain no está dirigida a menores de 14 años. Si tienes menos de esa edad, úsala solo con permiso de tu madre, padre o tutor. No pedimos tu edad ni datos que la revelen.',
        ],
      },
      {
        id: 'cambios',
        h: '10. Cambios en esta política',
        blocks: [
          'Si MiMain suma funciones que usen otros datos (por ejemplo, entrar con tu cuenta de Riot), actualizaremos esta política antes de lanzarlas y cambiaremos la fecha de arriba. Si el cambio es importante, también te avisaremos en la app.',
        ],
      },
    ],
  },

  terms: {
    title: 'Términos de uso',
    description: 'Las reglas para usar MiMain y esta web.',
    intro: [
      'Estos términos rigen el uso de <strong>MiMain</strong>, la app para Android, y de esta web. Al usarlas, los aceptas. Si no estás de acuerdo, no uses MiMain.',
    ],
    sections: [
      {
        id: 'que-es',
        h: '1. Qué es MiMain',
        blocks: [
          'MiMain es una app gratuita, hecha por fans, que muestra datos públicos de tu cuenta de League of Legends: tu campeón principal, tu historial de partidas y señales de cansancio en tu sesión. Incluye a Clona, una mascota virtual que crece con tus partidas.',
          'La ofrece {operator}, en {country}. Contacto: {emailLink}.',
        ],
      },
      {
        id: 'riot',
        h: '2. Relación con Riot Games',
        blocks: [
          'MiMain no está respaldada por Riot Games ni refleja sus opiniones. League of Legends, Riot Games y sus marcas pertenecen a Riot Games, Inc. MiMain usa la API oficial de Riot según las políticas de Riot para desarrolladores.',
          'Para usar MiMain necesitas una cuenta de League of Legends y respetar los <a href="https://www.riotgames.com/en/terms-of-service">términos de servicio de Riot</a>.',
        ],
      },
      {
        id: 'uso',
        h: '3. Uso permitido',
        blocks: [
          'Puedes usar MiMain para fines personales y no comerciales. No puedes:',
          [
            'automatizar consultas, saltarte los límites o usar el servidor de MiMain para algo distinto de la app;',
            'intentar obtener la clave de la API de Riot o atacar el servidor;',
            'usar MiMain para acosar, señalar o perjudicar a otros jugadores;',
            'copiar, vender o redistribuir la app, su arte o a Clona sin permiso.',
          ],
          'Si alguien abusa del servicio, podemos limitarle o cortarle el acceso.',
        ],
      },
      {
        id: 'datos',
        h: '4. Datos del juego',
        blocks: [
          'Los datos vienen de la API de Riot. Pueden llegar con retraso, tener errores o dejar de estar disponibles si Riot cambia su API o sus reglas. MiMain no garantiza que estén siempre completos ni actualizados.',
          'Como en otros sitios de estadísticas, cualquiera puede consultar un Riot ID, porque son datos públicos del juego. MiMain no muestra datos ocultos ni calcula el MMR.',
        ],
      },
      {
        id: 'bienestar',
        h: '5. Nivel de estrés y Clona',
        blocks: [
          'El nivel de estrés y los consejos de la app son sugerencias generales de bienestar. No son un diagnóstico ni un consejo médico o psicológico, y no reemplazan a un profesional de la salud. Tú decides si sigues jugando: MiMain nunca decide por ti.',
          'MiMain no puede cerrar League of Legends en tu PC. Si eliges rojo, la app cierra tu sesión en MiMain y te recuerda cerrar el juego.',
          'Si el estrés, la ansiedad o la frustración se vuelven frecuentes, busca apoyo profesional.',
          'Clona es un juego dentro de la app. Su nivel y su experiencia no valen dinero, no se pueden canjear y no afectan tu cuenta de Riot.',
        ],
      },
      {
        id: 'propiedad',
        h: '6. Propiedad intelectual',
        blocks: [
          'El nombre MiMain, el código de la app, esta web y el diseño de Clona son de {operator}. El arte, los nombres y los datos de League of Legends son de Riot Games y se usan según sus políticas para contenido de fans.',
        ],
      },
      {
        id: 'garantias',
        h: '7. Sin garantías',
        blocks: [
          'MiMain se ofrece «tal cual» y «según disponibilidad», sin garantías de ningún tipo, en la medida en que la ley lo permita. Puede tener errores, pausas o dejar de funcionar.',
        ],
      },
      {
        id: 'responsabilidad',
        h: '8. Responsabilidad',
        blocks: [
          'En la medida en que la ley lo permita, {operator} no responde por daños indirectos ni por pérdidas derivadas del uso de MiMain, como partidas, LP o decisiones tomadas a partir de la app. Nada de esto limita los derechos que te da la ley de protección al consumidor.',
        ],
      },
      {
        id: 'cambios',
        h: '9. Cambios y fin del servicio',
        blocks: [
          'Podemos cambiar estos términos. Si el cambio es importante, te avisaremos en la app o en esta web antes de que rija. También podemos cambiar MiMain o dejar de ofrecerla en cualquier momento.',
        ],
      },
      {
        id: 'ley',
        h: '10. Ley aplicable y contacto',
        blocks: [
          'Estos términos se rigen por las leyes de {country}. Antes de cualquier reclamo, escríbenos a {emailLink}: intentaremos resolverlo de buena fe.',
          'El uso de tus datos se explica en la <a href="{privacyPath}">política de privacidad</a>.',
        ],
      },
    ],
  },
};
