import { Injectable, computed, signal } from '@angular/core';

/**
 * Estado en memoria del «Catálogo de fuentes de datos» (prototipo, sin backend ni persistencia: al recargar la página
 * vuelve a los datos de ejemplo).
 *
 * Flujo del catálogo auxiliar (solo Rol Creador con perfil DCGP-DGPP):
 * Registrar → Elaborado → Eliminar (Eliminado, fin) o Verificar (Verificado) → el sistema procesa la solicitud
 * aceptada → Aceptado y el catálogo se actualiza. No pasa por Evaluador ni Aprobador.
 */

export type EstadoSolicitudFuente = 'Elaborado' | 'Verificado' | 'Aceptado' | 'Eliminado';
export type TipoAccionFuente = 'creacion' | 'modificacion';

/** Tipo de fuente de datos (RN-GEN-030): el formulario del indicador filtra las fuentes por este valor (RN-GEN-051). */
export const TIPOS_FUENTE = ['Registros Administrativos', 'INEI', 'Ambos'] as const;
export type TipoFuente = (typeof TIPOS_FUENTE)[number];

/** Registro del catálogo (pestaña Registros). Las fechas van como ISO; la pantalla las formatea. */
export interface FuenteDatos {
  id: string;
  codigo: string;
  tipo: TipoFuente;
  nombre: string;
  vigente: boolean;
  fechaDesde: string;
  fechaHasta: string | null;
  /** Última solicitud aceptada que creó o modificó el registro. */
  documentoId: string;
}

/** Una versión del registro en su historial: lo que dejó vigente una solicitud aceptada. */
export interface VersionRegistro {
  solicitud: SolicitudFuenteDatos;
  codigo: string;
  tipo: TipoFuente;
  nombre: string;
  vigente: boolean;
  fechaDesde: string;
  fechaHasta: string | null;
}

/** Datos que lleva la solicitud. */
export interface DatosFuenteDatos {
  codigo: string;
  tipo: TipoFuente;
  nombre: string;
  vigente: boolean;
}

export interface HitoSolicitud {
  estado: EstadoSolicitudFuente;
  fecha: string;
  usuario: string;
  rol: string;
}

/** Solicitud (pestaña Documentos). */
export interface SolicitudFuenteDatos {
  id: string;
  numero: string;
  tipoAccion: TipoAccionFuente;
  estado: EstadoSolicitudFuente;
  fechaRegistro: string;
  creador: string;
  datos: DatosFuenteDatos;
  /** En Modificación: el registro del catálogo que se modifica. */
  fuenteId: string | null;
  historial: HitoSolicitud[];
}

const ROL_CREADOR = 'Creador';
const CREADOR_DEMO = 'JUAN DOE PEREZ PEREZ';

/** Semillas: fuentes vigentes, una inactivada por Modificación y una solicitud en curso. */
interface Semilla {
  codigo: string;
  tipo: TipoFuente;
  nombre: string;
  creada: string;
  inactivada?: string;
}

const SEMILLAS: Semilla[] = [
  { codigo: '0001', tipo: 'INEI', nombre: 'Encuesta Demográfica y de Salud Familiar (ENDES)', creada: '2023-09-10' },
  { codigo: '0002', tipo: 'INEI', nombre: 'Encuesta Nacional de Programas Presupuestales (ENAPRES)', creada: '2023-12-15' },
  { codigo: '0003', tipo: 'Registros Administrativos', nombre: 'Sistema Integrado Judicial (SIJ)', creada: '2024-01-20' },
  { codigo: '0004', tipo: 'Registros Administrativos', nombre: 'Reporte informático SIPA PEPA - Dirección de Pesca Artesanal', creada: '2024-06-15' },
  { codigo: '0005', tipo: 'Ambos', nombre: 'Sistema de Información HIS - MINSA / Proyecciones de población - INEI', creada: '2025-08-31' },
  { codigo: '0006', tipo: 'INEI', nombre: 'Registro Nacional de Municipalidades (RENAMU) 2019', creada: '2025-09-24', inactivada: '2026-03-02' },
];

function iso(dia: string, hora = 9, minuto = 15): string {
  const f = new Date(`${dia}T00:00:00`);
  f.setHours(hora, minuto, 0, 0);
  return f.toISOString();
}

@Injectable({ providedIn: 'root' })
export class FuentesDatosStore {
  private secuencia = 0;
  private correlativo = 0;

  private readonly _registros = signal<FuenteDatos[]>([]);
  private readonly _solicitudes = signal<SolicitudFuenteDatos[]>([]);

