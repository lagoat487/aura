## AURA 27 · VISION 10.2

- Inicio con acceso directo a Partido rápido, Eventos de Ultimate Team y Entrenamiento. Desde Modos puedes retomar la carrera guardada.
- Carrera de mánager y Carrera de jugador guardan sus jornadas, plantilla, fichajes y progreso en el navegador. El juego conserva una copia anterior cuando hay espacio y detecta si la partida cambió en otra pestaña.
- En el campo, la IA usa el receptor que eligió para el pase. Los delanteros se perfilan a partir de la línea defensiva y se respetan los saques directos sin fuera de juego. La pausa, el descanso y el final muestran estadísticas de equipo.
- Ultimate Team permite filtrar el mercado por las monedas disponibles, ordenar las cartas y mostrar titulares o reservas. DREAM conserva una lista de jugadores seguidos entre jornadas.

## AURA 10.0 · Recuperación de entrada y detalle del jugador

AURA y DREAM comparten ahora la recuperación de gráficos: un fallo del tratamiento de imagen prueba primero el render directo; un fallo al dibujar o una pérdida de contexto pasa al modo compatible con el mismo estado del partido. Los errores que también afecten al modo compatible abren una pausa con reintento y salida, sin detener silenciosamente los controles. La salida al menú está siempre disponible en la cabecera de AURA. Se liberan los contextos y los listeners al salir y reintentar.

En Pausa, **Ver jugador en primer plano** muestra el modelo del jugador controlado dentro del estadio, con el partido detenido; P vuelve al juego. Las estrellas conocidas conservan una cabeza opaca con la foto proyectada sobre su geometría, en lugar de sustituirla por una foto delante del rostro. Alto/Ultra incorporan detalle normal y reflejo de piel; el render acelerado usa rizos finos con geometría original. El modo compatible comparte las proporciones y la proyección facial con los recursos de animación disponibles; el primer plano se reserva al render acelerado para evitar ampliar una animación 2D de baja resolución.

La imagen de Lamine con los rótulos «Mac», «Ultra» y «60 FPS» que se utilizó como referencia **es una imagen generada, no una captura de AURA ni una medición de rendimiento**. No se presenta como una promesa del resultado actual. Esta revisión no reproduce su calidad fotorrealista. El navegador de QA carece de WebGL; se comprueban escenas y recuperaciones con pruebas automatizadas y la navegación y el modo compatible en navegador. El rendimiento en una Mac física sigue sin medirse.

## AURA 10.0 · Arena Next para M5

El partido de AURA y DREAM carga ahora un estadio original construido en Blender: gradas continuas de tres niveles, cubierta y cerchas, público instanciado, cinta LED y cuatro focos locales. El césped tiene una textura original de 2048 × 1328 y detalle normal de superficie en Alto/Ultra. Los jugadores usan proporciones de cabeza más naturales y un ciclo de carrera ajustado; las máscaras de retrato responden a las luces.

En la preparación de AURA, **M5 · ARENA NEXT** selecciona Alto, Atardecer y la nueva cámara cercana **Arena Next · Pro Live**. DREAM ofrece esa cámara en Configuración y comparte el motor y los materiales. Los perfiles Alto y Ultra limitan la resolución de dibujo a 2,4 y 3,6 millones de píxeles respectivamente, también en pantallas Retina. No es detección automática del chip ni una promesa de FPS. Se conservan los ajustes y guardados existentes.

Verificación: **696 pruebas pasan**, incluidos el modelo completo, los límites de resolución, cámaras en esquinas y la construcción y liberación de la escena con 22 humanos animados. Se recorrió un partido real en el navegador de QA usando el modo compatible, que comparte el nuevo estadio, cámara y textura de césped. Ese navegador no permite WebGL; el acabado acelerado y el rendimiento en una Mac M5 física quedan por comprobar.

Los scripts `scripts/build-arena-100.py` y `scripts/build-turf-100.py` regeneran los nuevos recursos originales. No son escaneos de futbolistas ni gráficos de FC 27.

## AURA 10.0 · DREAM dentro del juego

DREAM es el octavo modo de AURA. Se abre desde la barra superior, la entrada del inicio o su tarjeta. Se ejecuta en el mismo origen bajo `dream/index.html`, con cabecera y botón para volver a AURA sin destruir los otros modos. La dirección `#dream` restaura la vista al recargar. Al regresar al menú, DREAM conserva su instancia y pausa el partido si estaba jugando.

