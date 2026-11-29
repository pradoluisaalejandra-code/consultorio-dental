# Sierra Dental · Sistema de Reservación para Consultorio Dental

🌐 **Sitio en producción:** https://jazzy-hamster-578378.netlify.app

Aplicación web de alcance limitado para que los pacientes soliciten citas dentales en línea y el personal del consultorio administre la agenda. Proyecto del examen práctico global.

---

## 1. Sitio desplegado, credenciales e instalación

### Enlace del sitio desplegado

https://jazzy-hamster-578378.netlify.app (HTTPS, accesible desde cualquier dispositivo)

| Vista | Ruta | Acceso |
|-------|------|--------|
| Catálogo de servicios | `/index.html` | Público |
| Formulario para agendar cita | `/cita.html` | Público |
| Panel de gestión de citas | `/admin.html` | Solo personal (requiere login) |

### Credenciales de prueba del panel de administración

- **Correo:** `pradoluisaalejandra@gmail.com`
- **Contraseña:** `111111111`

### Tecnologías

| Capa | Tecnología y versión |
|------|----------------------|
| Presentación | HTML5, CSS3, JavaScript (ES2020), Bootstrap 5.3.3, tipografías Fraunces y Outfit (Google Fonts) |
| Lógica de negocio | JavaScript en el navegador + `supabase-js` 2.110.0 + validaciones en la base de datos (triggers) |
| Datos y autenticación | PostgreSQL y Supabase Auth (Supabase, plan Free) |
| Hosting | Netlify (sitio estático con HTTPS) |

### Instalación y ejecución local

