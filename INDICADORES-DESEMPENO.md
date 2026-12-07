# Catálogo de Indicadores de Desempeño — Traspaso

Documento para continuar el trabajo del proceso **Catálogo de Indicadores de Desempeño** en otra
computadora. Resume cómo levantar el proyecto, el estado del flujo, los archivos clave y lo que queda
pendiente. El código vive en el repo; esto es la guía para retomarlo.

- **Repositorio:** https://github.com/myqrtg/catalogo-desempeno.git
- **Rama:** `main`
- **Último hito de indicadores:** `e72bf40` (observar/rechazar del aprobador conserva la trazabilidad)

---

## 1. Continuar en otra computadora

```bash
git clone https://github.com/myqrtg/catalogo-desempeno.git
cd catalogo-desempeno
npm install
npx ng serve            # abre http://localhost:4200
```

Antes de commitear, todo en verde:

```bash
npx ng build --configuration=development
npx ng test --watch=false --browsers=ChromeHeadless
npm run ui-kit:check
npm run icons:check
```

> Es un arquetipo de clase: **solo corre en local, con backend simulado** (no hay backend ni datos
> reales). Comunicación, UI, comentarios y commits en español. Commits `tipo(scope): descripción`.

### Si no ves los cambios en pantalla
El estado se guarda en `localStorage` (clave `taller-siaf-rp:datos`). Al cambiar la forma de los datos
se sube `VERSION` en `src/app/mock/mock-db.ts` (hoy en **6**) para forzar regeneración. También puedes
usar el botón **Reiniciar datos** del login.

---

## 2. Usuarios de demostración

Contraseña común: `Taller2026*`. Se eligen desde el panel del login.

| DNI        | Nombre               | Rol        | Acciones en el proceso                    |
|------------|----------------------|------------|-------------------------------------------|
| `11111111` | Juan Doe Perez Perez | Creador    | Registra y verifica solicitudes           |
| `22222222` | Luis Ramirez Torres  | Evaluador  | Valida, observa o rechaza lo verificado   |
| `44444444` | Maria Gonzales Rojas | Aprobador  | Acepta, observa o rechaza lo validado     |
| `33333333` | Carla Mendoza Ríos   | Doble perfil | Creador + Aprobador (cambio de perfil)  |

> Internamente **Evaluador** y **Aprobador** comparten `rolCodigo: 'APROBADOR'`; se distinguen por el
> `perfilFuncional` (ver `tray-documents-view`). Definición en `src/app/mock/usuarios-demo.ts`.

---

## 3. Flujo del documento (estados)

El documento de solicitud recorre:

```
Nuevo → Elaborado → Verificado → Validado → Aceptado
                         │            │          
                         ├── Observado / Rechazado (Evaluador: revierte verificación)
                         └── Observado / Rechazado (Aprobador: conserva verificación y validación)
```

- **Verificado:** lo deja el **Creador** (verificar y enviar).
- **Validado:** lo deja el **Evaluador** (acción Validar). Es un **estado solo de UI** del proceso de
  indicadores (no existe en el enum del backend simulado). Ver `ESTADO.VALIDADO` en
  `src/app/core/models/documento.model.ts`.
- **Aceptado:** lo deja el **Aprobador** (acción Aceptar, genera la constancia de aceptación).
- **Observado / Rechazado:** respuesta del Evaluador o del Aprobador, con su comentario.

En la **Bandeja → Recibidos**, el Evaluador ve las solicitudes como *Verificado* y el Aprobador ve las
mismas como *Validado* (remapeo de visualización por perfil, en `tray-documents-view`).

---

## 4. Pantallas y flujos implementados

### Rol Creador (DNI 11111111)
- Registro de la solicitud, grabar, **verificar y enviar**.
- Edición y subsanación de solicitud **observada** (modo subsanación en el formulario DETALLE).
- Eliminar solicitud (modal de confirmación + snackbar).

### Rol Evaluador (DNI 22222222)
- **Bandeja → Recibidos:** solicitudes en estado *Verificado*.
- Clic en una fila → pantalla de revisión con botones **Rechazar / Observar / Validar**.
- **Validar:** modal con autocomplete «Comentarios de evaluación» (sugerencia *Se validó la
  información registrada.*) → estado **Validado**, trazabilidad + snackbar.
- **Observar:** modal con autocomplete «Comentario de la observación» (0/200) → estado **Observado**.
- **Rechazar:** modal con autocomplete «Descripción del motivo de rechazo» (0/300) → **Rechazado**.

### Rol Aprobador (DNI 44444444)
- **Bandeja → Recibidos:** las mismas solicitudes mostradas como *Validado*.
- Clic en una fila → pantalla de revisión con botones **Rechazar / Observar / Aceptar** y el
  «Comentario de evaluación» del Evaluador en la pestaña Detalle.
- **Aceptar:** modal «¿Aceptar creación del catálogo de indicadores de desempeño?» con autocomplete
  «Comentario de determinación de la aceptación» (0/1000, sugerencia *La información registrada se
  encuentra correcta.*) → estado **Aceptado**, *Aceptado por: Maria Gonzales Rojas*, snackbar.
- **Observar:** modal «¿Observar solicitud?» con autocomplete (0/300) → **Observado**, **conservando**
  los hitos de Verificado y Validado en la trazabilidad.