Se mantienen las claves de guardado existentes. El modo DREAM utiliza `aura_dream_career_v03` y sus archivos de jugadores están incluidos en la distribución. Las monedas, plantilla, resultados y mercado de DREAM siguen separados de UT y Carrera. Las comunicaciones entre la vista de DREAM y el menú se aceptan solo desde el marco y el origen esperados.

El mismo paquete completo se publica en el acceso de ChatGPT que antes alojaba solo DREAM. Este acceso conserva la configuración privada existente y la partida de DREAM del mismo origen. Los guardados de otro dominio, incluido el enlace de GitHack, no se transfieren automáticamente.

# AURA 10.0 · VISION CINE y AURA DREAM

AURA principal conserva sus siete modos, enlace estable y claves de guardado. El inicio añade acceso directo al modo independiente AURA DREAM / DLS PRO.

En calidad Alto y Ultra se incorpora un pipeline de imagen con escena lineal, resplandor de las luces, oclusión de contacto en pantalla cuando se dispone de textura de profundidad, suavizado de bordes y salida ACES. Los dispositivos compatibles conservan las luces intensas en un búfer HDR. Las resoluciones del efecto se adaptan a las del renderizador; Equilibrado y Rendimiento siguen con render directo. Todos los efectos y sus texturas se liberan al salir del partido.

AURA DREAM comparte los modelos humanos animados, uniformes, cabezas y retratos disponibles, césped, redes y estadio del proyecto. Mantiene su simulación, ocho divisiones, economía y guardado independientes. Incluye cinco cámaras, cuatro niveles de calidad y tres ambientes.

Validación: 670 pruebas del proyecto principal y 20 de DREAM. Los dos programas de imagen se compilaron y enlazaron en un contexto GLSL ES de software. En navegador se probó la navegación, inicio y pausa del partido y el modo compatible. El navegador de QA no ofrece WebGL; queda pendiente comprobar el acabado acelerado y los FPS en la Mac del usuario. No son escaneos de jugadores ni los gráficos de FC 27.

## AURA VISION 9.9 · Cabezas 3D al girar

Las estrellas reconocidas —incluido Lamine Yamal— conservan ahora su morfología facial 3D aun cuando se haya cargado una máscara fotográfica. De frente se puede ver el retrato; en perfil y de espaldas, el modelo 3D conserva los rasgos geométricos aproximados de cada estrella, en vez de usar la cara genérica. Sigue siendo un modelo aproximado: **no** un escaneo fotorrealista. Se mantiene la versión 9.9 y la misma URL.

## AURA 9.9 — Admin Abuse

El panel entra con **42** y un navegador autorizado mediante el enlace privado de activación que recibe el propietario. No solicita cuenta ni token GitHub. La autorización usa cookies Secure, HttpOnly y SameSite; el código por sí solo no da acceso a otros dispositivos. La clave privada de activación se configura como secreto del servicio, nunca en este repositorio ni en el enlace público del juego.

Los avisos «Ahora · a cualquier hora» se publican con alcance global, funcionan sin evento y se conservan al programar o terminar un evento. Los avisos programados al inicio y los regalos mantienen sus horarios.

El tablón compartido se guarda en D1 y se consulta cada 20 segundos, al volver a la pestaña y al recuperar conexión. Publicar usa revisiones y escrituras atómicas para evitar sobrescribir otro panel. El inicio está fijado inicialmente para el 11 de noviembre de 2026 a las 11:00 de Ecuador; el creador elige los avisos y regalos. La instalación no entrega futbolistas por su cuenta.

Cada club reclama una vez por ID de regalo, con recibo incluido en sus respaldos locales. No existen cuentas de jugador en servidor; borrar o restaurar un respaldo anterior puede eliminar ese recibo. Los repetidos se conservan y Champions mantiene sus cartas exclusivas de sobres. Terminar el evento impide nuevos canjes y conserva las cartas ya entregadas. Los siete modos y la jugabilidad permanecen en 9.9.

El mismo enlace para jugar se mantiene. `aura-live-service-99.js` contiene únicamente las direcciones públicas del tablón y del panel. `admin-99.html` abre ese panel. La activación privada se completa en el dispositivo del propietario al introducir 42 por primera vez.

## AURA VISION 9.9 · Toques y regate

