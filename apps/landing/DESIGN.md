# Balance, landing: DESIGN.md

Elegida el 2026-12-01 entre tres propuestas (opción C). HTML, CSS y JS sin framework ni dependencias: `node build.mjs` monta `dist/` inyectando los parciales y el logo de `design/logo`.

## Brief
- Sujeto: Balance, app de finanzas personales (web PWA en /app/, iOS nativa solo para el dueño, sin App Store).
- Público: personas en España que quieren saber cuánto tienen, adónde va y cuánto apartar. Sin sincronización bancaria.
- Trabajo de la página: que abran la app web.
- Idioma: español. Moneda: EUR.
- Activos: logo (moneda en dos mitades, azul marino arriba y verde abajo, desplazadas), capturas reales de la app con la usuaria ficticia Lucía.
- La app web vive en `/app/` del mismo dominio: todos los «Abrir Balance» apuntan ahí.
- Supuesto (placeholder): dominio de producción `https://getbalance.netlify.app/` en canonical, OG y sitemap; cambiarlo en `src/partials/head.html`, `public/robots.txt` y `public/sitemap.xml` cuando haya dominio.

## Conceptos
| | Idea | Ancla | Firma | O/F/Fe/P |
|---|---|---|---|---|
| A. Nombre e identidad | «Cuadrar las cuentas»: la moneda del logo llega partida y desplazada, y al bajar sus dos mitades se alinean hasta formar una moneda entera | el logo es literalmente una moneda partida en dos mitades desplazadas; «balance» y el modismo «que te cuadren las cuentas» | el titular vive dentro de las dos mitades y cuadra con ellas al hacer scroll | 4 / 5 / 4 / 1 |
| B. Material | La página es un ticket térmico que se imprime y la IA convierte en movimientos | lectura de tickets | líneas que se imprimen y se subrayan | 3 / 3 / 4 / 3 |
| C. Proceso | Un mes de Lucía del día 1 (nómina) al 30 | «llegar a fin de mes» | un número de día gigante que avanza | 3 / 4 / 4 / 3 (se parece al ejemplo «month-end close»: descartado) |

Elegido A: solo funciona con este logo y este nombre, y da reglas para todo (layout partido, movimiento de alineación, transición, 404).
De B se roba un detalle: la sección de registro enseña el ticket escaneado real.

## Concept Card
```
Idea:        Balance hace que te cuadren las cuentas: la moneda del logo llega partida y se alinea al bajar.
Metaphor:    cuadrar las cuentas; las dos mitades de la moneda del logo (arriba lo que tienes, abajo adónde va).
Signature:   hero con pantalla fija: el titular está escrito dentro de las dos mitades; el scroll las alinea y las cierra (driver de scroll + puntero como platillos de una balanza).
Emotion:     calma y certeza: algo descuadrado que encaja.
Motion verb: cuadrar: dos piezas se deslizan en sentidos opuestos hasta quedar alineadas al milímetro.
Screenshot:  la moneda gigante partida, «Haz que te cuadren» en blanco sobre la mitad azul y «las cuentas.» desplazado sobre la verde.
```

## Sistema
- Paleta: ground `#eef0f4` (papel azulado), ink `#0e1a30`, muted `#4a5568`, line `rgba(14,26,48,.14)`, navy `#1f3f78` (mitad de arriba, acento), green `#2f7a59` (mitad de abajo), curtain = navy + green.
- Tipo: Archivo (Google, variable ancho 62–125 y peso). Display: ancho 112, peso 760, tracking −0.035em, interlineado .9. Texto: ancho 100, peso 400, 17–18 px, 1.55. Cifras tabulares en todo número.
- Rejilla: 12 columnas, gutter clamp(16px, 2.2vw, 32px), margen = gutter. Líneas fuertes: columna 1, columna 7.
- Forma: lo redondo es media moneda (botones píldora y pantallas con el radio del iPhone); el resto es recto.
- Movimiento: ease expo.out para entradas, power3.out para feedback, expo.inOut para la cortina. Cuadrar = dos elementos con desplazamiento x opuesto que llegan a 0.
- Hovers: CTA principal = mitad superior se llena de azul desde la izquierda y la inferior de verde desde la derecha, se encuentran (cuadran). Nav = subrayado que crece desde los dos extremos hacia el centro. Enlaces de texto = subrayado en reposo que se engrosa. Utilidad = color.
- Idle: las mitades del hero oscilan unos píxeles como los platillos de una balanza y se inclinan hacia el puntero; parado fuera de pantalla y con movimiento reducido.
- Transición entre páginas: cortina de dos mitades (azul baja, verde sube desplazada y cuadra), y se abre en la página nueva.
- Sin loader: es una landing de producto.
- Un solo tema (claro), decisión de dirección de arte; la app sí tiene claro y oscuro.

## Composición
1. Hero (póster, pantalla fija 200svh): moneda gigante partida, titular dentro de las mitades, saldo de ejemplo abajo a la izquierda, CTA abajo a la derecha.
2. Arriba, lo que tienes (datos): cifra gigante 12.588,35 € + filas de cuentas | captura Principal.
3. Abajo, adónde va (índice): filas de movimientos cuyas cifras cuadran en su columna al entrar | captura Movimientos a la izquierda.
4. Metas (declaración): una frase grande con las cifras de la meta + captura pequeña desplazada.
5. Registro (secuencia real de 3 pasos) + ticket escaneado.
6. Chat (marco partido): pregunta en la mitad de arriba, respuesta en la de abajo desplazada, que cuadra.
7. Privacidad (campo azul a sangre): «Tus cifras, cifradas.» lista con filetes.
8. Pie final: la moneda entera (ya cuadrada), CTA, enlaces.
Páginas: index, privacidad (página interior), 404 («Aquí falta la otra mitad», solo la mitad de arriba).

## Test de genericidad
Un modelo genérico haría: mockup de móvil centrado, Inter, tres tarjetas de funciones, degradado. Cambiado: no hay mockup de móvil (las capturas van planas), no hay tarjetas, el hero es la moneda del logo y el titular forma parte de ella.

## Decisiones tras la QA 1 (crítico independiente: 7,1)
- El concepto vuelve en el centro de la página: cada captura tiene detrás media moneda (azul = arriba, verde = abajo) que llega desplazada, cuadra con el scroll y se mece despacio en reposo.
- El titular del hero ya no oscila solo (era texto en movimiento continuo y retrasaba `settledMs`): solo se inclina hacia el puntero. El idle vive en las medias monedas sin texto.
- La página de privacidad queda quieta en reposo: es lectura larga; su vida está en la cortina, los hovers y el cuadre del titular.
- `skipLinkFirst: false` es un falso negativo de la herramienta: busca «skip» en inglés y el enlace dice «Saltar al contenido» (es la primera parada del teclado).
- La barra de pestañas flotante sobre las filas en las capturas es la barra Liquid Glass real de la app, no un fallo.
