# Mesa Nexo — v0.7 · Lotería Jotera en vivo

## Jugar en vivo

**[Lotería Jotera en vivo](https://mesa-nexo-fiesta-jotera.strollingtrillium3.chatgpt.site/)** — alojamiento alternativo con servidor y salas por QR. 2–8 jugadores, 1–4 tablas por persona, mazo combinado de 162 cartas, seis patrones y cantado manual o automático. Cada invitado confirma y recibe tablas distintas; el servidor determina empates. No requiere cuentas, usa apodos y un código por sala. Las salas caducan tras seis horas sin actividad; limpieza al crear nuevas salas. El portal estático y los juegos locales se conservan. La aplicación está pensada para fiestas privadas entre amigos, no servicio masivo.

El nuevo motor y el mazo se conservan en `live-site/`. La publicación se administra en el alojamiento alternativo. Las 162 cartas usan dieciséis motivos gráficos originales provisionales; las ilustraciones individuales aún son una mejora pendiente.


Mesa virtual genérica para 2–8 amigos. Código original y mazo abstracto de demostración y dos juegos mexicanos originales, sin cartas comerciales, reglas específicas de terceros ni material extraído de archivos de juegos.


## Jotacornia · Desmadre Nacional (18+)

Nueva modalidad local: 72 cartas principales + 24 cartas opcionales After sin filtro (204 al mezclar Pecado Original, de las cuales 12 son mini mascotas). El turno roba una carta y juega una. El objetivo es 24 fama o la mayor fama tras 16 rondas; desempate por fichas de chisme y orden de entrada. El chisme es un recurso limitado a seis; dos fichas protegen de las nuevas cartas de leída. Los matches son propuestas de alianza ficticia que el rival acepta o declina sin perder puntos por decir no. Los retos de cabaret son opcionales y se resuelven con votación local de los rivales, sin mostrar el voto individual durante la partida. Las mascotas siguen siendo decorativas. Se incluye Gira Nacional con 32 plazas ficticias (una por entidad federativa) y ocho modificadores; cambia de plaza cada ronda, sin repetición. Las plazas son fichas de escenario separadas del mazo.

La expansión incluye escenas imaginarias por región, humor de apps de ligue, argot camp, nostalgia de Metroflog/MSN y actuaciones de cabaret. No representa la vida íntima de artistas reales. El archivo estático `docs/desmadre.html` funciona directamente en el navegador sin red (también puede abrirse como archivo descargado). Código fuente en `src/`, cartas en `collections/desmadre.json` y el paquete After en `collections/after.json`; plazas en `collections/plazas.json`. Ejecuta `node src/build-desmadre.mjs` para regenerarlo. La modalidad nueva es por turnos en un solo dispositivo; aún no implementada en el servidor. Consulta `design/atlas-jotero.md` para el contexto y `design/indice-fuentes.csv` para el índice de búsqueda.

## Jotacornia · Pecado Original (18+)

El juego original incluido tiene 108 cartas: 96 en el mazo y 12 mini mascotas decorativas. El tono de las cartas adultas es un homenaje cómico y no gráfico a la cultura queer mexicana. Los personajes y diseños son ficticios. Las mini mascotas son criaturas tiernas e independientes, sin contenido adulto.

**Para jugar:** crea una sala, añade Jotacornia mediante el botón, deja activadas sus reglas automáticas y cuatro cartas iniciales. Invita a 1–7 amigos. Cada persona puede elegir una mini mascota de reserva durante la partida (opcional, no cambia la puntuación).

- Meta: alcanzar 18 puntos de fama. Se anuncia y bloquea la partida al llegar.
- En tu turno toma una carta, juega una carta a la vista y pasa el turno. El servidor resuelve los efectos de manera automática.
- Personajes, accesorios y divas permanecen en tu escaparate. Ligue, memes y escándalos van al descarte tras resolver sus efectos.
- Las bonificaciones por ir detrás del líder se calculan antes del efecto. La bonificación de escaparate cuenta dos cartas previas no mascotas.
- Los efectos contra un líder se aplican al rival con más fama, sin incluir al jugador activo; si hay empate, el orden de entrada decide. Los regalos de fama van al rival con menos fama. Nunca se baja de cero.
- Se recicla el descarte cuando se agota el mazo; si no hay cartas disponibles se permite tomar cero. El orden inicial sigue el orden de ingreso. Si hay más de un ganador simultáneo, se resuelve por orden de ingreso.
- Si agregas otros mazos, usa modo manual y acuerda las reglas. No se aplicarán automáticamente las reglas de Jotacornia a colecciones ajenas.

La versión inicial usa símbolos emoji como arte provisional; todas las cartas y sus efectos están en collections/jotacornia.json. El equilibrio sigue en prueba; se validó el flujo técnico, no el balance competitivo.

## Lotería Jotera (18+)

Abre [Lotería Jotera](https://hectortolmon.github.io/mesa-nexo/loteria.html) para jugar localmente en un dispositivo, incluso sin conexión si guardas el HTML. 162 cartas originales en tres ediciones, de 1 a 8 participantes, de 1 a 4 tablas por persona, tamaños 3×3, 4×4 o 5×5, seis patrones (línea, esquinas, X, marco, dos líneas, tabla llena), cantado automático 3/5/8/12 segundos o manual, y marcado automático. Cada ronda usa reparto aleatorio uniforme, tablas distintas y un mazo barajado sin reposición; todas las personas tienen la misma cantidad y tipo de tablas. Una misma carta puede dar la victoria a varias personas: se reconoce el empate y se detiene el cantado. La nueva ronda regenera todas las tablas y baraja el mazo.

En GitHub Pages, elige “Fiesta en celulares”: configura 2–8 jugadores, reparte los enlaces individuales y deja el dispositivo anfitrión como pantalla grande. Todos reproducen el reparto y cantado programado por semilla y tiempo, sin servidor. Se debe tener hora automática; los enlaces contienen la configuración/semilla (no es un protocolo antitrampas) y no hay pausa global, ni lobby con confirmación de conexión. Para una nueva ronda, vuelve a compartir enlaces.

En el servidor Node, abre /loteria, elige “Cada quien en su celular” y crea una sala; comparte el enlace de invitación. Se necesitan 2–8 personas conectadas al mismo servidor. El servidor controla el mazo, el reloj, la privacidad y la victoria; los clientes reciben los resultados. Para jugar fuera de una misma red hace falta hospedar el servidor Node en un servicio accesible por HTTPS; GitHub Pages no ejecuta el servidor. Las salas viven en memoria y caducan después de seis horas. La ilustración de portada es original; los iconos de cartas son provisionales y los pregones se muestran en texto.

## 1. Jugar en la misma Wi-Fi

Necesitas un ordenador anfitrión con Node.js 20 o superior. Descomprime el proyecto o clónalo de este repositorio.

```bash
npm test
npm start
```

La terminal mostrará una dirección local, por ejemplo `http://192.168.1.30:3000`. Abre esa misma dirección en los celulares conectados a la Wi-Fi. Si el firewall local bloquea conexiones, configura los permisos apropiados únicamente en tu red privada. No abras el puerto directamente a Internet.

1. El anfitrión crea la sala, añade el mazo de prueba o importa un mazo propio autorizado.
2. Comparte el enlace de invitación o código de 12 caracteres.
3. Espera a tus amigos, selecciona cuántas cartas repartir y pulsa Iniciar.
4. Toca una carta para jugarla, voltearla, recuperarla o descartarla. Toma cartas del mazo, pasa el turno y registra puntos manualmente.
5. El anfitrión puede reiniciar la mesa o volver a barajar.

## 2. Jugar a distancia

GitHub guarda **el código**, no ejecuta el servidor Node automáticamente. Para jugar fuera de la Wi-Fi utiliza un servidor Node detrás de un enlace HTTPS fiable y restringe el acceso a las salas. El mismo servidor funciona con Docker o con un proveedor Node compatible. Alternativamente, todos los jugadores pueden unirse a una red privada virtual administrada por el anfitrión. No se requiere base de datos.

- Define una clave secreta de anfitrión mediante la variable de entorno `HOST_ACCESS_KEY`.
- Usa HTTPS en el proxy o servicio de alojamiento, con límite de cuerpo HTTP de al menos 18 MiB si necesitas mazos grandes.
- El servidor lee `PORT` (por defecto 3000) y escucha en todas las interfaces.
- Comparte el enlace de sala solo con tus amigos. La sala se bloquea automáticamente al iniciar la partida.
- Para despliegues en internet, usa una sola instancia con RAM suficiente (recomendable al menos 2 GiB para cargas grandes) y controles de acceso y límites de tráfico en el proxy. No está diseñado para servicio público masivo ni para información sensible. No se ha desplegado en un proveedor externo ni probado a distancia entre dispositivos reales.

```bash
# Linux/macOS, ejemplo con una clave elegida por ti
HOST_ACCESS_KEY='tu-clave-privada' npm start
```

En PowerShell: `$env:HOST_ACCESS_KEY = "tu-clave-privada"; npm start`.

## 3. Importación genérica de mazos propios

Carga únicamente materiales de tu autoría, con licencia apropiada o para los que tengas autorización. El programa no incluye cartas de terceros, ni un extractor de juegos comerciales. Se pueden seleccionar varias imágenes PNG/JPEG/WebP o uno o más archivos JSON. Los archivos de imagen se convierten en una carta cada uno, y el nombre de archivo se usa como nombre visible. Puedes agregar varias tandas antes de iniciar la partida.

Ejemplo de JSON (también se admite un arreglo sin la clave cards):

```json
{"cards":[{"name":"Guía estelar","description":"Carta original de ejemplo","icon":"✦","color":"#6261b0","copies":3}]}
```

Opcional: `image` con una URL de datos local (`data:image/png;base64,...`), no enlaces externos. Límites por sala: 3000 cartas, 280 MiB de imágenes por sala (640 MiB total en el servidor), 8 MiB por imagen. Selecciona paquetes sucesivos: se agregan sin borrar los anteriores y se mantienen las copias indicadas. Por defecto se mezclan en un megamazo; opcionalmente señala una reserva pública en el selector de destino o mediante `"pile":"reserve"` por carta en JSON. La reserva permite tomar y devolver cartas; los reinicios respetan la zona original. La carga por lotes tiene confirmación de progreso e identificadores para evitar repetir un lote durante un reintento de red. Si una carga se interrumpe, conserva los lotes confirmados y revisa qué archivos faltan antes de reintentar. Usa un conjunto reducido para comenzar; no agregues imágenes directamente al repositorio.

## Privacidad y alcance

- Clave aleatoria de sala de 48 bits; sesión por token aleatorio individual (256 bits).
- El servidor solo envía a cada jugador su mano y las cartas públicas. El propietario puede ver sus propias cartas boca abajo.
- No se exponen las cartas del mazo o manos ajenas. Los recursos de imágenes requieren la sesión y una carta visible.
- La sala y mazos viven en memoria RAM. Se pierden al reiniciar el proceso o después de 6 horas de inactividad. No se guardan en GitHub ni en una base de datos.
- La clave de sala funciona como invitación; cualquiera que la conozca puede entrar mientras esté abierta. No se deben publicar enlaces de invitación.
- Cada pestaña mantiene su propia sesión. Si se cierra la pestaña, recuperar la sesión puede no ser posible. No hay persistencia, cuentas, reconexión por otro dispositivo, expulsión, chat ni moderación. El anfitrión puede controlar el turno y el mazo, no leer manos ajenas.
- En modo manual no automatiza reglas de títulos de terceros: los jugadores acuerdan las reglas. El modo Jotacornia sí automatiza turnos y efectos de su propio mazo.
- No es una auditoría de ciberseguridad. En un despliegue remoto, utiliza HTTPS y protección de red.

## GitHub Pages y privacidad

Este repositorio público contiene exclusivamente código y cartas originales. **No publiques mazos personales o de terceros**, secretos ni datos de la partida. Las partidas del servidor están protegidas mediante invitaciones; no se almacenan en el repositorio.

El portal está en `docs/`: Lotería Jotera para 1–8 jugadores locales con 1–4 tablas por persona, y Jotacornia para 2–8 personas alternando un solo dispositivo. Ambos funcionan sin el servidor. Configura Pages en Settings → Pages → Deploy from a branch → main → /docs. La URL prevista es https://hectortolmon.github.io/mesa-nexo/ una vez activado Pages. En modo local, la partida se pierde al recargar y las manos se ocultan entre turnos, sin protección contra la inspección del dispositivo.

Para jugar con un dispositivo por persona hay que ejecutar el servidor Node. GitHub Pages es alojamiento estático y no aloja ese servidor. Comparte solo la URL HTTPS de tu instancia y el enlace privado de cada sala.

## Tests

```bash
npm test
```
