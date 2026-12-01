<p align="center">
  <a href="https://balance-app.netlify.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="design/logo/svg/balance-logo-horizontal-oscuro.svg">
      <img src="design/logo/svg/balance-logo-horizontal.svg" alt="Balance" width="320">
    </picture>
  </a>
</p>

<p align="center"><strong>Haz que te cuadren las cuentas.</strong></p>

<p align="center">
  Balance junta tus cuentas en un saldo, te enseña adónde va cada euro<br>
  y te dice cuánto apartar cada mes para lo que quieres.
</p>

<p align="center">
  <a href="https://balance-app.netlify.app"><strong>balance-app.netlify.app</strong></a>
</p>

<p align="center">
  <img src="apps/landing/public/screens/home.webp" alt="Pantalla Principal: saldo total de 12.588,35 € repartido entre tres cuentas" width="19%">
  <img src="apps/landing/public/screens/movements.webp" alt="Movimientos: gastos fijos del mes, pagos e ingresos fijos" width="19%">
  <img src="apps/landing/public/screens/goals.webp" alt="Metas: viaje a Japón con 900 de 3.000 € y 525 € al mes" width="19%">
  <img src="apps/landing/public/screens/scanned.webp" alt="Ticket de Mercadona leído por la IA, listo para guardar" width="19%">
  <img src="apps/landing/public/screens/chat.webp" alt="Chat: el asistente responde cuánto se gastó este mes" width="19%">
</p>

<p align="center"><sub>Capturas con datos de ejemplo de Lucía, una usuaria ficticia.</sub></p>

## Qué hace

1. **Todo tu dinero en una cifra.** Apuntas tus cuentas, tarjetas y efectivo, y Balance te enseña el saldo total y cuánto hay en cada sitio.
2. **Adónde va cada euro.** Movimientos, ingresos fijos, gastos fijos y préstamos en un mismo sitio, con lo que te queda libre tras los fijos.
3. **Metas de ahorro.** Defines objetivo, importe y fecha, y la app calcula cuánto apartar cada mes (un viaje, un coche, una casa, una PS5...).
4. **Asistente.** Un chat limitado a tus finanzas: «¿cuánto gasté este mes?». Las preguntas sugeridas se responden sin IA, con tus números. La IA solo entra en preguntas libres, da consejos de ahorro y nunca guarda nada sin que lo confirmes.
5. **Apuntar sin esfuerzo.**
   - Foto de un ticket, factura o captura de pago: la IA lee el comercio, la fecha y el total.
   - Atajo de iPhone: la automatización «Transacción» de Atajos envía cada pago con Wallet a Balance.

Sin conexión con tu banco: lo que entra lo decides tú.

## Plataformas

- **App web**, instalable como PWA: [balance-app.netlify.app/app](https://balance-app.netlify.app/app/).
- **App iOS** nativa en SwiftUI.

Las dos son idénticas en funcionalidad y diseño, en modo claro y oscuro.

## Privacidad

- Todos los datos del usuario se guardan cifrados, excepto nombre, nombre de usuario y correo.
- La clave de cifrado vive solo en el servidor. Únicamente las Edge Functions descifran, en el momento de usar los datos (IA y Atajo).
- Acceso opcional con un código de 4 cifras y, si hay código, Face ID (en la web, con el autenticador del dispositivo).
- Las fotos de tickets no se guardan, y el chat no tiene historial.

## Stack

| Parte | Tecnología |
|---|---|
| Backend | Supabase: autenticación, base de datos y Edge Functions |
| App web | React + Vite + TypeScript (PWA) |
| App iOS | SwiftUI |
| Landing | HTML, CSS y JS sin framework (GSAP y Lenis) |
| Hosting | Netlify |

## Estructura

```
apps/
  ios/balance/   # App iOS (SwiftUI): abrir balance.xcodeproj
  web/           # App web PWA (React + Vite + TS), servida en /app/
  landing/       # Landing (node build.mjs → dist/), servida en /
supabase/        # Migraciones y Edge Functions
design/logo/     # Logo en SVG y PNG, iconos de iOS, PWA y favicon
```

## Desarrollo

```bash
# App web
cd apps/web && npm install && npm run dev      # http://127.0.0.1:5173/app/

# Landing
cd apps/landing && npm run build               # genera apps/landing/dist
```

La app iOS se abre en Xcode con `apps/ios/balance/balance.xcodeproj`.