1. Clonar o descargar este repositorio.
2. En [Supabase](https://supabase.com) crear un proyecto nuevo.
3. En **SQL Editor** ejecutar, en este orden, `bd/schema.sql` y después `bd/seed.sql`.
4. En **Authentication → Users → Add user** crear el usuario del personal (con *Auto Confirm User*) y desactivar *Allow new users to sign up*.
5. En `codigo/js/config.js` pegar la **Project URL** y la llave **publishable/anon** del proyecto (Project Settings → API). La llave pública es segura de exponer: la protección la dan las políticas RLS de la base de datos.
6. Abrir `codigo/index.html` en el navegador, o servir la carpeta con `python -m http.server` desde `codigo/`.

> Si `config.js` se deja vacío, el sitio corre en **modo demostración** (datos guardados en el navegador; login `admin@demo.com` / `demo1234`).

### Estructura del repositorio

```
/codigo   → aplicación web (index.html, cita.html, admin.html, css/, js/)
/bd       → schema.sql (estructura, validaciones, RLS) y seed.sql (datos de prueba)
/docs     → historias de usuario y capturas de evidencia
README.md
```

---

## 2. Historias de usuario

| ID | Nombre | Tipo | Como... | Quiero... | Para... | Criterios de aceptación |
|----|--------|------|---------|-----------|---------|-------------------------|
| HU-01 | Agendar cita | Funcional | Paciente del consultorio | Seleccionar servicio, fecha y horario disponible en un formulario | Reservar mi cita sin llamar por teléfono | • No se permiten fechas pasadas ni horarios fuera de la jornada (8:00 a 18:00 h).<br>• Al confirmar se guarda la cita y se muestra un mensaje de éxito. |
| HU-02 | Consultar catálogo de servicios | Funcional | Visitante o paciente | Ver la lista de tratamientos con descripción, duración y precio desde | Elegir el servicio que necesito antes de agendar | • El catálogo es público (sin iniciar sesión).<br>• Cada servicio muestra nombre, descripción, duración y precio.<br>• Desde cada servicio puedo ir al formulario con el servicio preseleccionado. |
| HU-03 | Iniciar sesión del personal | Funcional | Personal del consultorio | Iniciar sesión con correo y contraseña | Acceder al panel de gestión de citas | • Credenciales incorrectas muestran un mensaje de error claro.<br>• Si no hay sesión, el panel redirige al login.<br>• Puedo cerrar sesión. |
| HU-04 | Consultar y filtrar citas | Funcional | Personal del consultorio | Ver la lista de citas y filtrarla por fecha, paciente y servicio | Encontrar rápidamente la agenda que necesito | • Los filtros funcionan solos o combinados.<br>• Muestra paciente, contacto, fecha, hora, servicio y estado.<br>• Si no hay resultados se informa con un mensaje. |
| HU-05 | Reagendar o cancelar citas | Funcional | Personal del consultorio | Cambiar la fecha/hora de una cita o cancelarla | Mantener la agenda al día cuando el paciente lo solicita | • El reagendado respeta las mismas reglas que HU-01.<br>• No se puede reagendar a un horario ocupado.<br>• Cancelar pide confirmación y cambia el estado a "cancelada". |
| HU-06 | Adaptabilidad responsiva | No funcional | Paciente que navega desde un dispositivo móvil | Que los campos del formulario se dispongan en una sola columna en pantallas menores a 768 px | Completar la reserva cómodamente sin desplazamientos horizontales | • Reorganización vertical automática en vista móvil sin generar desplazamiento horizontal.<br>• Todas las vistas se ven bien de 375 px a escritorio. |
| HU-07 | Seguridad de datos y accesos | No funcional | Responsable del consultorio | Que las entradas de los formularios se sanitizen y las rutas del panel estén protegidas | Evitar inyección de código (XSS/SQL) y accesos no autorizados a datos de pacientes | • Texto con etiquetas HTML o scripts se muestra como texto, no se ejecuta.<br>• Las consultas a la base de datos son parametrizadas y las tablas tienen políticas de acceso (RLS).<br>• Un usuario sin sesión no puede ver ni modificar citas. |
| HU-08 | Rendimiento, accesibilidad y disponibilidad | No funcional | Usuario de cualquier dispositivo | Que el sitio cargue rápido, sea accesible y esté disponible por HTTPS | Usar la aplicación con confianza desde cualquier lugar | • Puntuación de Lighthouse ≥ 80 % en Rendimiento, Accesibilidad y Mejores prácticas, en móvil y escritorio.<br>• El sitio responde mediante un enlace HTTPS seguro. |

---

## 3. Diagrama de arquitectura y modelado de navegación

### 3.1 Arquitectura (Cliente → Servidor/API → Persistencia)

```mermaid
flowchart TB
  subgraph Hosting["Hosting estático"]
    NF["Netlify · HTTPS"]
  end
  subgraph Cliente["Cliente (navegador)"]
    UI["Interfaz responsiva<br/>HTML5 + CSS3 + Bootstrap 5.3.3"]
    LC["Lógica de cliente<br/>JavaScript ES2020 + validaciones"]
  end
  subgraph Servidor["Servidor / API (Supabase)"]
    API["API REST (PostgREST)<br/>supabase-js 2.110.0"]
    AUTH["Supabase Auth<br/>login del personal"]
    VAL["Validación en servidor<br/>triggers + políticas RLS"]
  end
  subgraph Persistencia["Persistencia"]
    DB[("PostgreSQL<br/>tablas servicios y citas")]
  end
  NF -- "Entrega los archivos" --> UI
  UI --> LC
  LC -- "Petición HTTPS" --> API
  API -- "Respuesta JSON" --> LC
  LC -- "Inicio de sesión" --> AUTH
  API --> VAL
  VAL -- "Consulta / guarda cita" --> DB
```

### 3.2 Modelado de navegación

```mermaid
flowchart LR
  A["Inicio / Catálogo"] -- "Clic Agendar" --> B["Formulario de cita"]
  A -- "Clic Personal" --> L["Login del personal"]
  B -- "Datos inválidos" --> B
  B -- "Enviar cita (datos válidos)" --> C["Confirmación: cita registrada"]
  C -- "Clic Agendar" --> B
  L -- "Credenciales incorrectas" --> L
  L -- "Autenticado" --> P["Panel de citas"]
  P -- "Aplicar filtros" --> P
  P -- "Clic Reagendar" --> R["Ventana de reagendado"]
  R -- "Guardar cambio" --> P
  P -- "Clic Cancelar + confirmar" --> P
  P -- "Cerrar sesión" --> L
  S["Acceso directo a /admin.html sin sesión"] --> L
```

---

## 4. Matriz de pruebas

URL probada: https://jazzy-hamster-578378.netlify.app · Fecha de ejecución: 28 de noviembre de 2026

| ID | Caso de prueba | Historia | Entrada / acción | Resultado esperado | Resultado obtenido | Estatus | Evidencia |
|----|----------------|----------|------------------|--------------------|--------------------|---------|-----------|
| CP-01 | Agendamiento exitoso | HU-01 | Elegir servicio, fecha futura y horario libre (10:00), llenar datos válidos y clic en "Reservar cita" | Guarda la cita y muestra mensaje de éxito | Cita registrada, mensaje verde de confirmación y registro visible en la base de datos y en el panel | Aprobado | [captura](docs/cp03-horarios.png) |
| CP-02 | Bloqueo de fecha pasada | HU-01 | Escribir a mano una fecha anterior a hoy y enviar | Bloquea el envío y marca el campo en rojo con aviso | Campo en rojo con el aviso "Esa fecha ya pasó. Elige hoy o una fecha futura."; envío bloqueado | Aprobado | [captura](docs/Cp02-fecha-pasada.png) |
| CP-03 | Horarios dentro de la jornada | HU-01 | Abrir la lista de horarios del formulario | Solo ofrece de 08:00 a 17:00 h (jornada de 8:00 a 18:00) | La lista ofrece únicamente de 08:00 a 17:00 | Aprobado | [captura](docs/cp03-horarios.png) |
| CP-04 | Validación en el servidor | HU-01 / HU-07 | Insertar por SQL una cita a las 19:00 y otra con fecha pasada | La base de datos rechaza ambas con mensaje de error | Rechazadas: "El horario debe estar dentro de la jornada laboral (08:00 a 18:00)." y "La fecha seleccionada no es válida: ya pasó." | Aprobado | [hora](docs/cp04-hora.png) · [fecha](docs/cp04-fecha.png) |
| CP-05 | Horario ocupado | HU-01 | Agendar dos citas en la misma fecha y hora | La hora ocupada aparece marcada y deshabilitada | Horario mostrado como "(ocupado)" y no seleccionable | Aprobado | [captura](docs/cp03-horarios.png) |
| CP-06 | Teléfono y correo inválidos | HU-01 | Teléfono de 5 dígitos y correo sin "@" | Muestra avisos en rojo y no envía | Avisos mostrados junto a cada campo; envío bloqueado | Aprobado | - |
| CP-07 | Catálogo público | HU-02 | Abrir el sitio sin iniciar sesión y presionar "Agendar" en un servicio | Muestra los 8 servicios; el formulario abre con el servicio preseleccionado | 8 servicios con duración y precio; servicio preseleccionado en el formulario | Aprobado | - |
| CP-08 | Login del personal | HU-03 | Probar contraseña incorrecta y luego credenciales correctas | Con error muestra aviso; con credenciales correctas entra al panel | Con contraseña incorrecta: "Correo o contraseña incorrectos."; con credenciales correctas abre el panel de la agenda | Aprobado | [captura](docs/cp-08-login-incorrecto.png) |
| CP-09 | Filtros de citas | HU-04 | Filtrar por fecha, por nombre de paciente y por servicio | La lista muestra solo las citas que coinciden | Filtros individuales y combinados funcionando | Aprobado | - |
| CP-10 | Reagendar y cancelar | HU-05 | Reagendar una cita a un horario libre y cancelar otra con confirmación | La cita cambia de fecha/hora; la cancelada pasa a estado "cancelada" | Cambios reflejados en el panel y en la base de datos | Aprobado | - |
| CP-11 | Formulario en una columna | HU-06 | Ajustar el ancho a 767 px en las herramientas de desarrollo | Los campos pasan a una sola columna | A 767 px todos los campos quedan en una sola columna | Aprobado | [captura](docs/cp12-cita-767.png) |
| CP-12 | Sin scroll horizontal | HU-06 | Cargar las tres vistas a 375 px (iPhone SE) | Todo el contenido queda dentro de los límites, sin desplazamiento lateral | Portada, formulario y panel se ven completos, sin desplazamiento horizontal | Aprobado | [inicio](docs/cp12-inicio-375.png) · [cita](docs/cp12-citas-375.png) · [admin](docs/cp12-admin-375.png) |
| CP-13 | Sanitización de entradas (XSS) | HU-07 | Registrar una cita con el nombre `<script>alert(1)</script>` y verla en el panel | El texto se muestra tal cual, sin ejecutarse | El nombre aparece como texto en el panel; no se ejecutó ningún script | Aprobado | [captura](docs/cp13-xss.png) |
| CP-14 | Ruta protegida | HU-07 | Abrir `/admin` en una ventana de incógnito | Solo se ve el login; no se muestra ninguna cita | Sin sesión solo se muestra el formulario de acceso | Aprobado | [captura](docs/cp14-admin-sin-sesion.png) |
| CP-15 | Sitio por HTTPS | HU-08 | Abrir el enlace público desde una ventana nueva sin sesión | Carga con candado HTTPS, sin pedir sesión | Carga con HTTPS y sin pedir ninguna cuenta | Aprobado | [captura](docs/cp14-admin-sin-sesion.png) |

---

## 5. Evidencia de Google Lighthouse

Auditoría ejecutada con Lighthouse 13.5.0 sobre la URL pública: https://jazzy-hamster-578378.netlify.app

| Categoría | Móvil | Escritorio |
|-----------|-------|------------|
| Rendimiento (Performance) | 95 | 99 |
| Accesibilidad (Accessibility) | 100 | 100 |
| Recomendaciones (Best Practices) | 100 | 100 |

### Versión móvil

![Lighthouse móvil](docs/lighthouse-movil.png)

### Versión de escritorio

![Lighthouse escritorio](docs/lighthouse-escritorio.png)