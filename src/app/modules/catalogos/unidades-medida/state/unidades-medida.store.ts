import { Injectable, computed, signal } from '@angular/core';

/**
 * Estado en memoria del «Catálogo de unidades de medida» (prototipo, sin backend ni persistencia: al recargar la página
 * vuelve a los datos de ejemplo).
 *
 * Flujo del catálogo auxiliar (solo Rol Creador con perfil DCGP-DGPP):
 * Registrar → Elaborado → Eliminar (Eliminado, fin) o Verificar (Verificado) → el sistema procesa la solicitud
 * aceptada → Aceptado y el catálogo se actualiza. No pasa por Evaluador ni Aprobador.
 */

export type EstadoSolicitudUnidad = 'Elaborado' | 'Verificado' | 'Aceptado' | 'Eliminado';
export type TipoAccionUnidad = 'creacion' | 'modificacion';

/** Registro del catálogo (pestaña Registros). Las fechas van como ISO; la pantalla las formatea. */
export interface UnidadMedida {
  id: string;
  codigo: string;
  nombre: string;
  vigente: boolean;
  fechaDesde: string;
  fechaHasta: string | null;
  /** Última solicitud aceptada que creó o modificó el registro. */
  documentoId: string;
}

/** Una versión del registro en su historial: lo que dejó vigente una solicitud aceptada. */
export interface VersionRegistro {
  solicitud: SolicitudUnidadMedida;
  codigo: string;
  nombre: string;
  vigente: boolean;
  fechaDesde: string;
  fechaHasta: string | null;
}

/** Datos que lleva la solicitud. */
export interface DatosUnidadMedida {
  codigo: string;
  nombre: string;
  vigente: boolean;
}

export interface HitoSolicitud {
  estado: EstadoSolicitudUnidad;
  fecha: string;
  usuario: string;
  rol: string;
}

/** Solicitud (pestaña Documentos). */
export interface SolicitudUnidadMedida {
  id: string;
  numero: string;
  tipoAccion: TipoAccionUnidad;
  estado: EstadoSolicitudUnidad;
  fechaRegistro: string;
  creador: string;
  datos: DatosUnidadMedida;
  /** En Modificación: el registro del catálogo que se modifica. */
  unidadId: string | null;
  historial: HitoSolicitud[];
}

const ROL_CREADOR = 'Creador';
const CREADOR_DEMO = 'JUAN DOE PEREZ PEREZ';

/** Semillas: unidades vigentes, una inactivada por Modificación y una solicitud en curso. */
interface Semilla {
  codigo: string;
  nombre: string;
  creada: string;
  inactivada?: string;
}

const SEMILLAS: Semilla[] = [
  { codigo: '001', nombre: 'Porcentaje', creada: '2023-09-10' },
  { codigo: '002', nombre: 'Tasa', creada: '2023-12-15' },
  { codigo: '003', nombre: 'Índice', creada: '2024-01-20' },
  { codigo: '004', nombre: 'Ratio', creada: '2024-06-15', inactivada: '2025-02-10' },
  { codigo: '005', nombre: 'Promedio', creada: '2025-08-31', inactivada: '2025-11-05' },
  { codigo: '006', nombre: 'Proporción', creada: '2025-09-24', inactivada: '2026-03-02' },
];

function iso(dia: string, hora = 9, minuto = 15): string {
  const f = new Date(`${dia}T00:00:00`);
  f.setHours(hora, minuto, 0, 0);
  return f.toISOString();
}

@Injectable({ providedIn: 'root' })
export class UnidadesMedidaStore {
  private secuencia = 0;
  private correlativo = 0;

  private readonly _registros = signal<UnidadMedida[]>([]);
  private readonly _solicitudes = signal<SolicitudUnidadMedida[]>([]);

  readonly registros = this._registros.asReadonly();
  /** Más recientes primero. */
  readonly solicitudes = computed(() => [...this._solicitudes()].sort((a, b) => b.numero.localeCompare(a.numero)));
  /** Lista vigente (Estado de Vigencia «Sí»): la que consume el formulario del indicador (RN-GEN-051). */
  readonly vigentes = computed(() => this._registros().filter((r) => r.vigente).sort((a, b) => a.codigo.localeCompare(b.codigo)));