El balón avanza por toques separados; esprintar lo adelanta y un giro brusco puede hacer perder el control. **R + dirección / REGATE** produce una salida lateral. Mantener **Z / CONTROL** o **L2 en ProVision** permite conducir corto y proteger el balón. Frenado más rápido, pases ajustados a su distancia y preparación de un pase justo antes de recibir. Las mejoras se aplican con ambos perfiles de botones y conservan los modos y guardados. [Detalle y validación](docs/control-9.9.md).

## AURA VISION 9.9 · Jugabilidad ProVision

Los siete modos conservados con movimiento, energía de sprint, balón y controles adaptados del proyecto ProVision Football adjuntado por el usuario. Al preparar el partido aparece **ProVision · contextuales**: Espacio pasa o presiona, K carga el tiro o saca al portero, J eleva el pase o hace una barrida, y Q llama al segundo defensor. También se puede elegir **AURA · clásicos**. Calle/Volta comparte movimiento, energía y velocidades. Se mantienen los guardados y el enlace principal. Es una adaptación web de la lógica, no el motor Unreal. [Alcance y controles](docs/provision-9.9.md).

## AURA VISION 9.9 · IA de rivales mejorada

Sin cambiar de versión: rivales con **marcas distribuidas**, pases más razonados y tácticas que reaccionan al marcador, posesión y repetición de pases al hueco y centros. Mantiene aceleraciones, sin teletransporte, y el control humano. Es lógica adaptativa durante el partido, **no un modelo de IA entrenado**. [Detalles](docs/vision-9.9-ai.md).

## AURA VISION 9.9 · Máscaras de foto y cabezas grandes

Lamine usa la fotografía adjunta por el usuario como máscara, y las cabezas crecen un 40 %. El sistema carga retratos para todos los jugadores con foto disponible en el catálogo. [Alcance y validación](docs/vision-9.9.md).

## AURA VISION 9.8 · Caras durante los partidos

Cinco cabezas con texturas fotográficas locales (Lamine, Messi, Mbappé, Vinícius y Haaland), rasgos geométricos propios y pelo ajustado. Funcionan en el modelo animado y en el modo compatible; no son los modelos escaneados de EA. [Detalle y validación](docs/vision-9.8.md).

# AURA 27 / VISION 9.7

**VISION 9.7 — identidad facial (fase 1):** siete variantes geométricas para rostros 3D, nuevas combinaciones de peinado/barba para todo el catálogo y perfiles aproximados para varias estrellas, incluido Messi. Se mantiene Three.js/WebGL y el enlace de AURA. **No son rostros fotorrealistas, escaneados ni semejanzas exactas**; la revisión visual acelerada en Mac sigue pendiente. Véase [docs/vision-9.7.md](docs/vision-9.7.md).


**VISION 9.4 — jugadores y estadio:** animaciones compatibles regeneradas a 128 × 224 píxeles, doce poses de carrera y estados propios para entradas, control y atajadas. Se añaden detalles faciales aproximados, giro de cadera y torso, respiración en reposo, banderas con los colores de los equipos y pasillos entre las gradas. Entra con tus perfiles habituales; se conserva la cámara Estadio. Detalles: [docs/vision-9.4.md](docs/vision-9.4.md).

**VISION 9.3 — vista de estadio:** el perfil **🏟 Imagen inicial** selecciona una cámara diagonal desde la banda y calidad Alto; **✦ AURA VISION · Máximo** usa esa misma vista con calidad Ultra. Movimiento y pases siguen los ejes de la pantalla. Se añade detalle de material a piel y tejido, sombras concentradas sobre la jugada, tonos naturales y desgaste suave en el césped, y redes más definidas en el modo compatible. Los ajustes anteriores se conservan. Alcance y verificación: [docs/vision-9.3.md](docs/vision-9.3.md).

**Liga Argentina finalizada:** el evento deja de aparecer en el inicio y en Eventos actuales. No admite compras ni partidos nuevos. Las cartas ya adquiridas, incluidos titulares, suplentes y duplicados, mantienen su identidad, media, diseño y valor. Los guardados y respaldos antiguos siguen siendo válidos; una pestaña guardada del evento abre Eventos actuales sin cambiar el club.

