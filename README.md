# Geova

Interfaz web del equipo topográfico Geova: mide los linderos de un terreno con LiDAR, dibuja su
croquis acotado y muestra el relieve del suelo. Incluye un terreno simulado en 3D para practicar sin el equipo.

> **Es una maqueta funcional.** Todo se puede usar, pero los datos son de ejemplo y el equipo está
> simulado. No hace llamadas a ninguna API. Para conectarlas, ver
> [`src/services/README.md`](src/services/README.md).

## Empezar

Necesitas Node 22.22 o superior.

```bash
npm install
npm run dev
```

En la pantalla de acceso, entra con **Explorar con la cuenta demo**.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Revisa tipos y compila en `dist/` |
| `npm run preview` | Sirve lo compilado |
| `npm run typecheck` | Solo revisa tipos |
| `npm run lint` | ESLint |
| `npm test` | Pruebas de los cálculos (áreas, modo dual, relieve), del terreno simulado y de la lista de proyectos |

## Pantallas

| Ruta | Pantalla |
| --- | --- |
| `/entrar`, `/registro` | Acceso |
| `/` | Inicio: lo siguiente por medir y proyectos recientes |
| `/proyectos` | Croquis, lista o mapa. Los filtros viven en la URL |
| `/proyectos/nuevo`, `/proyectos/:id/editar` | Datos, forma y ubicación del terreno |
| `/proyectos/:id` | Croquis, lecturas, condiciones de captura y desnivel |
| `/proyectos/:id/medir` | Medición en vivo sobre el terreno en 3D, a pantalla completa |
| `/proyectos/:id/relieve` | Barrido ultrasónico, superficie y perfil |
| `/perfil` | Datos, contraseña y tema |
| `/componentes` | Catálogo de componentes. Solo existe en desarrollo |

Las rutas no llevan `#`. En Vercel ya funciona con [`vercel.json`](vercel.json); en otro servidor hay
que responder `index.html` a cualquier ruta.

## Estructura

```
src/
  app/          Rutas, menús y páginas de error
  components/   Piezas reutilizables que no saben de negocio
    ui/           Botones, campos, diálogos, avisos, estados vacíos y de error
    site-plan/    El croquis acotado y su geometría
    charts/       Gráficas en SVG
    map/          Mapas con Leaflet
    brand/        Logotipo
  features/     Una carpeta por área: auth, home, projects, measure, relief, device, profile
  simulator/    El terreno en 3D: ocupa el lugar de la cámara y los sensores mientras no haya equipo
  services/     Aquí van las APIs. Hoy está vacía a propósito
  mocks/        Datos de ejemplo y simulador de sensores. Se borra al conectar las APIs
  lib/          Utilidades: formatos, avisos, medidas de pantalla
  styles/       Tokens de color, tipografía y tema
```

Reglas para que siga limpio:

- **`features` usa `components`, nunca al revés.** `ui`, `charts` y `map` no conocen proyectos ni sesiones.
- **Los colores salen de los tokens** de [`src/styles/index.css`](src/styles/index.css). Con eso el tema oscuro sale solo.
- **Las URL salen de** [`src/app/paths.ts`](src/app/paths.ts).
- **Los números y fechas pasan por** [`src/lib/format.ts`](src/lib/format.ts).

### Qué usar para cada mensaje

| Situación | Componente |
| --- | --- |
| Algo terminó bien o mal, y pasa | `notify.success()`, `notify.error()` |
| Algo sigue siendo cierto en la página | `<Alert>` |
| Un campo está mal | `error` en `<TextField>` y similares |
| Hay que confirmar algo que no se deshace | `<ConfirmDialog>` |
| No hay datos, o no cargaron | `<EmptyState>`, `<ErrorState>` |

## El terreno simulado

En `/proyectos/:id/medir` el equipo se mueve por una obra en 3D, dibujada con las medidas de cada proyecto.

| Control | Qué hace |
| --- | --- |
| `↑` `↓` o `W` `S` | Avanzar y retroceder |
| `←` `→` | Girar el equipo |
| `A` `D` | Moverse de lado |
| `Shift` | Ir más rápido |
| Arrastrar | Rodear el equipo, o apuntar en la vista Cámara |
| Rueda, pellizco, `+` `-` | Acercar y alejar |

- **La lógica no depende del dibujo.** [`SiteSim.ts`](src/simulator/SiteSim.ts) calcula dónde está el equipo, a
  qué le pega el láser y cuánto se inclina. Está probada, y se puede medir aunque el navegador no tenga 3D.
- **`view/` solo dibuja**, con three.js, que se descarga al entrar a medir y no antes.
- **Se ajusta solo**: baja la resolución si la tarjeta gráfica no alcanza, dibuja menos en reposo y sigue el tema
  (mediodía en claro, atardecer en oscuro).

## Cómo se calcula el área

Con cuatro lados, las distancias solas no definen un polígono único. Geova dibuja el cuadrilátero
que cabe en un círculo (fórmula de Brahmagupta), que es el de **mayor área posible** con esos lados.
Con tres lados la figura es única (fórmula de Herón). El código está en
[`geometry.ts`](src/components/site-plan/geometry.ts).

## Equipo

| Sensor | Para qué se usa | Alcance |
| --- | --- | --- |
| TF-Luna (LiDAR) | Distancia a cada lindero | 0.2 a 8 m |
| IMX477 (cámara) | Ver a dónde apunta el láser | 12.3 MP |
| MPU6050 (giroscopio) | Vigilar que el equipo esté nivelado | ±15° útiles |
| HC-SR04 (ultrasónico) | Irregularidades del suelo | 2 cm a 4 m |

## Tecnología

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, TanStack Query, Zustand,
React Hook Form con Zod, Leaflet, three.js y Sonner.

## Autores

Equipo Geova: [AnabelenScript](https://github.com/AnabelenScript),
[JosephAntony37900](https://github.com/JosephAntony37900) y
[alejandroimen](https://github.com/alejandroimen).

Las fotos y los modelos 3D son de uso libre: ver [`CREDITOS.md`](CREDITOS.md).

Licencia MIT.