  constructor() {
    this.sembrar();
  }

  obtener(id: string): SolicitudUnidadMedida | null {
    return this._solicitudes().find((s) => s.id === id) ?? null;
  }

  obtenerRegistro(id: string | null): UnidadMedida | null {
    return id ? this._registros().find((r) => r.id === id) ?? null : null;
  }

  // ── Validaciones del registro ─────────────────────────────────────

  /** Código que tendría la siguiente unidad: correlativo incremental de 3 dígitos (lo asigna el sistema al aceptar). */
  siguienteCodigo(): string {
    const mayor = this._registros().reduce((max, r) => Math.max(max, Number(r.codigo) || 0), 0);
    return String(mayor + 1).padStart(3, '0');
  }

  /** El nombre ya existe en una unidad vigente (sin contar la que se modifica) o en otra solicitud en curso. */
  nombreDuplicado(nombre: string, unidadId: string | null, solicitudId: string | null): boolean {
    const n = this.normalizar(nombre);
    if (!n) return false;
    return this._registros().some((r) => r.vigente && r.id !== unidadId && this.normalizar(r.nombre) === n)
      || this.enCurso().some((s) => s.id !== solicitudId && s.unidadId !== unidadId && this.normalizar(s.datos.nombre) === n);
  }

  /** Otra solicitud en curso (Elaborado o Verificado) sobre el mismo registro. */
  solicitudEnCurso(unidadId: string, solicitudId: string | null): SolicitudUnidadMedida | null {
    return this.enCurso().find((s) => s.unidadId === unidadId && s.id !== solicitudId) ?? null;
  }

  /**
   * Historial del registro: una versión por cada solicitud aceptada (la Creación y sus Modificaciones), de la más
   * reciente a la más antigua. Cada versión trae los datos que dejó vigentes y su periodo: desde la fecha de aceptación
   * hasta el día anterior a la siguiente versión (o, en la última, la Fecha hasta del registro si se inactivó).
   */
  historialRegistro(unidadId: string): VersionRegistro[] {
    const unidad = this.obtenerRegistro(unidadId);
    if (!unidad) return [];
    const aceptadas = this._solicitudes()
      .filter((s) => s.unidadId === unidadId && s.estado === 'Aceptado')
      .map((s) => ({ solicitud: s, aceptada: s.historial.find((h) => h.estado === 'Aceptado')?.fecha ?? s.fechaRegistro }))
      .sort((a, b) => a.aceptada.localeCompare(b.aceptada));

    const versiones = aceptadas.map(({ solicitud, aceptada }, i): VersionRegistro => {
      const siguiente = aceptadas[i + 1];
      let hasta: string | null;
      if (siguiente) {
        const diaAnterior = new Date(siguiente.aceptada);
        diaAnterior.setDate(diaAnterior.getDate() - 1);
        hasta = diaAnterior.toISOString();
      } else {
        hasta = unidad.fechaHasta;
      }
      return { solicitud, codigo: unidad.codigo, nombre: solicitud.datos.nombre, vigente: solicitud.datos.vigente, fechaDesde: aceptada, fechaHasta: hasta };
    });
    return versiones.reverse();
  }

  // ── Acciones del Rol Creador ──────────────────────────────────────