  readonly registros = this._registros.asReadonly();
  /** Más recientes primero. */
  readonly solicitudes = computed(() => [...this._solicitudes()].sort((a, b) => b.numero.localeCompare(a.numero)));
  /** Lista vigente (Estado de Vigencia «Sí»): la que consume el formulario del indicador (RN-GEN-051). */
  readonly vigentes = computed(() => this._registros().filter((r) => r.vigente).sort((a, b) => a.codigo.localeCompare(b.codigo)));

  constructor() {
    this.sembrar();
  }

  obtener(id: string): SolicitudFuenteDatos | null {
    return this._solicitudes().find((s) => s.id === id) ?? null;
  }

  obtenerRegistro(id: string | null): FuenteDatos | null {
    return id ? this._registros().find((r) => r.id === id) ?? null : null;
  }

  // ── Validaciones del registro ─────────────────────────────────────

  /** Código que tendría la siguiente fuente: correlativo incremental de 4 dígitos (lo asigna el sistema al aceptar). */
  siguienteCodigo(): string {
    const mayor = this._registros().reduce((max, r) => Math.max(max, Number(r.codigo) || 0), 0);
    return String(mayor + 1).padStart(4, '0');
  }

  /** El nombre ya existe en una fuente vigente (sin contar la que se modifica) o en otra solicitud en curso. */
  nombreDuplicado(nombre: string, fuenteId: string | null, solicitudId: string | null): boolean {
    const n = this.normalizar(nombre);
    if (!n) return false;
    return this._registros().some((r) => r.vigente && r.id !== fuenteId && this.normalizar(r.nombre) === n)
      || this.enCurso().some((s) => s.id !== solicitudId && s.fuenteId !== fuenteId && this.normalizar(s.datos.nombre) === n);
  }

  /** Otra solicitud en curso (Elaborado o Verificado) sobre el mismo registro. */
  solicitudEnCurso(fuenteId: string, solicitudId: string | null): SolicitudFuenteDatos | null {
    return this.enCurso().find((s) => s.fuenteId === fuenteId && s.id !== solicitudId) ?? null;
  }

