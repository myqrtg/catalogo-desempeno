import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { CurrentUserService } from '../../../../../core/auth/current-user.service';
import { RequestApprovalModalsComponent } from '../../../../../shared/components/request-approval-modals/request-approval-modals.component';
import { SolicitudeFormCardComponent } from '../../../../../shared/components/solicitude-form-card/solicitude-form-card.component';
import { SolicitudeHeaderState } from '../../../../../shared/components/solicitude-header/solicitude-header.component';
import { SolicitudeInfoCardComponent, SolicitudeInfoField } from '../../../../../shared/components/solicitude-info-card/solicitude-info-card.component';
import { SolicitudePageLayoutComponent } from '../../../../../shared/components/solicitude-page-layout/solicitude-page-layout.component';
import { ActionTrackerComponent, ActionTrackerSummary } from '../../../../../shared/ui/action-tracker/action-tracker.component';
import { AlertComponent } from '../../../../../shared/ui/alert/alert.component';
import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { DocumentSummaryCardComponent } from '../../../../../shared/ui/document-summary-card/document-summary-card.component';
import { FlowStatus } from '../../../../../shared/ui/flow-status-tag/flow-status-tag.component';
import { RadioComponent } from '../../../../../shared/ui/radio/radio.component';
import { ReadonlyFieldComponent } from '../../../../../shared/ui/readonly-field/readonly-field.component';
import { SnackbarVariant } from '../../../../../shared/ui/snackbar/snackbar.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { buildProcessBreadcrumbs } from '../../../../../shared/utils/breadcrumbs.util';
import { INDICADORES_DEMO } from '../../../indicadores-desempeno/pages/solicitud/indicadores-demo';
import { CatalogColumn, CatalogRow, CatalogSelectionModalComponent } from '../../../indicadores-desempeno/pages/solicitud/catalog-selection-modal.component';
import { ORGANO_RECTOR, PROCESS_ID, PROCESS_ROUTE, REQUEST_ROUTE } from '../../config/fuentes-datos.rutas';
import {
  DatosFuenteDatos,
  SolicitudFuenteDatos,
  TipoAccionFuente,
  FuenteDatos,
  FuentesDatosStore,
  TIPOS_FUENTE,
  TipoFuente,
  formatoFecha,
  formatoFechaHora,
} from '../../state/fuentes-datos.store';

interface Formulario {
  codigo: string;
  tipo: TipoFuente | '';
  nombre: string;
  vigente: 'SI' | 'NO';
}

const FORMULARIO_VACIO: Formulario = { codigo: '', tipo: '', nombre: '', vigente: 'SI' };
const NOMBRE_MIN = 3;
const NOMBRE_MAX = 200;
/** Pausa entre «Verificado» y «Aceptado»: el procesamiento automático se ve como un paso aparte. */
const PAUSA_PROCESO_MS = 1500;

/**
 * Solicitud del Catálogo de fuentes de datos (prototipo con estado en memoria).
 *
 * Solo el Rol Creador con perfil DCGP-DGPP: registra la Creación o la Modificación, la graba («Elaborado»), puede
 * editarla o eliminarla, y al verificarla el sistema la procesa sola: «Verificado» → «Aceptado» y el catálogo se
 * actualiza. La Modificación permite cambiar el tipo o el nombre, o inactivar la fuente (Estado de vigencia «No»).
 */