**VISION 9.2 — cámara inmersiva:** nueva vista a ras de campo, controles relativos a la pantalla con teclado, joystick táctil y mandos; sombras direccionales en el modo compatible, porteros que inclinan el cuerpo al lanzarse, recorte del terreno al acercarse a la cámara y detalle de tejido y briznas en WebGL Alto/Ultra. Selecciona **⚽ A ras de campo** o **✦ AURA VISION · Máximo** antes del partido. Cámaras de TV, Tele, Panorámica y Táctica continúan disponibles con C. Detalles y límites: [docs/vision-9.2.md](docs/vision-9.2.md).

**Motor de jugadores y materiales — revisión 9.1:** el partido usa ahora una malla humana de 13.660 vértices y 27.228 triángulos, con manos y rostro modelados, en lugar del cuerpo compuesto por primitivas. El modo compatible dibuja animaciones renderizadas desde esa misma malla. Se incorporan césped fotográfico, textura de público y cámaras más cercanas. Captura real, fuentes y límites: [docs/human-engine.md](docs/human-engine.md).

**VISION 9.0 — actualización gráfica del partido:** jugadores con esqueleto animado, césped con textura de fibras, líneas con grosor real, público denso, porterías y balón renovados, iluminación revisada y presentación de televisión en azul, cian y violeta. En la preparación del partido elige **✦ AURA VISION · Máximo** para activar Ultra y la nueva cámara inmersiva; puedes elegir TV manualmente. También se actualiza el modo compatible sin WebGL. Detalles y límites de verificación: [docs/vision-9.0.md](docs/vision-9.0.md).

**Matchday 4.2 — partidos:** cámaras de TV y Tele más cercanas, campo con textura, futbolistas articulados con dorsales, animaciones de golpeo y portero, aceleración y frenado, rebotes en los palos, marcador compacto, sonido de estadio y repeticiones cortas de goles. Se aplica al motor de partidos compartido por los modos existentes. Alcance y validación: [docs/matchday.md](docs/matchday.md).

Fútbol de navegador con partidos 3D de once contra once, modo carrera, plantilla editable, negociaciones por etapas y Draft XI gratuito. World Tour 4.0 conserva Club Edition y añade cuatro modos, torneos, premios, nuevas generaciones y música original.

## Club Update 4.1 · modos corregidos

Ultimate Team dispone ahora de central de club, plantilla visual en cancha, cinco formaciones, suplentes, química 0–33, tienda con presentación de sobres, repetidos almacenados, mercado con monedas de juego, DCP con revisión previa, objetivos y recompensas. Incluye Squad Battles y Divisiones **contra IA**; no anuncia multijugador que no existe.

La Champions está integrada en **la misma carrera**: 36 clubes, fase de ocho partidos por equipo (cuatro en casa y cuatro fuera), clasificación, play-off 9.º–24.º, octavos, cuartos y semifinales a ida/vuelta, y final a un partido. Se alterna con la liga doméstica, utiliza tu once, conserva sus resultados por separado y afecta a energía y presupuesto. El sorteo, la selección de participantes y la clasificación europea son aproximaciones de AURA. Los cuatro primeros de una liga europea, o el campeón continental vigente, pueden participar en la siguiente temporada.

El botón **Modos** conserva la carrera abierta y la colección UT de la sesión. Puedes volver a cualquiera de ellas sin recargar. La carrera de jugador también puede empezar cuando el primer equipo ya tiene 28 futbolistas; se habilita una plaza adicional para tu protagonista. Calle permite elegir clubes y dificultad, y reduce los robos instantáneos de balón.

Los retratos utilizan identidades numéricas y una fuente oficial de imágenes de EA, con respaldos. Si no existe una fotografía o no carga, se muestra **Sin foto**; no se dibuja una cara falsa para un futbolista real. Los retratos son imágenes 2D, no escaneos para los modelos 3D.

Las carreras y UT siguen siendo **por sesión, sin guardado automático**. Detalles de las reglas y límites actuales: [docs/club-update.md](docs/club-update.md). Las secciones de World Tour que aparecen a continuación describen la base anterior; este apartado y Club Update tienen prioridad cuando difieren.

## World Tour 4.0 · 28 de octubre de 2026