  /** Grabar: crea la solicitud en «Elaborado» (genera el número) o graba la edición conservando número y estado. */
  grabar(solicitudId: string | null, tipoAccion: TipoAccionUnidad, datos: DatosUnidadMedida, unidadId: string | null, creador: string): SolicitudUnidadMedida {
    // En Creación el código queda vacío hasta la aceptación (lo genera el sistema); en Modificación es el de la unidad.
    const limpio: DatosUnidadMedida = { codigo: tipoAccion === 'creacion' ? '' : datos.codigo, nombre: datos.nombre.trim(), vigente: datos.vigente };
    if (solicitudId) {
      this.actualizar(solicitudId, (s) => ({ ...s, datos: limpio, unidadId }));
      return this.obtener(solicitudId)!;
    }
    const ahora = new Date().toISOString();
    const nueva: SolicitudUnidadMedida = {
      id: this.nuevoId('sol'),
      numero: this.siguienteNumero(),
      tipoAccion,
      estado: 'Elaborado',
      fechaRegistro: ahora,
      creador,
      datos: limpio,
      unidadId,
      historial: [{ estado: 'Elaborado', fecha: ahora, usuario: creador, rol: ROL_CREADOR }],
    };
    this._solicitudes.update((lista) => [...lista, nueva]);
    return nueva;
  }

  eliminar(id: string, usuario: string): void {
    this.cambiarEstado(id, 'Eliminado', usuario, ROL_CREADOR);
  }

  verificar(id: string, usuario: string): void {
    this.cambiarEstado(id, 'Verificado', usuario, ROL_CREADOR);
  }

  /**
   * Procesar solicitud aceptada (actividad automática del sistema): la solicitud pasa a «Aceptado» y se actualiza el
   * catálogo. Creación: registro vigente con Fecha desde = fecha de aceptación. Modificación: nuevo nombre y, si cambia
   * la vigencia a «No», Fecha hasta = fecha de aceptación.
   */
  procesarAceptada(id: string): void {
    const s = this.obtener(id);
    if (!s || s.estado !== 'Verificado') return;
    const ahora = new Date().toISOString();
    if (s.tipoAccion === 'creacion') {
      // El sistema genera el código correlativo y lo registra también en la solicitud.
      const codigo = this.siguienteCodigo();
      const unidadId = this.nuevoId('um');
      // La solicitud queda ligada a la unidad que crea: así forma parte del historial del registro.
      this.actualizar(id, (sol) => ({ ...sol, unidadId, datos: { ...sol.datos, codigo } }));
      this._registros.update((lista) => [
        ...lista,
        { id: unidadId, codigo, nombre: s.datos.nombre, vigente: true, fechaDesde: ahora, fechaHasta: null, documentoId: s.id },
      ]);
    } else if (s.unidadId) {
      this._registros.update((lista) => lista.map((r) => {
        if (r.id !== s.unidadId) return r;
        const vigencia = s.datos.vigente === r.vigente
          ? {}
          : s.datos.vigente ? { vigente: true, fechaDesde: ahora, fechaHasta: null } : { vigente: false, fechaHasta: ahora };
        return { ...r, nombre: s.datos.nombre, ...vigencia, documentoId: s.id };
      }));
    }
    // La aceptación la dispara la verificación del Rol Creador: queda a nombre de quien verificó.
    const verificador = [...s.historial].reverse().find((h) => h.estado === 'Verificado');
    this.cambiarEstado(id, 'Aceptado', verificador?.usuario ?? s.creador, ROL_CREADOR);
  }

  // ── Internos ──────────────────────────────────────────────────────

  private enCurso(): SolicitudUnidadMedida[] {
    return this._solicitudes().filter((s) => s.estado === 'Elaborado' || s.estado === 'Verificado');
  }

  private cambiarEstado(id: string, estado: EstadoSolicitudUnidad, usuario: string, rol: string): void {
    const fecha = new Date().toISOString();
    this.actualizar(id, (s) => ({ ...s, estado, historial: [...s.historial, { estado, fecha, usuario, rol }] }));
  }

  private actualizar(id: string, cambio: (s: SolicitudUnidadMedida) => SolicitudUnidadMedida): void {
    this._solicitudes.update((lista) => lista.map((s) => (s.id === id ? cambio(s) : s)));
  }

  private nuevoId(prefijo: string): string {
    this.secuencia += 1;
    return `${prefijo}-${this.secuencia}`;
  }

  private siguienteNumero(): string {
    this.correlativo += 1;
    return String(this.correlativo).padStart(4, '0');
  }

  private normalizar(v: string): string {
    return v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }

