# Servicios: aquí van las APIs

Esta carpeta está vacía a propósito. La app funciona hoy con los datos de ejemplo de `src/mocks/`.

## Cómo conectar una API

1. Crea el servicio aquí con **las mismas funciones** que su versión en `src/mocks/`.
2. Cambia el import donde se usa. No hay que tocar ninguna pantalla:

| Servicio nuevo | Reemplaza a | Dónde cambiar el import |
| --- | --- | --- |
| `services/projects.ts` | `mocks/projects.ts` | `features/projects/queries.ts` |
| `services/auth.ts` | `mocks/auth.ts` | `features/auth/LoginPage.tsx`, `RegisterPage.tsx`, `features/profile/ProfilePage.tsx` |
| `services/sensors.ts` | `mocks/sensors.ts` | `features/measure/useSensorFeed.ts`, `features/relief/useGroundScan.ts` |
| `services/device.ts` | temporizador simulado | `features/device/device.ts` |

El botón «Explorar con la cuenta demo» usa `enterDemo`, que solo existe en `mocks/auth.ts`: quítalo de
`LoginPage.tsx` o cámbialo por una cuenta demo real.

Al conectar los sensores y la cámara reales, el terreno simulado (`src/simulator/`) deja de ser la fuente de
datos. Puedes conservarlo como modo de práctica:

- `subscribeToSensors` recibe hoy `sim.sense`, que lee el láser simulado. La versión real solo necesita `onFrame`.
- En `features/measure/Viewfinder.tsx`, la vista «Cámara» pasa a ser el `<img>` del video.
- En `features/measure/MeasurePage.tsx`, `hint` viene del simulador. Con el equipo basta con el nivel, el
  alcance y `laserDetected`.

3. Cuando ya nada importe de `src/mocks/`, borra esa carpeta. TypeScript avisa si falta algo.

Las funciones solo deben **devolver datos o lanzar `Error` con un mensaje legible**. Las pantallas ya
resuelven la carga, el error, el reintento y los avisos.

## Qué usaba la versión anterior

Referencia de los endpoints que consumía el frontend original. Pon las URL base en `.env.local`
(`VITE_API_URL`, `VITE_DEVICE_URL`, `VITE_SOCKET_URL`), nunca en el código.

### API principal

| Método y ruta | Uso |
| --- | --- |
| `POST /users/login` | Iniciar sesión; responde `{ token, user }` |
| `POST /users` | Registro |
| `GET` · `PUT` · `DELETE /users/:id` | Perfil |
| `GET /projects/user/:userId` | Proyectos de una persona |
| `GET /projects/id/:id` | Un proyecto |
| `POST /projects` · `PUT /projects/:id` | Crear y editar, en `multipart/form-data`: `nombreProyecto`, `categoria`, `descripcion`, `fecha`, `lat`, `lng`, `img`, `userId` |
| `DELETE /projects/:id` | Eliminar |
| `GET /projects/stats?userId=` | Conteo de los últimos siete días |
| `GET /projects/total/user/:userId` | Total de proyectos |

### API local del equipo (Raspberry Pi)

| Método y ruta | Uso |
| --- | --- |
| `GET /health` | Saber si el equipo está conectado |
| `POST /imx477/streaming/start` · `/stop` | Encender y apagar la cámara |
| `GET /imx477/streaming/video` | Video en vivo, para un `<img>` en `Viewfinder.tsx` |
| `POST /{tfluna,imx477,mpu}/sensor` | Guardar la lectura de cada sensor |
| `GET /{tfluna,imx477,mpu}/sensor/:projectId` | Lecturas de un proyecto |
| `PUT /{tfluna,imx477,mpu}/sensor/:id/dual` | Segunda mitad de una medición dual |
| `DELETE /{tfluna,imx477,mpu}/sensor/project/:projectId` | Borrar lecturas |

El HC-SR04 tenía además sus propias rutas para leer, crear y borrar puntos por proyecto.

### WebSocket

Mensajes `{ sensor, data }`, donde `sensor` es `TF-Luna`, `MPU6050`, `IMX477` o `HC-SR04`. Para llegar
a la forma de `SensorFrame`:

- Distancia: `distancia_m`. Señal: `fuerza_senal`. Temperatura: `temperatura`.
- Inclinación: `roll + pitch`. Apertura: `apertura`.
- Cámara: `calidad_frame`, `nitidez_score`, `luminosidad_promedio`, `probabilidad_confiabilidad`, `resolution`, `laser_detectado`.

## Diferencias que conviene acordar con el backend

- **Lado de cada lectura.** Antes se deducía por orden de llegada; ahora cada lectura dice su lado (`side`).
- **Forma del terreno** (`shape`: tres o cuatro lados). No existe en la API anterior.
- **Foto opcional.** Antes era obligatoria. Para exigirla, ver `features/projects/schema.ts`.