- **Siete modos accesibles desde el inicio:** mánager, partido rápido, Draft XI, carrera de jugador, copas y selecciones, AURA UT y Calle / Volta.
- **Carrera de jugador:** crea un futbolista o elige uno real de campo. En el partido controlas solo a ese jugador, incluso cuando pasa el balón. Gana EXP, GRL hasta su potencial, apariciones y goles. No incluye traspasos personales entre clubes ni narrativa cinematográfica.
- **Copas:** Champions, Europa League, Conference League, Libertadores, Sudamericana, Mundial, Eurocopa, Copa América y Copa de Canteranos Sub-21. Torneos AURA de 8 o 16 participantes, eliminación directa a un partido y desempate automático por penaltis. Puedes jugar tu cruce o simular una ronda completa. No son sus formatos oficiales ni reproducen la clasificación real; se avanzan desde Copas.
- **Premios de la liga:** once semanal por posición, jugador del mes cada cuatro jornadas y gala del Balón de Oro AURA al acabar la temporada. Las puntuaciones de una simulación se estiman a partir de goles y resultado. El ranking abarca la liga de la carrera, no todo el fútbol mundial.
- **Reencarnaciones:** los futbolistas envejecen al cambiar de temporada. Algunos veteranos se retiran y generan juveniles ficticios de 17 años con la misma posición y nacionalidad, y potencial aproximado. Los retirados no pueden reimportarse mediante el botón de actualizar.
- **Eventos:** molestias que reducen energía, apoyo de la afición que aumenta moral, patrocinadores y EXP sorpresa. Un evento o premio nunca se cobra dos veces por la misma jornada.
- **AURA UT local:** once editable, colección por sesión, sobres de tres cartas, monedas exclusivamente de juego y recompensas por partidos contra la IA. Recargar reinicia la colección. No incluye mercado en línea, otros usuarios ni pagos.
- **Calle / Volta:** arcade 2D original de tres contra tres en una cancha urbana, paredes con rebote, sin porteros; primero a cinco goles o dos minutos. WASD/flechas, J, K, E, Espacio y Shift; botones táctiles. No es el motor ni el modo licenciado de EA.
- **Plantillas:** pertenencias del primer equipo de Barça, Real Madrid y Liverpool contrastadas con sus páginas oficiales. Kitu Díaz añadido en Barcelona SC, con búsqueda por apodo. La base mundial continúa fechada el 12/09/2026; no está actualizada en vivo.
- **Valores:** modelo económico de AURA sensible a edad, GRL, potencial y forma, recalculado cada cuatro jornadas. Son estimaciones de juego, no cotizaciones de mercado verificadas.
- **Identidad:** camisetas del once con los colores del club y retratos disponibles con conexión, con avatares ilustrados como respaldo. No se añaden caras 3D fotorealistas.
- **Música:** electrónica original generada con Web Audio a 112 BPM. Actívala con ♫ Música. Se suspende durante los partidos y al ocultar la pestaña. No se incluyen canciones de FIFA Mobile 23.

Alcance, fuentes y correspondencia con la lista pedida: [docs/world-tour.md](docs/world-tour.md).

## Novedades de Next Season

- **Presentación:** nueva identidad grafito, naranja y lima, estadio 3D en el inicio, progreso de temporada y resumen de confianza directiva. Diseño adaptable a móvil.
- **Partidos:** pases que valoran dirección, espacios y líneas de intercepción; desmarques del receptor; coberturas defensivas y porteros que anticipan la trayectoria. La presión rival y la fatiga afectan a los tiros.
- **Plan de partido:** pausa con P, Escape o el botón en pantalla. Cambia entre equilibrado, posesión, presión alta y contraataque; realiza hasta cinco sustituciones. Un jugador sustituido no puede regresar. Los cambios respetan la energía, el puesto y el rendimiento efectivo del futbolista.
- **Desarrollo:** tres sesiones por jornada, una por jugador. Equilibrado entrega 25 EXP y consume 6 de energía; intensivo entrega 40 EXP y consume 12; recuperación devuelve 12 de energía. Cada 100 EXP suma un punto de GRL hasta el potencial. Las sesiones se renuevan tras disputar o simular una jornada.
- **Directiva:** tres objetivos de temporada con recompensas que solo se reciben una vez: victorias, desarrollo e incorporación de un juvenil. La confianza es un indicador informativo; no hay despidos.
- **Ojeadores:** rutas de Ecuador, España y Brasil. Un informe por jornada con tres juveniles ficticios identificados como cantera generada. Máximo dos incorporaciones por temporada; se valida presupuesto, límite de 28 jugadores y margen salarial. El informe nuevo reemplaza al anterior.