  /** Datos de ejemplo: cada unidad nace de una solicitud de Creación aceptada; «Proporción» se inactivó con una Modificación. */
  private sembrar(): void {
    const solicitudes: SolicitudUnidadMedida[] = [];
    const registros: UnidadMedida[] = [];
    const hitos = (dia: string, horaBase: number): HitoSolicitud[] => [
      { estado: 'Elaborado', fecha: iso(dia, horaBase), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
      { estado: 'Verificado', fecha: iso(dia, horaBase + 1), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
      { estado: 'Aceptado', fecha: iso(dia, horaBase + 1, 16), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
    ];

    for (const semilla of SEMILLAS) {
      const creacion: SolicitudUnidadMedida = {
        id: this.nuevoId('sol'),
        numero: this.siguienteNumero(),
        tipoAccion: 'creacion',
        estado: 'Aceptado',
        fechaRegistro: iso(semilla.creada),
        creador: CREADOR_DEMO,
        datos: { codigo: semilla.codigo, nombre: semilla.nombre, vigente: true },
        unidadId: null,
        historial: hitos(semilla.creada, 9),
      };
      solicitudes.push(creacion);
      const unidad: UnidadMedida = {
        id: this.nuevoId('um'),
        codigo: semilla.codigo,
        nombre: semilla.nombre,
        vigente: true,
        fechaDesde: iso(semilla.creada, 10),
        fechaHasta: null,
        documentoId: creacion.id,
      };
      creacion.unidadId = unidad.id;

      if (semilla.inactivada) {
        const modificacion: SolicitudUnidadMedida = {
          id: this.nuevoId('sol'),
          numero: '',
          tipoAccion: 'modificacion',
          estado: 'Aceptado',
          fechaRegistro: iso(semilla.inactivada),
          creador: CREADOR_DEMO,
          datos: { codigo: semilla.codigo, nombre: semilla.nombre, vigente: false },
          unidadId: unidad.id,
          historial: hitos(semilla.inactivada, 9),
        };
        solicitudes.push(modificacion);
        unidad.vigente = false;
        unidad.fechaHasta = iso(semilla.inactivada, 10);
        unidad.documentoId = modificacion.id;
      }
      registros.push(unidad);
    }

    // Una solicitud de Creación grabada y aún sin verificar, para mostrar el flujo en curso.
    solicitudes.push({
      id: this.nuevoId('sol'),
      numero: '',
      tipoAccion: 'creacion',
      estado: 'Elaborado',
      fechaRegistro: iso('2026-11-27'),
      creador: CREADOR_DEMO,
      datos: { codigo: '', nombre: 'Número', vigente: true },
      unidadId: null,
      historial: [{ estado: 'Elaborado', fecha: iso('2026-11-27'), usuario: CREADOR_DEMO, rol: ROL_CREADOR }],
    });

    // Numera por fecha de registro, como lo haría el correlativo real.
    solicitudes.sort((a, b) => a.fechaRegistro.localeCompare(b.fechaRegistro));
    this.correlativo = 0;
    for (const s of solicitudes) s.numero = this.siguienteNumero();

    this._solicitudes.set(solicitudes);
    this._registros.set(registros);
  }
}

/** dd/mm/aaaa (vacío si no hay fecha). */
export function formatoFecha(isoFecha: string | null): string {
  if (!isoFecha) return '';
  const f = new Date(isoFecha);
  const dd = String(f.getDate()).padStart(2, '0');
  const mm = String(f.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${f.getFullYear()}`;
}

/** dd/mm/aaaa hh:mm:ss (vacío si no hay fecha). */
export function formatoFechaHora(isoFecha: string | null): string {
  if (!isoFecha) return '';
  const f = new Date(isoFecha);
  const hh = String(f.getHours()).padStart(2, '0');
  const mi = String(f.getMinutes()).padStart(2, '0');
  const ss = String(f.getSeconds()).padStart(2, '0');
  return `${formatoFecha(isoFecha)} ${hh}:${mi}:${ss}`;
}