@Component({
  selector: 'siaf-fuente-datos-request',
  standalone: true,
  imports: [
    ActionTrackerComponent,
    AlertComponent,
    ButtonComponent,
    CatalogSelectionModalComponent,
    DocumentSummaryCardComponent,
    RadioComponent,
    ReadonlyFieldComponent,
    RequestApprovalModalsComponent,
    SolicitudeFormCardComponent,
    SolicitudeInfoCardComponent,
    SolicitudePageLayoutComponent,
    TextFieldComponent,
    TooltipDirective,
  ],
  template: `
    <div class="min-h-[calc(100vh-56px)] bg-[var(--sys-color-bg-surfaces-surface-lowest)] text-text">
      <siaf-solicitude-page-layout
        [breadcrumbs]="breadcrumbs"
        role="creator"
        [state]="headerState()"
        [heading]="heading"
        [secondaryText]="secondaryText()"
        verifyLabel="Verificar"
        [showReturn]="true"
        [saveDisabled]="!puedeGrabar()"
        [verifyDisabled]="estado() !== 'Elaborado'"
        (returned)="regresar()"
        (canceled)="cancelar()"
        (saved)="modalGrabar.set(true)"
        (edited)="editar()"
        (verified)="modalVerificar.set(true)"
        (deleted)="modalEliminar.set(true)"
      >
        @if (solicitud(); as s) {
          <section class="grid gap-siaf-md lg:grid-cols-[1fr_360px]">
            <siaf-solicitude-info-card [fields]="camposCabecera()" />
            <siaf-document-summary-card [documentNumber]="s.numero" [status]="estadoEtiqueta()" />
          </section>
        } @else {
          <siaf-solicitude-info-card [fields]="camposCabecera()" [captureOpenDate]="true" />
        }

        @if (bloqueo()) {
          <siaf-alert tone="error" [description]="bloqueo()" [showClose]="true" (closed)="bloqueo.set('')" />
        }
        @if (procesando()) {
          <siaf-alert tone="info" description="Solicitud verificada. El sistema está procesando la solicitud aceptada y actualizando el catálogo..." />
        }

        <siaf-solicitude-form-card title="Registro del catálogo">
          @if (editable()) {
            <div card-actions class="flex items-center gap-siaf-sm">
              @if (detalleAceptado()) {
                <siaf-button variant="outline" size="md" icon="edit" (click)="editarDetalle()">Editar</siaf-button>
              } @else {
                <siaf-button variant="outline" size="md" icon="close" (click)="cancelarDetalle()">Cancelar</siaf-button>
                <siaf-button variant="filled" size="md" (click)="aceptarDetalle()">Aceptar</siaf-button>
              }
            </div>
          }

          <h3 class="m-0 text-sm font-bold uppercase text-text">Detalles del catálogo</h3>

          @if (esModificacion()) {
            <div class="flex flex-col gap-siaf-xs">
              <div class="flex min-h-10 items-center justify-between gap-siaf-md">
                <span class="text-sm font-bold text-text">Fuente de datos a modificar <span class="text-[var(--sys-color-text-feedback-danger)]">*</span></span>
                @if (camposEditables()) {
                  <siaf-button variant="accent" size="md" icon="search" [iconOnly]="true" ariaLabel="Buscar fuente de datos" siafTooltip="Buscar" (click)="modalBuscar.set(true)" />
                }
              </div>
              @if (fuenteOriginal(); as u) {
                <div class="flex items-center gap-siaf-md rounded-siaf-md border border-[var(--sys-color-border-states-enabled)] border-l-4 border-l-[var(--sys-color-border-states-active)] px-siaf-lg py-siaf-md">
                  <div class="grid flex-1 grid-cols-4 gap-siaf-md">
                    <readonly-field caption="Código" [value]="u.codigo" />
                    <readonly-field caption="Tipo actual" [value]="u.tipo" />
                    <readonly-field caption="Nombre actual" [value]="u.nombre" />
                    <readonly-field caption="Estado de vigencia actual" [value]="u.vigente ? 'Sí' : 'No'" />
                  </div>
                  @if (camposEditables()) {
                    <siaf-button variant="text" size="sm" icon="close" [iconOnly]="true" ariaLabel="Quitar fuente seleccionada" (click)="quitarFuente()" />
                  }
                </div>
              } @else {
                <div class="flex min-h-[49px] items-center rounded-siaf-md bg-[var(--sys-color-bg-surfaces-surface-low)] px-siaf-md py-siaf-sm">
                  <p class="m-0 text-sm text-[var(--sys-color-text-neutral-medium)]">No se ha seleccionado ninguna opción. Haga clic en el botón para realizar una selección.</p>
                </div>
              }
              @if (intentoAceptar() && !fuenteOriginal()) {
                <p class="m-0 text-xs text-[var(--sys-color-text-feedback-danger)]">Seleccione la fuente de datos que desea modificar.</p>
              }
            </div>
          }

          @if (!esModificacion() || fuenteOriginal()) {
            @if (camposEditables()) {
              <div class="grid gap-x-siaf-xl gap-y-siaf-md md:grid-cols-2">
                <siaf-input
                  label="Código"
                  [required]="true"
                  [disabled]="true"
                  [hint]="esModificacion() ? 'El código no se modifica.' : 'Lo genera el sistema (correlativo) cuando se acepte la solicitud.'"
                  [value]="codigoMostrado()"
                />
                <siaf-input
                  label="Tipo de fuente de datos"
                  type="select"
                  placeholder="Seleccione"
                  [required]="true"
                  [options]="opcionesTipo"
                  [value]="form().tipo"
                  [error]="intentoAceptar() && !form().tipo ? 'Error completar campos. Por favor, complete este campo Tipo de fuente de datos.' : ''"
                  (valueChange)="actualizar('tipo', $any($event))"
                />
                <siaf-input
                  class="md:col-span-2"
                  label="Nombre de la fuente de datos"
                  placeholder="Ej.: Encuesta Nacional de Hogares (ENAHO)"
                  [required]="true"
                  [hint]="'Entre ' + nombreMin + ' y ' + nombreMax + ' caracteres.'"
                  [value]="form().nombre"
                  [error]="intentoAceptar() ? errorNombre() : ''"
                  (valueChange)="actualizar('nombre', $any($event))"
                />
              </div>
            } @else {
              <div class="grid gap-x-siaf-xl gap-y-siaf-md md:grid-cols-2">
                <readonly-field caption="Código" [required]="true" [value]="codigoMostrado() || 'Por asignar'" />
                <readonly-field caption="Tipo de fuente de datos" [required]="true" [value]="form().tipo || '--'" />
                <readonly-field class="md:col-span-2" caption="Nombre de la fuente de datos" [required]="true" [value]="form().nombre || '--'" />
              </div>
            }

            <h3 class="m-0 text-sm font-bold uppercase text-text">Vigencia</h3>
            <div class="grid items-start gap-x-siaf-xl gap-y-siaf-md md:grid-cols-[1fr_1fr_1fr]">
              <siaf-radio-group
                label="Estado"
                name="estado-vigencia"
                [inline]="true"
                [options]="opcionesSiNo"
                [disabled]="!camposEditables() || !esModificacion()"
                [value]="form().vigente"
                (valueChange)="actualizar('vigente', $any($event))"
              />
              <siaf-input label="Fecha desde" trailingIcon="calendar_today" [disabled]="true" [value]="fechaDesde()" [hint]="notaFechaDesde()" />
              <siaf-input label="Fecha hasta" trailingIcon="calendar_today" [disabled]="true" [value]="fechaHasta()" [hint]="notaFechaHasta()" />
            </div>
            @if (alertaUso(); as alerta) {
              <siaf-alert tone="error" [description]="alerta" />
            }
          }
        </siaf-solicitude-form-card>

        @if (solicitud()) {
          <siaf-action-tracker [showSummaryCards]="true" [showTabs]="false" [summaryItems]="trazabilidad()" />
        }
      </siaf-solicitude-page-layout>

      <siaf-catalog-selection-modal
        [open]="modalBuscar()"
        title="Seleccionar fuente de datos"
        [pageSize]="10"
        [columns]="columnasBusqueda"
        [rows]="filasBusqueda()"
        [selectedId]="fuenteId()"
        (accepted)="onFuenteSeleccionada($event)"
        (closed)="modalBuscar.set(false)"
      />

      <siaf-request-approval-modals
        [saveOpen]="modalGrabar()"
        [verifyOpen]="modalVerificar()"
        [deleteOpen]="modalEliminar()"
        [snackbarVariant]="aviso()"
        [snackbarMessage]="avisoTexto()"
        [snackbarOpen]="avisoAbierto()"
        [requestType]="tipoSolicitud()"
        [requestNumber]="solicitud()?.numero ?? ''"
        (saveConfirmed)="confirmarGrabar()"
        (verifyConfirmed)="confirmarVerificar()"
        (deleteConfirmed)="confirmarEliminar()"
        (saveClosed)="modalGrabar.set(false)"
        (verifyClosed)="modalVerificar.set(false)"
        (deleteClosed)="modalEliminar.set(false)"
        (snackbarClosed)="avisoAbierto.set(false)"
      />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuenteDatosRequestComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly currentUser = inject(CurrentUserService);
  private readonly store = inject(FuentesDatosStore);
  private temporizador: ReturnType<typeof setTimeout> | null = null;

  readonly heading = 'Solicitud de fuente de datos';
  readonly breadcrumbs = buildProcessBreadcrumbs(PROCESS_ID, PROCESS_ROUTE, 'Registro');
  readonly nombreMin = NOMBRE_MIN;
  readonly nombreMax = NOMBRE_MAX;
  readonly opcionesTipo = TIPOS_FUENTE.map((t) => ({ label: t, value: t }));
  readonly opcionesSiNo = [
    { label: 'Sí', value: 'SI' },
    { label: 'No', value: 'NO' },
  ];

  // ── Documento ─────────────────────────────────────────────────────
  private readonly solicitudId = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  readonly solicitud = computed<SolicitudFuenteDatos | null>(() => {
    const id = this.solicitudId();
    return id ? this.store.solicitudes().find((s) => s.id === id) ?? null : null;
  });
  readonly tipoAccion = computed<TipoAccionFuente>(() =>
    this.solicitud()?.tipoAccion ?? (this.route.snapshot.queryParamMap.get('actionType') === 'modificacion' ? 'modificacion' : 'creacion'),
  );
  readonly esModificacion = computed(() => this.tipoAccion() === 'modificacion');
  readonly secondaryText = computed(() => (this.esModificacion() ? 'Modificación' : 'Creación'));
  readonly tipoSolicitud = computed(() => (this.esModificacion() ? 'modificación' : 'creación'));
  readonly estado = computed(() => this.solicitud()?.estado ?? 'Nuevo');

  readonly editando = signal(false);
  /** Nuevo, o un Elaborado en edición. */
  readonly editable = computed(() => this.estado() === 'Nuevo' || this.editando());
  /** «Aceptar» de la tarjeta: confirma los datos del registro y habilita «Grabar». */
  readonly detalleAceptado = signal(!!this.solicitud());
  readonly camposEditables = computed(() => this.editable() && !this.detalleAceptado());
  readonly intentoAceptar = signal(false);
  readonly procesando = signal(false);
  readonly bloqueo = signal('');

  readonly headerState = computed<SolicitudeHeaderState>(() => {
    if (this.editando()) return 'edit';
    switch (this.estado()) {
      case 'Elaborado': return 'elaborated';
      case 'Verificado': return 'verified';
      case 'Aceptado': return 'approved';
      case 'Eliminado': return 'deleted';
      default: return 'new';
    }
  });
  readonly estadoEtiqueta = computed(() => this.estado() as FlowStatus);

  readonly camposCabecera = computed<SolicitudeInfoField[]>(() => [
    { label: 'Fecha', value: this.solicitud() ? formatoFechaHora(this.solicitud()!.fechaRegistro) : '' },
    { label: 'Ente rector', value: ORGANO_RECTOR },
  ]);

  // ── Formulario ────────────────────────────────────────────────────
  readonly form = signal<Formulario>(this.formularioDe(this.solicitud()));
  readonly fuenteId = signal<string | null>(this.solicitud()?.fuenteId ?? null);
  readonly fuenteOriginal = computed<FuenteDatos | null>(() => this.store.obtenerRegistro(this.fuenteId()));
  /** Foto de los datos grabados: «Grabar» en edición solo se habilita si algo cambió. */
  private readonly fotoGrabada = signal<string | null>(null);

  /** Código que se muestra: el de la solicitud (asignado por el sistema al aceptar) o el de la fuente que se modifica. */
  readonly codigoMostrado = computed(() => this.solicitud()?.datos.codigo || this.form().codigo);

  readonly errorNombre = computed(() => {
    const nombre = this.form().nombre.trim();
    if (!nombre) return 'Error completar campos. Por favor, complete este campo Nombre de la fuente de datos.';
    if (nombre.length < NOMBRE_MIN || nombre.length > NOMBRE_MAX) return `El nombre debe tener entre ${NOMBRE_MIN} y ${NOMBRE_MAX} caracteres.`;
    if (this.store.nombreDuplicado(nombre, this.fuenteId(), this.solicitudId())) return `Ya existe una fuente de datos vigente con el nombre «${nombre}».`;
    return '';
  });

  /** Indicadores de desempeño vigentes que usan la fuente (datos de ejemplo del indicador). */
  private readonly indicadoresQueUsan = computed(() => {
    const u = this.fuenteOriginal();
    return u ? INDICADORES_DEMO.filter((i) => i.estado === 'SI' && i.fuenteDatos.startsWith(u.nombre)).length : 0;
  });

  /** Regla del prototipo: no se inactiva una fuente que usa un indicador de desempeño vigente. */
  readonly alertaUso = computed(() => {
    const u = this.fuenteOriginal();
    if (!this.esModificacion() || !u || !u.vigente || this.form().vigente !== 'NO' || !this.camposEditables()) return '';
    const n = this.indicadoresQueUsan();
    return n ? `No se puede inactivar: la fuente de datos «${u.nombre}» está asociada a ${n} indicador(es) de desempeño vigente(s).` : '';
  });

  private readonly sinCambios = computed(() => {
    const u = this.fuenteOriginal();
    if (!this.esModificacion() || !u) return false;
    const f = this.form();
    return f.tipo === u.tipo && f.nombre.trim() === u.nombre && (f.vigente === 'SI') === u.vigente;
  });

  readonly puedeGrabar = computed(() =>
    this.editable() && this.detalleAceptado() && (this.fotoGrabada() === null || this.fotoGrabada() !== this.foto()),
  );

  readonly fechaDesde = computed(() => {
    const u = this.fuenteOriginal();
    if (this.esModificacion() && u) return formatoFecha(u.fechaDesde);
    const registro = this.estado() === 'Aceptado' ? this.store.registros().find((r) => r.codigo === this.codigoMostrado()) : null;
    return registro ? formatoFecha(registro.fechaDesde) : '';
  });
  readonly fechaHasta = computed(() => {
    const u = this.fuenteOriginal();
    return this.esModificacion() && u?.fechaHasta ? formatoFecha(u.fechaHasta) : '';
  });
  readonly notaFechaDesde = computed(() => (this.esModificacion() || this.fechaDesde() ? '' : 'Será asignada cuando se acepte la solicitud.'));
  readonly notaFechaHasta = computed(() =>
    this.esModificacion() && this.form().vigente === 'NO' && this.fuenteOriginal()?.vigente ? 'Será la fecha de aceptación de la solicitud.' : '',
  );

  // ── Búsqueda de la fuente a modificar ─────────────────────────────
  readonly modalBuscar = signal(false);
  readonly columnasBusqueda: CatalogColumn[] = [
    { key: 'codigo', label: 'Código', widthClass: 'w-[120px]' },
    { key: 'tipo', label: 'Tipo de fuente', widthClass: 'w-[220px]' },
    { key: 'nombre', label: 'Nombre' },
    { key: 'estado', label: 'Estado de vigencia', widthClass: 'w-[180px]' },
    { key: 'desde', label: 'Fecha desde', widthClass: 'w-[160px]' },
    { key: 'hasta', label: 'Fecha hasta', widthClass: 'w-[160px]' },
  ];
  readonly filasBusqueda = computed<CatalogRow[]>(() =>
    [...this.store.registros()].sort((a, b) => a.codigo.localeCompare(b.codigo)).map((r) => ({
      id: r.id,
      codigo: r.codigo,
      tipo: r.tipo,
      nombre: r.nombre,
      estado: r.vigente ? 'Sí' : 'No',
      desde: formatoFecha(r.fechaDesde),
      hasta: formatoFecha(r.fechaHasta) || '--',
    })),
  );

  // ── Trazabilidad ──────────────────────────────────────────────────
  readonly trazabilidad = computed<ActionTrackerSummary[]>(() => {
    const historial = this.solicitud()?.historial ?? [];
    const hito = (estado: string, label: string): ActionTrackerSummary => {
      const h = [...historial].reverse().find((x) => x.estado === estado);
      return { label, actionBy: h ? h.usuario.toUpperCase() : '', date: h ? formatoFechaHora(h.fecha) : '' };
    };
    return [hito('Elaborado', 'Elaborado por'), hito('Verificado', 'Verificado por'), hito('Aceptado', 'Aceptado por')];
  });

  // ── Modales y avisos ──────────────────────────────────────────────
  readonly modalGrabar = signal(false);
  readonly modalVerificar = signal(false);
  readonly modalEliminar = signal(false);
  readonly aviso = signal<SnackbarVariant>('custom');
  readonly avisoTexto = signal('');
  readonly avisoAbierto = signal(false);

  constructor() {
    const aviso = (history.state as { aviso?: 'elaborado' } | null)?.aviso;
    if (aviso === 'elaborado') {
      // No hay aviso predefinido de «modificación elaborada»: se arma el texto.
      if (this.esModificacion()) this.mostrarAviso('custom', this.textoElaborado());
      else this.mostrarAviso('creation-elaborated');
    }
  }

  ngOnDestroy(): void {
    if (this.temporizador) clearTimeout(this.temporizador);
  }

  // ── Formulario ────────────────────────────────────────────────────
  actualizar<K extends keyof Formulario>(campo: K, valor: Formulario[K]): void {
    this.form.update((f) => ({ ...f, [campo]: valor }));
  }

  onFuenteSeleccionada(id: string): void {
    this.modalBuscar.set(false);
    const enCurso = this.store.solicitudEnCurso(id, this.solicitudId());
    if (enCurso) {
      this.bloqueo.set(`Registro bloqueado: la fuente de datos seleccionada tiene en curso la Solicitud N° ${enCurso.numero}.`);
      return;
    }
    this.bloqueo.set('');
    const u = this.store.obtenerRegistro(id);
    if (!u) return;
    this.fuenteId.set(u.id);
    this.form.set({ codigo: u.codigo, tipo: u.tipo, nombre: u.nombre, vigente: u.vigente ? 'SI' : 'NO' });
  }

  quitarFuente(): void {
    this.fuenteId.set(null);
    this.form.set({ ...FORMULARIO_VACIO });
  }

  /** Aceptar de la tarjeta: valida el registro; si está bien, lo confirma y habilita «Grabar». */
  aceptarDetalle(): void {
    this.intentoAceptar.set(true);
    this.bloqueo.set('');
    if (this.esModificacion() && !this.fuenteOriginal()) return;
    if (!this.form().tipo || this.errorNombre() || this.alertaUso()) return;
    if (this.sinCambios()) {
      this.bloqueo.set('No se registró ningún cambio: modifique el tipo, el nombre o el estado de vigencia de la fuente de datos.');
      return;
    }
    this.detalleAceptado.set(true);
    this.intentoAceptar.set(false);
    this.mostrarAviso('record-done');
  }

  cancelarDetalle(): void {
    this.intentoAceptar.set(false);
    this.bloqueo.set('');
    const s = this.solicitud();
    if (s) {
      // En edición: vuelve a los datos grabados.
      this.restaurar(s);
      this.detalleAceptado.set(true);
      return;
    }
    this.fuenteId.set(null);
    this.form.set({ ...FORMULARIO_VACIO });
  }

  editarDetalle(): void {
    this.detalleAceptado.set(false);
  }

  // ── Cabecera ──────────────────────────────────────────────────────
  regresar(): void {
    void this.router.navigate([PROCESS_ROUTE]);
  }

  /** Cancelar del encabezado: en edición vuelve a lo grabado; si no, regresa a la lista. */
  cancelar(): void {
    const s = this.solicitud();
    if (this.editando() && s) {
      this.editando.set(false);
      this.restaurar(s);
      this.detalleAceptado.set(true);
      this.bloqueo.set('');
      return;
    }
    this.regresar();
  }

  editar(): void {
    this.avisoAbierto.set(false);
    this.editando.set(true);
    this.detalleAceptado.set(true);
    this.fotoGrabada.set(this.foto());
  }

  confirmarGrabar(): void {
    this.modalGrabar.set(false);
    const f = this.form();
    const datos: DatosFuenteDatos = { codigo: f.codigo, tipo: f.tipo as TipoFuente, nombre: f.nombre, vigente: f.vigente === 'SI' };
    const s = this.store.grabar(this.solicitudId(), this.tipoAccion(), datos, this.fuenteId(), this.usuario());
    if (this.solicitudId()) {
      // Edición de un Elaborado: conserva número y estado.
      this.editando.set(false);
      this.fotoGrabada.set(null);
      this.mostrarAviso('changes-saved');
      return;
    }
    void this.router.navigate([REQUEST_ROUTE, s.id], { replaceUrl: true, state: { aviso: 'elaborado' } });
  }

  /** Verificar: «Verificado» y, tras una pausa, el sistema procesa la solicitud aceptada («Aceptado»). */
  confirmarVerificar(): void {
    this.modalVerificar.set(false);
    const id = this.solicitudId();
    if (!id) return;
    this.store.verificar(id, this.usuario());
    this.mostrarAviso(this.esModificacion() ? 'modification-verified' : 'creation-verified');
    this.procesando.set(true);
    this.temporizador = setTimeout(() => {
      this.store.procesarAceptada(id);
      this.procesando.set(false);
      this.mostrarAviso(this.esModificacion() ? 'modification-accepted' : 'creation-accepted');
    }, PAUSA_PROCESO_MS);
  }

  confirmarEliminar(): void {
    this.modalEliminar.set(false);
    const id = this.solicitudId();
    if (!id) return;
    this.store.eliminar(id, this.usuario());
    this.mostrarAviso(this.esModificacion() ? 'modification-deleted' : 'creation-deleted');
  }

  // ── Internos ──────────────────────────────────────────────────────
  private foto(): string {
    return JSON.stringify({ ...this.form(), nombre: this.form().nombre.trim(), fuente: this.fuenteId() });
  }

  private restaurar(s: SolicitudFuenteDatos): void {
    this.form.set(this.formularioDe(s));
    this.fuenteId.set(s.fuenteId);
  }

  private formularioDe(s: SolicitudFuenteDatos | null): Formulario {
    return s ? { codigo: s.datos.codigo, tipo: s.datos.tipo, nombre: s.datos.nombre, vigente: s.datos.vigente ? 'SI' : 'NO' } : { ...FORMULARIO_VACIO };
  }

  private usuario(): string {
    return (this.currentUser.user().name || 'Usuario rol creador').toUpperCase();
  }

  private textoElaborado(): string {
    return `La solicitud de tipo modificación con número ${this.solicitud()?.numero ?? ''} se ha elaborado con éxito.`;
  }

  private mostrarAviso(variante: SnackbarVariant, texto = ''): void {
    this.aviso.set(variante);
    this.avisoTexto.set(texto);
    this.avisoAbierto.set(true);
  }
}