## Novedades de Club Edition

- El catálogo de septiembre tiene prioridad sobre la referencia antigua del Mundial. Las listas ya no se concatenan: un traspasado no vuelve a aparecer en su club anterior por tener otro identificador.
- El primer equipo del Barça se contrasta con los 27 dorsales oficiales de 2026/27. Ronald Araújo está en Liverpool; las incorporaciones verificadas no permanecen duplicadas en sus equipos de origen.
- “Ver plantilla” permite comprobar futbolistas y fecha de referencia antes de empezar. Carrera, Partido rápido, Draft y mercado usan las mismas pertenencias.
- Escudos reales incluidos en el propio juego, con monograma de reserva para clubes sin correspondencia segura. Cobertura y procedencia: [docs/badge-sources.md](docs/badge-sources.md).
- Menús Club Edition, selector de modos compacto, buscador de equipos en Partido rápido y agenda de las siguientes jornadas.

La fuente global disponible sigue siendo la instantánea del **12 de septiembre de 2026**. El contraste oficial de Barça, Real Madrid y Liverpool, más la incorporación de Kitu Díaz, se realizó el **28 de octubre de 2026**. No se presenta el resto del catálogo como una actualización en vivo. Detalles y fuentes: [docs/roster-update.md](docs/roster-update.md).

## Jugar

Abre `index.html` o sirve el repositorio en tu Codespace con `python3 -m http.server 8000` y abre el puerto 8000. No necesitas instalar paquetes para jugar: el motor gráfico y el catálogo están incluidos. Los retratos opcionales siguen dependiendo de un proveedor externo.

- **Carrera:** selecciona competición y club. **Jugar partido 3D** disputa tu siguiente jornada; **Simular jornada** calcula los resultados inmediatamente.
- **Partido rápido:** elige dos equipos y juega contra la IA.
- **Draft XI:** elige uno de cinco futbolistas por posición, completa once jugadores distintos y juega un amistoso contra Real Madrid. Sin monedas, compras ni premios de pago.

La carrera permanece en memoria durante la sesión. Recargar siempre vuelve a **Iniciar nueva carrera**, sin leer ni escribir `localStorage`.

## Controles

| Acción | Teclado | Mando estándar |
| --- | --- | --- |
| Mover | WASD o flechas | Stick izquierdo |
| Disparar | Mantener y soltar J | B / círculo |
| Pase | K | A / cruz |
| Pase al espacio | L | Y / triángulo |
| Entrada | Espacio | X / cuadrado |
| Cambiar jugador | E | LB / L1 |
| Sprint | Shift | RB / R1 |
| Cambiar cámara | C | Botón en pantalla |
| Pausa | P o Escape | Start / Options |

En pantalla táctil aparecen un joystick y botones. El equipo dirigido ataca hacia la derecha en la primera parte y hacia la izquierda en la segunda. Hay tres cámaras: transmisión, amplia y táctica.

Antes de jugar puedes elegir 2, 3, 5 u 8 minutos de duración total, tres dificultades, noche/atardecer/día y tres calidades gráficas. El reloj transforma esa duración en 90 minutos de fútbol. El descanso, las celebraciones y la pausa no consumen tiempo de partido.

## Partidos y gráficos

`match-engine.js` separa la simulación de los gráficos. Incluye 22 futbolistas, movimiento con energía, balón, pases, tiros con potencia, entradas, porteros, reinicios al salir el balón, goles, cambio de campo y estadísticas.

`match-graphics.js` utiliza **Three.js / WebGL**, incluido localmente bajo licencia MIT. El estadio, las gradas, los espectadores, las redes, los modelos y las texturas son geometría y dibujos originales generados por código. Los jugadores son estilizados; los escudos de los clubes se incluyen aparte, con sus fuentes documentadas.

`software-graphics.js` dibuja el mismo partido con proyección 3D sobre Canvas 2D cuando WebGL está desactivado. Se indica **3D compatible · sin aceleración gráfica** dentro del partido.

Esta actualización **no utiliza Unreal Engine**. Unreal no estaba instalado en el entorno. Una aplicación Unreal para navegador necesita una compilación nativa e infraestructura de Pixel Streaming; no se activa añadiendo una dependencia al HTML. No se han contratado servidores ni creado cuentas.