- **Rechazar:** modal «¿Rechazar solicitud?» con autocomplete (0/300) → **Rechazado**, también
  conservando la trazabilidad.

> Patrón común de los modales: `siaf-modal variant="custom"` + `siaf-text-autocomplete` (multilínea,
> requerido) + `confirmLabel="Aceptar"` deshabilitado hasta que haya texto.

---

## 5. Archivos clave

### Proceso (módulo)
`src/app/modules/catalogos/indicadores-desempeno/`
- `pages/solicitud/indicador-desempeno-request.component.ts` — **pantalla central**: cabecera, tabla de
  registro, modales (validar/observar/rechazar/aceptar/grabar/verificar/eliminar), trazabilidad,
  snackbars y la máquina de estados (`estado`, `revisionAprobador`, `revisionFinal`, `validado`,
  `observadoAp`, `rechazadoAp`, `aceptadoAp`). Los query params de la ruta deciden el modo:
  `?estado=verificado` (revisión evaluador), `?estado=validado` (revisión aprobador),
  `?estado=observado` (contexto del creador).
- `pages/solicitud/indicador-desempeno-detalle.component.ts/.html` — formulario DETALLE del indicador
  (creación, atributos, año-fin, subsanación).
- `pages/solicitud/indicador-desempeno-detalle-vista.component.ts` — vista de solo lectura.
- `pages/solicitud/text-autocomplete.component.ts` — **campo con autocomplete** (`siaf-text-autocomplete`)
  usado en todos los comentarios (evaluación, observación, rechazo, aceptación).
- `pages/solicitud/catalog-selection-modal.component.ts` — modal de selección (ámbito geográfico, etc.).
- `pages/solicitud/indicadores-demo.ts` — datos de ejemplo de indicadores.
- `config/indicadores-desempeno.rutas.ts` — `PROCESS_ROUTE`, `PROCESS_LABEL`.

### Integración en la app
- `src/app/modules/catalogos/catalogos.routes.ts` — ruta
  `procesos/catalogo-indicadores-desempeno/solicitud`.
- `src/app/shared/utils/process-tree.util.ts` — hoja del menú de procesos
  (`catalogo-indicadores-desempeno`).
- `src/app/layout/tray-documents-view/tray-documents-view.component.ts` — **bandeja**: filas por rol,
  remapeo Verificado→Validado para el Aprobador, clic en fila abre la solicitud, columnas (sin
  «ID Entidad»).
- `src/app/layout/shell/app-shell.component.ts` — armazón; `trayContentOpen` es **signal** para que al
  abrir un documento desde la bandeja se cambie la vista (fix OnPush).

### Núcleo / modelos / mock
- `src/app/core/models/documento.model.ts` — `ESTADO` (incluye `VALIDADO`, solo UI) y
  `ESTADOS_RESPUESTA_APROBADOR`.
- `src/app/shared/ui/snackbar/snackbar.component.ts` — variantes `creation-validated`,
  `creation-accepted`, además de las existentes (observed/rejected/deleted...).
- `src/app/mock/usuarios-demo.ts` — usuarios demo (incluye el Aprobador María).
- `src/app/mock/mock-db.ts` — semillas en `localStorage`, `VERSION = 6`.

---

## 6. Verificación en el navegador (rápida)

1. Entra como **44444444** (Aprobador).
2. **Bandeja → Recibidos** → aparecen 6 solicitudes en estado *Validado*.
3. Clic en una → pantalla de revisión (Rechazar / Observar / Aceptar).
4. Prueba **Aceptar** (comentario + constancia) → *Aceptado*; **Observar** / **Rechazar** → conservan
   Verificado y Validado en la trazabilidad.

Rutas directas útiles (sin pasar por la bandeja):
- `/procesos/catalogo-indicadores-desempeno/solicitud?estado=verificado&numero=0001` (evaluador)
- `/procesos/catalogo-indicadores-desempeno/solicitud?estado=validado&numero=0001` (aprobador)

---

## 7. Pendientes / ideas

- **Rechazar del Aprobador:** el modal (captura adjunta en la conversación) ya funciona; falta validar
  la pantalla resultante del rechazo del aprobador contra el diseño si aparece uno nuevo.
- Menú de la Bandeja del Aprobador aún muestra *Borradores* y *Papelera* (secciones del creador);
  podría filtrarse por rol si se desea.
- La «constancia de aceptación» hoy solo se anuncia en el texto del modal; no se genera un archivo.
- Internacionalizar los nombres mock del diseño (algunas capturas muestran «Marco Mendoza Rojas» en vez
  de «Maria Gonzales Rojas»): es solo el nombre del mock del Figma.

---

## 8. Convenciones del repo (recordatorio)

- Buscar el componente en `/ui-kit` antes de escribir markup. Componentes standalone, `OnPush`,
  `inject()`, estado en `signal()`/`computed()`, `@if`/`@for`.
- Colores con `var(--sys-color-*)` o clases Tailwind conectadas a tokens (nunca hex crudo). Íconos solo
  Material Icons con `siaf-icon` (`npm run icons:check`).
- Botones `siaf-button` (`filled`/`outline`/`text`). Lo destructivo es `filled` con modal de
  confirmación (no hay variante `danger`).
- Commitear/push/PR **solo cuando se pida**.