  /**
   * Historial del registro: una versión por cada solicitud aceptada (la Creación y sus Modificaciones), de la más
   * reciente a la más antigua. Cada versión trae los datos que dejó vigentes y su periodo: desde la fecha de aceptación
   * hasta el día anterior a la siguiente versión (o, en la última, la Fecha hasta del registro si se inactivó).
   */
  historialRegistro(fuenteId: string): VersionRegistro[] {
    const fuente = this.obtenerRegistro(fuenteId);
    if (!fuente) return [];
    const aceptadas = this._solicitudes()
      .filter((s) => s.fuenteId === fuenteId && s.estado === 'Aceptado')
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
        hasta = fuente.fechaHasta;
      }
      return { solicitud, codigo: fuente.codigo, tipo: solicitud.datos.tipo, nombre: solicitud.datos.nombre, vigente: solicitud.datos.vigente, fechaDesde: aceptada, fechaHasta: hasta };
    });
    return versiones.reverse();
  }

  // ── Acciones del Rol Creador ──────────────────────────────────────

  /** Grabar: crea la solicitud en «Elaborado» (genera el número) o graba la edición conservando número y estado. */
  grabar(solicitudId: string | null, tipoAccion: TipoAccionFuente, datos: DatosFuenteDatos, fuenteId: string | null, creador: string): SolicitudFuenteDatos {
    // En Creación el código queda vacío hasta la aceptación (lo genera el sistema); en Modificación es el de la fuente.
    const limpio: DatosFuenteDatos = { codigo: tipoAccion === 'creacion' ? '' : datos.codigo, tipo: datos.tipo, nombre: datos.nombre.trim(), vigente: datos.vigente };
    if (solicitudId) {
      this.actualizar(solicitudId, (s) => ({ ...s, datos: limpio, fuenteId }));
      return this.obtener(solicitudId)!;
    }
    const ahora = new Date().toISOString();
    const nueva: SolicitudFuenteDatos = {
      id: this.nuevoId('sol'),
      numero: this.siguienteNumero(),
      tipoAccion,
      estado: 'Elaborado',
      fechaRegistro: ahora,
      creador,
      datos: limpio,
      fuenteId,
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
   * catálogo. Creación: registro vigente con Fecha desde = fecha de aceptación. Modificación: nuevo tipo y nombre y, si cambia
   * la vigencia a «No», Fecha hasta = fecha de aceptación.
   */
  procesarAceptada(id: string): void {
    const s = this.obtener(id);
    if (!s || s.estado !== 'Verificado') return;
    const ahora = new Date().toISOString();
    if (s.tipoAccion === 'creacion') {
      // El sistema genera el código correlativo y lo registra también en la solicitud.
      const codigo = this.siguienteCodigo();
      const fuenteId = this.nuevoId('fd');
      // La solicitud queda ligada a la fuente que crea: así forma parte del historial del registro.
      this.actualizar(id, (sol) => ({ ...sol, fuenteId, datos: { ...sol.datos, codigo } }));
      this._registros.update((lista) => [
        ...lista,
        { id: fuenteId, codigo, tipo: s.datos.tipo, nombre: s.datos.nombre, vigente: true, fechaDesde: ahora, fechaHasta: null, documentoId: s.id },
      ]);
    } else if (s.fuenteId) {
      this._registros.update((lista) => lista.map((r) => {
        if (r.id !== s.fuenteId) return r;
        const vigencia = s.datos.vigente === r.vigente
          ? {}
          : s.datos.vigente ? { vigente: true, fechaDesde: ahora, fechaHasta: null } : { vigente: false, fechaHasta: ahora };
        return { ...r, tipo: s.datos.tipo, nombre: s.datos.nombre, ...vigencia, documentoId: s.id };
      }));
    }
    // La aceptación la dispara la verificación del Rol Creador: queda a nombre de quien verificó.
    const verificador = [...s.historial].reverse().find((h) => h.estado === 'Verificado');
    this.cambiarEstado(id, 'Aceptado', verificador?.usuario ?? s.creador, ROL_CREADOR);
  }

  // ── Internos ──────────────────────────────────────────────────────

  private enCurso(): SolicitudFuenteDatos[] {
    return this._solicitudes().filter((s) => s.estado === 'Elaborado' || s.estado === 'Verificado');
  }

  private cambiarEstado(id: string, estado: EstadoSolicitudFuente, usuario: string, rol: string): void {
    const fecha = new Date().toISOString();
    this.actualizar(id, (s) => ({ ...s, estado, historial: [...s.historial, { estado, fecha, usuario, rol }] }));
  }

  private actualizar(id: string, cambio: (s: SolicitudFuenteDatos) => SolicitudFuenteDatos): void {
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

  /** Datos de ejemplo: cada fuente nace de una solicitud de Creación aceptada; «RENAMU 2019» se inactivó con una Modificación. */
  private sembrar(): void {
    const solicitudes: SolicitudFuenteDatos[] = [];
    const registros: FuenteDatos[] = [];
    const hitos = (dia: string, horaBase: number): HitoSolicitud[] => [
      { estado: 'Elaborado', fecha: iso(dia, horaBase), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
      { estado: 'Verificado', fecha: iso(dia, horaBase + 1), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
      { estado: 'Aceptado', fecha: iso(dia, horaBase + 1, 16), usuario: CREADOR_DEMO, rol: ROL_CREADOR },
    ];

    for (const semilla of SEMILLAS) {
      const creacion: SolicitudFuenteDatos = {
        id: this.nuevoId('sol'),
        numero: this.siguienteNumero(),
        tipoAccion: 'creacion',
        estado: 'Aceptado',
        fechaRegistro: iso(semilla.creada),
        creador: CREADOR_DEMO,
        datos: { codigo: semilla.codigo, tipo: semilla.tipo, nombre: semilla.nombre, vigente: true },
        fuenteId: null,
        historial: hitos(semilla.creada, 9),
      };
      solicitudes.push(creacion);
      const fuente: FuenteDatos = {
        id: this.nuevoId('fd'),
        codigo: semilla.codigo,
        tipo: semilla.tipo,
        nombre: semilla.nombre,
        vigente: true,
        fechaDesde: iso(semilla.creada, 10),
        fechaHasta: null,
        documentoId: creacion.id,
      };
      creacion.fuenteId = fuente.id;

      if (semilla.inactivada) {
        const modificacion: SolicitudFuenteDatos = {
          id: this.nuevoId('sol'),
          numero: '',
          tipoAccion: 'modificacion',
          estado: 'Aceptado',
          fechaRegistro: iso(semilla.inactivada),
          creador: CREADOR_DEMO,
          datos: { codigo: semilla.codigo, tipo: semilla.tipo, nombre: semilla.nombre, vigente: false },
          fuenteId: fuente.id,
          historial: hitos(semilla.inactivada, 9),
        };
        solicitudes.push(modificacion);
        fuente.vigente = false;
        fuente.fechaHasta = iso(semilla.inactivada, 10);
        fuente.documentoId = modificacion.id;
      }
      registros.push(fuente);
    }

    // Una solicitud de Creación grabada y aún sin verificar, para mostrar el flujo en curso.
    solicitudes.push({
      id: this.nuevoId('sol'),
      numero: '',
      tipoAccion: 'creacion',
      estado: 'Elaborado',
      fechaRegistro: iso('2026-11-27'),
      creador: CREADOR_DEMO,
      datos: { codigo: '', tipo: 'Registros Administrativos', nombre: 'Sistema de Información para la Gestión de Residuos Sólidos (SIGERSOL)', vigente: true },
      fuenteId: null,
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