El fútbol es arcade: no hay fuera de juego, faltas, penaltis jugables, tarjetas ni lesiones durante el partido. No hay multijugador en línea ni animaciones de un juego comercial.

## Carrera, plantilla y mercado

- Cinco formaciones, once editable por selección o arrastre, suplentes, capitán y selección automática por posición. Los partidos 3D usan ese once y sus posiciones de partida.
- Moral, energía, roles, contratos, salarios y apariciones. Tanto los titulares como quienes entran durante un partido jugado reciben una aparición. La simulación y el partido 3D utilizan el rendimiento efectivo del once.
- Cuatro estilos de movimiento para tus compañeros en 3D: equilibrado, posesión, presión y contraataque.
- Fichajes: consulta → acuerdo con el club → contrato con el agente → firma. Incluye contraofertas, tensión, ventas, renovaciones y ofertas rivales al avanzar jornadas.
- El presupuesto cambia solo al confirmar una firma, después de validar dinero, propiedad, capacidad y tope salarial. Las llamadas pausadas se pueden retomar.
- El resultado jugado sustituye únicamente el marcador del encuentro del usuario; los demás se simulan. Se mantiene la orientación local/visitante del calendario.
- Salir sin resultado no avanza la jornada ni entrega ingresos. Un mismo resultado no puede confirmarse dos veces.

Reglas de contratos: [docs/career-management.md](docs/career-management.md). Los salarios actúan como tope de contratación, sin descuento semanal automático.

## Datos y alcance

La instantánea ampliada incluida acepta **19.423 jugadores, 739 clubes y 49 agrupaciones de competición**. Conserva además LaLiga y la exhibición originales. Algunas agrupaciones externas tienen cobertura parcial o representan torneos internacionales; todas se juegan con formato de liga de ida y vuelta de AURA.

Fuentes:

- [EA FC ANALYSIS](https://github.com/LakshmiKanth11/EA_FC_ANALYSIS): instantánea declarada del 12 de septiembre de 2026. Se incluyen solo identidad, posición, GRL, club, liga, género, nacimiento y nacionalidad. Es una base de terceros, **no una lista de inscritos oficiales verificada**, y puede contener errores o traspasos desactualizados.
- [FIFA WC2026 Players](https://github.com/matyuschenko/fifa-wc2026-players): 1.248 identidades del Mundial, atribuidas bajo CC BY 4.0. Las posiciones específicas, GRL y precios que ese origen no proporciona son estimaciones originales de AURA. Se normalizan nombres formales conocidos para evitar duplicados.

Se interpretan correctamente cumpleaños ISO y día-mes-año. Los retratos opcionales enlazan a SoFIFA; si faltan se muestran avatares ilustrados. No hay caras 3D escaneadas. AURA es un juego independiente; presupuestos, salarios, valores y potenciales pertenecen al videojuego. Los calendarios no reproducen las fechas oficiales.

No hay ascensos, descensos, copas con formato oficial ni clasificación continental. Las siguientes temporadas mantienen los participantes de la liga seleccionada. Detalles: [docs/world-catalog.md](docs/world-catalog.md).

## Verificación

Con Node 22 o superior:

```sh
npm test
npm run build
```

Las pruebas verifican partidos, goles válidos, controles del modelo, porteros, pausa, sustituciones, cambio de campo, determinismo, calendarios, plantilla, Draft XI, catálogo sin red, presupuesto, negociaciones, entrenamiento, ojeo y recompensas. El build comprueba sintaxis y reúne solo los archivos de ejecución en `dist/`.

La revisión de navegador usa Canvas 3D cuando el navegador de pruebas tiene WebGL desactivado. La ejecución acelerada debe comprobarse en un dispositivo compatible con WebGL. Licencia de Three.js: [vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt).

Los regalos programados se muestran antes de su hora con el estado Programado. El administrador puede usar Entregar ahora conservando el ID y los recibos del regalo. Los regalos nuevos con Ahora no dependen de que el evento esté activo.

El 11/11/2026 a las 11:00 de Ecuador se intenta reproducir TIKI TIKI de QMIIR desde su reproductor oficial YouTube, tras pulsar Activar música a las 11. El reproductor permanece visible y ofrece pausa, cierre y enlace oficial. La preparación previa está silenciada; si el navegador bloquea el sonido, muestra Reproducir para solicitar una interacción. No se distribuye un archivo de audio ni se promete reproducción con AURA cerrado.
