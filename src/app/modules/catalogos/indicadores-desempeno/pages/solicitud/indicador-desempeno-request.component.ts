import { ChangeDetectionStrategy, ChangeDetectorRef, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { SolicitudeFormCardComponent } from '../../../../../shared/components/solicitude-form-card/solicitude-form-card.component';
import { SolicitudeInfoCardComponent, SolicitudeInfoField } from '../../../../../shared/components/solicitude-info-card/solicitude-info-card.component';
import { SolicitudePageLayoutComponent } from '../../../../../shared/components/solicitude-page-layout/solicitude-page-layout.component';
import { BreadcrumbItem } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ActionTrackerComponent, ActionTrackerSummary } from '../../../../../shared/ui/action-tracker/action-tracker.component';
import { DetailHistoryTabsComponent } from '../../../../../shared/components/detail-history-tabs/detail-history-tabs.component';
import { AlertComponent } from '../../../../../shared/ui/alert/alert.component';
import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { DocumentSummaryCardComponent } from '../../../../../shared/ui/document-summary-card/document-summary-card.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import { FlowStatus } from '../../../../../shared/ui/flow-status-tag/flow-status-tag.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import { SnackbarComponent } from '../../../../../shared/ui/snackbar/snackbar.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { NOMBRE_DOCUMENTO, ORGANO_RECTOR, PROCESS_LABEL, PROCESS_ROUTE } from '../../config/indicadores-desempeno.rutas';
import { IndicadorDesempenoDetalleComponent, IndicadorDetalleResumen } from './indicador-desempeno-detalle.component';
import { IndicadorDesempenoDetalleVistaComponent } from './indicador-desempeno-detalle-vista.component';
import { TextAutocompleteComponent } from './text-autocomplete.component';
import { CatalogColumn, CatalogRow, CatalogSelectionModalComponent } from './catalog-selection-modal.component';
import { INDICADORES_DEMO, IndicadorDemo } from './indicadores-demo';

/** Registro de indicador ya agregado a la solicitud (fila de la tabla). */
interface IndicadorRegistrado extends IndicadorDetalleResumen {
  id: number;
}

/**
 * Solicitud de indicadores de desempeño (estado «Nuevo»): la pantalla que abre «Crear documento» al aceptar.
 *
 * La tarjeta «Registro de indicador de desempeño» alterna entre: estado vacío, la tabla de registros agregados, y el
 * formulario DETALLE (al pulsar «+»). Al aceptar un registro, este pasa a la tabla y se habilita «Grabar».
 */
@Component({
  selector: 'siaf-indicador-desempeno-request',
  standalone: true,
  imports: [
    SolicitudePageLayoutComponent,
    SolicitudeInfoCardComponent,
    SolicitudeFormCardComponent,
    PaginationComponent,
    ActionTrackerComponent,
    DetailHistoryTabsComponent,
    DocumentSummaryCardComponent,
    AlertComponent,
    ButtonComponent,
    IconComponent,
    ModalComponent,
    TextFieldComponent,
    TextAutocompleteComponent,
    CatalogSelectionModalComponent,
    SnackbarComponent,
    TooltipDirective,
    IndicadorDesempenoDetalleComponent,
    IndicadorDesempenoDetalleVistaComponent,
  ],
  template: `
    @if (detalleVisto(); as indicador) {
      <siaf-indicador-desempeno-detalle-vista [indicador]="indicador" (back)="detalleVisto.set(null)" />
    } @else {
    <div class="min-h-[calc(100vh-56px)] bg-[var(--sys-color-bg-surfaces-surface-lowest)] text-text">
      <siaf-solicitude-page-layout
        [breadcrumbs]="breadcrumbs"
        [role]="revisionAprobador() ? 'approver' : 'creator'"
        [state]="headerState()"
        [showTag]="!revisionAprobador()"
        [heading]="heading"
        [secondaryText]="secondaryText()"
        verifyLabel="Verificar y enviar"
        [showReturn]="true"
        [saveDisabled]="esModificacion() ? !modCambiosGuardados() : (mostrandoForm() || registros().length === 0)"
        [verifyDisabled]="verificarDeshabilitado()"
        [customActions]="edicion() || subsanado() || editandoObservado() || revisionAprobador()"
        (returned)="regresar()"
        (canceled)="onCancelarLayout()"
        (saved)="modalGrabar.set(true)"
        (edited)="editar()"
        (verified)="intentarVerificar()"
        (deleted)="modalEliminarObservado.set(true)"
      >
        @if (editandoObservado()) {
          <div actions class="flex flex-wrap items-center justify-end gap-siaf-sm">
            <siaf-button variant="secondary" size="md" icon="close" (click)="cancelarEdicionObservado()">Cancelar</siaf-button>
            <siaf-button variant="secondary" size="md" icon="save" [disabled]="!detalleHabilitado()" (click)="aceptarEdicionObservado()">Grabar</siaf-button>
            <siaf-button size="md" icon="task_alt" [disabled]="true">Verificar y enviar</siaf-button>
          </div>
        } @else if (edicion() || subsanado()) {
          <div actions class="flex flex-wrap items-center justify-end gap-siaf-sm">
            <siaf-button variant="secondary" size="md" icon="close" (click)="onCancelarLayout()">Cancelar</siaf-button>
            <siaf-button variant="secondary" size="md" icon="save" [disabled]="!subsanado()" (click)="modalGrabar.set(true)">Grabar</siaf-button>
            <siaf-button size="md" icon="task_alt" [disabled]="true">Verificar y enviar</siaf-button>
          </div>
        } @else if (revisionFinal() && !aceptadoAp() && !observadoAp() && !rechazadoAp()) {
          <div actions class="flex flex-wrap items-center justify-end gap-siaf-sm">
            <siaf-button variant="secondary" size="md" icon="content_paste_off" (click)="modalRechazarAp.set(true)">Rechazar</siaf-button>
            <siaf-button variant="secondary" size="md" icon="assignment_late" (click)="modalObservarAp.set(true)">Observar</siaf-button>
            <siaf-button variant="accent" size="md" icon="task_alt" (click)="modalAceptarAp.set(true)">Aceptar</siaf-button>
          </div>
        } @else if (revisionAprobador() && !revisionFinal() && !validado() && !observadoAp() && !rechazadoAp()) {
          <div actions class="flex flex-wrap items-center justify-end gap-siaf-sm">
            <siaf-button variant="secondary" size="md" icon="content_paste_off" (click)="modalRechazarAp.set(true)">Rechazar</siaf-button>
            <siaf-button variant="secondary" size="md" icon="assignment_late" (click)="modalObservarAp.set(true)">Observar</siaf-button>
            <siaf-button variant="accent" size="md" icon="task_alt" (click)="modalValidar.set(true)">Validar</siaf-button>
          </div>
        }
        @if (grabado()) {
          <section class="grid gap-siaf-md lg:grid-cols-[1fr_360px]">
            <siaf-solicitude-info-card [fields]="camposCabecera" [captureOpenDate]="true" />
            <siaf-document-summary-card [documentNumber]="numeroDocumento()" [status]="estadoDocumento()" />
          </section>
        } @else {
          <siaf-solicitude-info-card [fields]="camposCabecera" [captureOpenDate]="true" />
        }

        @if (alertaAE27()) {
          <siaf-alert
            tone="error"
            description="El Indicador de Desempeño debe estar vigente en Programación o en Gestión."
            [showClose]="true"
            (closed)="alertaAE27.set(false)"
          />
        }

        @if (revisionAprobador()) {
          <siaf-solicitude-form-card title="Registro de indicador de desempeño">
            <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
              <table class="w-full min-w-[720px] border-collapse text-sm">
                <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                  <tr>
                    <th class="w-[150px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Código indicador</th>
                    <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Nombre indicador</th>
                    <th class="w-[190px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Ámbito de control</th>
                    <th class="w-[210px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Dimensión de desempeño</th>
                  </tr>
                </thead>
                <tbody class="text-text uppercase">
                  @for (registro of registros(); track registro.id) {
                    <tr class="border-b border-[var(--sys-color-divider-default)]">
                      <td class="px-siaf-md py-siaf-sm">{{ registro.codigo }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.nombre }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.nivelMedicion }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.dimension }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <siaf-pagination
              position="Bottom"
              [rowPage]="true"
              [rowsPerPage]="25"
              [page]="1"
              [totalPages]="1"
              [pageSize]="registros().length"
              [totalItems]="registros().length"
            />
          </siaf-solicitude-form-card>

          @if (observadoAp()) {
            <siaf-detail-history-tabs [comentario]="comentarioObservacionApObj()" [entries]="historialObservacionAp()" />
          } @else if (rechazadoAp()) {
            <siaf-detail-history-tabs [comentario]="comentarioRechazoApObj()" [entries]="historialRechazoAp()" />
          } @else if (validado() || revisionFinal()) {
            <siaf-detail-history-tabs [comentario]="comentarioEvaluacion()" [entries]="historialEvaluacion()" />
          }
        } @else if (desdeObservado() && editandoObservado()) {
          <siaf-solicitude-form-card title="Registro de indicador de desempeño">
            <div card-actions class="flex items-center gap-siaf-sm">
              <siaf-button variant="secondary" size="md" (click)="cancelarEdicionObservado()">Cancelar</siaf-button>
              <siaf-button variant="accent" size="md" [disabled]="!detalleHabilitado()" (click)="aceptarEdicionObservado()">Aceptar</siaf-button>
            </div>
            <siaf-indicador-desempeno-detalle [prefill]="indicadorObservadoDemo" [modo]="'subsanacion'" (habilitadoChange)="detalleHabilitado.set($event)" (canceled)="cancelarEdicionObservado()" (saved)="aceptarEdicionObservado()" />
          </siaf-solicitude-form-card>
        } @else if (desdeObservado()) {
          <siaf-solicitude-form-card title="Registro de indicador de desempeño">
            @if (edicion()) {
              <div card-actions class="flex items-center gap-siaf-sm">
                <siaf-button variant="accent" size="md" icon="add" [iconOnly]="true" [disabled]="true" ariaLabel="Añadir" siafTooltip="Añadir" />
              </div>
            }
            @if (edicion()) {
              <div class="flex items-center gap-siaf-md">
                <siaf-input class="block w-full" label="Buscar" trailingIcon="search" />
                <siaf-button variant="text" size="md" icon="filter_list" [iconOnly]="true" ariaLabel="Filtros" />
                <siaf-button variant="text" size="md" icon="more_vert" [iconOnly]="true" ariaLabel="Más opciones" />
              </div>
              <div class="flex items-center gap-siaf-sm pl-px">
                <span class="flex w-12 justify-center"><input type="checkbox" class="size-5" [checked]="obsFilaSeleccionada()" (change)="obsFilaSeleccionada.set($any($event.target).checked)" aria-label="Seleccionar todos los registros" /></span>
                @if (obsFilaSeleccionada()) {
                  <siaf-button variant="text" size="md" icon="edit" [iconOnly]="true" ariaLabel="Editar" siafTooltip="Editar" (click)="editarIndicadorObservado()" />
                  <siaf-button variant="text" size="md" icon="delete" [iconOnly]="true" ariaLabel="Eliminar" siafTooltip="Eliminar" (click)="modalEliminarObservado.set(true)" />
                }
              </div>
            }
            <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
              <table class="w-full min-w-[2320px] border-collapse text-sm">
                <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                  <tr>
                    <th class="w-12 border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm" rowspan="2"><input type="checkbox" class="size-5" aria-label="Seleccionar todos" /></th>
                    <th class="w-[140px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Código indicador</th>
                    <th class="w-[240px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Nombre indicador</th>
                    <th class="w-[160px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Ámbito de control</th>
                    <th class="w-[190px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Dimensión de desempeño</th>
                    <th class="w-[320px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Programa presupuestal</th>
                    <th class="w-[320px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Producto</th>
                    <th class="border-x border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-xs text-center" colspan="3">Vigencia en procesos</th>
                    <th class="w-[170px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Año de inicio de medición</th>
                    <th class="w-[170px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Año de fin de medición</th>
                    <th class="border-x border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-xs text-center" colspan="3">Vigencia</th>
                  </tr>
                  <tr>
                    <th class="w-[56px] border-b border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">P</th>
                    <th class="w-[56px] border-b border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">G</th>
                    <th class="w-[56px] border-b border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">E</th>
                    <th class="w-[90px] border-b border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">Estado</th>
                    <th class="w-[130px] border-b border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-left">Fecha desde</th>
                    <th class="w-[130px] border-b border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-left">Fecha hasta</th>
                  </tr>
                </thead>
                <tbody class="text-text uppercase">
                  @for (registro of registros(); track registro.id) {
                    <tr class="border-b border-[var(--sys-color-divider-default)]">
                      <td class="px-siaf-md py-siaf-sm text-center"><input type="checkbox" class="size-5" [checked]="obsFilaSeleccionada()" (change)="obsFilaSeleccionada.set($any($event.target).checked)" [attr.aria-label]="'Seleccionar ' + registro.nombre" /></td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.codigo }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.nombre }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.nivelMedicion }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.dimension }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.programa }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.producto || '—' }}</td>
                      <td class="border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.programacion }}</td>
                      <td class="px-siaf-sm py-siaf-sm text-center">{{ registro.gestion }}</td>
                      <td class="border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.evaluacion }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.anioInicio }}</td>
                      <td class="px-siaf-md py-siaf-sm">{{ registro.anioFin }}</td>
                      <td class="border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.estado }}</td>
                      <td class="px-siaf-sm py-siaf-sm">{{ registro.fechaDesde }}</td>
                      <td class="border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm">{{ registro.fechaHasta }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <siaf-pagination
              position="Bottom"
              [rowPage]="true"
              [rowsPerPage]="25"
              [page]="1"
              [totalPages]="1"
              [pageSize]="registros().length"
              [totalItems]="registros().length"
            />
          </siaf-solicitude-form-card>

          <siaf-detail-history-tabs [comentario]="comentarioObservacion" [entries]="historialObservacion" />
        } @else if (esModificacion()) {
          <siaf-solicitude-form-card title="Tipo de modificación">
            <siaf-input
              class="block md:max-w-[360px]"
              type="select"
              placeholder="Tipo de modificación"
              [disabled]="grabado() || indicadoresModificar().length > 0"
              [options]="opcTipoModificacion"
              [value]="tipoModificacion()"
              (valueChange)="tipoModificacion.set($any($event))"
            />
          </siaf-solicitude-form-card>

          @if (tipoModificacion()) {
            <siaf-solicitude-form-card title="Modificación de indicador de desempeño">
              @if (editandoIndicador()) {
                <div card-actions class="flex items-center gap-siaf-sm">
                  <siaf-button variant="secondary" size="md" (click)="cancelarEdicionMod()">Cancelar</siaf-button>
                  <siaf-button variant="accent" size="md" [disabled]="!detalleHabilitado()" (click)="aceptarEdicionMod()">Aceptar</siaf-button>
                </div>
              } @else {
                <div card-actions class="flex items-center gap-siaf-sm">
                  <siaf-button variant="accent" size="md" icon="search" [iconOnly]="true" [disabled]="indicadoresModificar().length > 0" ariaLabel="Buscar" siafTooltip="Buscar" (click)="modalBuscarIndicador.set(true)" />
                </div>
              }

              @if (editandoIndicador()) {
                <siaf-indicador-desempeno-detalle [prefill]="editandoIndicador()" [modo]="tipoModificacion() === 'anio-fin' ? 'anio-fin' : 'atributos'" (habilitadoChange)="detalleHabilitado.set($event)" (canceled)="cancelarEdicionMod()" (saved)="aceptarEdicionMod()" />
              } @else if (indicadoresModificar().length) {
                <div class="flex flex-col gap-siaf-md">
                  <!-- Buscador de la tabla + filtro y más opciones. -->
                  <div class="flex items-center gap-siaf-md">
                    <siaf-input class="block w-full" label="Buscar" trailingIcon="search" [value]="busquedaMod()" (valueChange)="busquedaMod.set($any($event))" />
                    <siaf-button variant="text" size="md" icon="filter_list" [iconOnly]="true" ariaLabel="Filtros" />
                    <siaf-button variant="text" size="md" icon="more_vert" [iconOnly]="true" ariaLabel="Más opciones" />
                  </div>

                  <div class="flex items-center gap-siaf-sm pl-[17px]">
                    <input type="checkbox" class="size-5" [checked]="todosModSeleccionados()" (change)="alternarTodosMod($any($event.target).checked)" aria-label="Seleccionar todos los indicadores" />
                    @if (modSeleccionados().size > 0 && !grabado()) {
                          <siaf-button variant="text" size="md" icon="edit" [iconOnly]="true" ariaLabel="Editar" siafTooltip="Editar" (click)="editarSeleccionadoMod()" />
                      <siaf-button variant="text" size="md" icon="delete" [iconOnly]="true" ariaLabel="Eliminar" siafTooltip="Eliminar" (click)="eliminarSeleccionadosMod()" />
                    }
                  </div>

                  <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
                    <table class="w-full min-w-[760px] border-collapse text-sm">
                      <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                        <tr>
                          <th class="w-20 border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm"></th>
                          <th class="w-[140px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Código indicador</th>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Nombre indicador</th>
                          <th class="w-[180px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Ámbito de control</th>
                          <th class="w-[200px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Dimensión de desempeño</th>
                        </tr>
                      </thead>
                      <tbody class="text-text uppercase">
                        @for (ind of indicadoresModificarFiltrados(); track ind.codigo) {
                          <tr class="border-b border-[var(--sys-color-divider-default)]">
                            <td class="px-siaf-md py-siaf-sm">
                              <div class="flex items-center gap-siaf-sm">
                                <input type="checkbox" class="size-5" [checked]="modSeleccionados().has(ind.codigo)" (change)="alternarUnoMod(ind.codigo, $any($event.target).checked)" [attr.aria-label]="'Seleccionar ' + ind.nombre" />
                                <siaf-icon name="segment" [size]="20" class="text-[var(--sys-color-text-neutral-medium)]" aria-hidden="true" />
                              </div>
                            </td>
                            <td class="px-siaf-md py-siaf-sm font-bold">{{ ind.codigo }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ ind.nombre }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ ind.nivelMedicion }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ dimensionLabelDe(ind) }}</td>
                          </tr>
                        } @empty {
                          <tr><td colspan="5" class="px-siaf-md py-siaf-lg text-center text-[var(--sys-color-text-neutral-medium)]">No se encontraron resultados.</td></tr>
                        }
                      </tbody>
                    </table>
                  </div>

                  <siaf-pagination
                    position="Bottom"
                    [rowPage]="true"
                    [rowsPerPage]="25"
                    [page]="1"
                    [totalPages]="1"
                    [pageSize]="indicadoresModificarFiltrados().length"
                    [totalItems]="indicadoresModificarFiltrados().length"
                  />
                </div>
              } @else {
                <div class="flex min-h-[49px] items-center rounded-siaf-md bg-[var(--sys-color-bg-surfaces-surface-low)] px-siaf-md py-siaf-sm">
                  <p class="m-0 text-sm text-[var(--sys-color-text-neutral-medium)]">
                    No se ha seleccionado ninguna opción. Haga clic en el botón para realizar una selección.
                  </p>
                </div>
              }
            </siaf-solicitude-form-card>
          }
        } @else {
        <siaf-solicitude-form-card title="Registro de indicador de desempeño">
          <div card-actions class="flex items-center gap-siaf-sm">
            @if (mostrandoForm()) {
              <siaf-button variant="secondary" size="md" (click)="cancelarForm()">Cancelar</siaf-button>
              <siaf-button variant="accent" size="md" [disabled]="!detalleHabilitado()" (click)="detalle()?.aceptar()">Aceptar</siaf-button>
            } @else {
              <siaf-button variant="accent" size="md" icon="add" [iconOnly]="true" [disabled]="registros().length > 0" ariaLabel="Añadir" siafTooltip="Añadir" (click)="abrirForm()" />
            }
          </div>

          @if (mostrandoForm()) {
            <siaf-indicador-desempeno-detalle [prefillResumen]="registroEnEdicion()" (habilitadoChange)="detalleHabilitado.set($event)" (saved)="onRegistroGuardado($event)" (vigenciaInvalida)="alertaAE27.set(true)" (canceled)="cancelarForm()" />
          } @else if (registros().length) {
            <div class="flex flex-col gap-siaf-md">
              <!-- Casilla «seleccionar todos» primero, luego las acciones de la selección (Figma CT39). -->
              <div class="flex min-h-[40px] items-center gap-siaf-sm pl-px">
                <span class="flex w-12 justify-center"><input type="checkbox" class="size-5" [checked]="todosSeleccionados()" (change)="alternarTodos($any($event.target).checked)" aria-label="Seleccionar todos los registros" /></span>
                @if (seleccionados().size > 0) {
                  <siaf-button variant="text" size="md" icon="edit" [iconOnly]="true" ariaLabel="Editar" siafTooltip="Editar" (click)="editarSeleccionado()" />
                  <siaf-button variant="text" size="md" icon="delete" [iconOnly]="true" ariaLabel="Eliminar" siafTooltip="Eliminar" (click)="modalEliminar.set(true)" />
                  <siaf-button variant="text" size="md" icon="more_vert" [iconOnly]="true" ariaLabel="Más opciones" siafTooltip="Más opciones" />
                }
              </div>
              <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
                <table class="w-full min-w-[2320px] border-collapse text-sm">
                  <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                    <tr>
                      <th class="w-12 border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm" rowspan="2"></th>
                      <th class="w-[140px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Código indicador</th>
                      <th class="w-[240px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Nombre indicador</th>
                      <th class="w-[160px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Ámbito de control</th>
                      <th class="w-[190px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Dimensión de desempeño</th>
                      <th class="w-[320px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Programa presupuestal</th>
                      <th class="w-[320px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Producto</th>
                      <th class="border-x border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-xs text-center" colspan="3">Vigencia en procesos</th>
                      <th class="w-[170px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Año de inicio de medición</th>
                      <th class="w-[170px] border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left" rowspan="2">Año de fin de medición</th>
                      <th class="border-x border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-xs text-center" colspan="3">Vigencia</th>
                    </tr>
                    <tr>
                      <th class="w-[56px] border-b border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">P</th>
                      <th class="w-[56px] border-b border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">G</th>
                      <th class="w-[56px] border-b border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">E</th>
                      <th class="w-[90px] border-b border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-center">Estado</th>
                      <th class="w-[130px] border-b border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-left">Fecha desde</th>
                      <th class="w-[130px] border-b border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-xs text-left">Fecha hasta</th>
                    </tr>
                  </thead>
                  <tbody class="text-text uppercase">
                    @for (registro of registros(); track registro.id) {
                      <tr class="border-b border-[var(--sys-color-divider-default)]">
                        <td class="px-siaf-md py-siaf-sm text-center"><input type="checkbox" class="size-5" [checked]="seleccionados().has(registro.id)" (change)="alternarUno(registro.id, $any($event.target).checked)" [attr.aria-label]="'Seleccionar ' + registro.nombre" /></td>
                        <td class="px-siaf-md py-siaf-sm font-bold">
                          <button type="button" class="font-bold text-[var(--sys-color-text-brand-primary)] underline-offset-2 hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]" (click)="verDetalle(registro)">{{ registro.codigo }}</button>
                        </td>
                        <td class="px-siaf-md py-siaf-sm">
                          <button type="button" class="text-left hover:underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]" (click)="verDetalle(registro)">{{ registro.nombre }}</button>
                        </td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.nivelMedicion }}</td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.dimension }}</td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.programa }}</td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.producto || '—' }}</td>
                        <td class="border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.programacion }}</td>
                        <td class="px-siaf-sm py-siaf-sm text-center">{{ registro.gestion }}</td>
                        <td class="border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.evaluacion }}</td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.anioInicio }}</td>
                        <td class="px-siaf-md py-siaf-sm">{{ registro.anioFin }}</td>
                        <td class="border-l border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm text-center">{{ registro.estado }}</td>
                        <td class="px-siaf-sm py-siaf-sm">{{ registro.fechaDesde }}</td>
                        <td class="border-r border-[var(--sys-color-divider-default)] px-siaf-sm py-siaf-sm">{{ registro.fechaHasta }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <siaf-pagination
                position="Bottom"
                [rowPage]="true"
                [rowsPerPage]="25"
                [page]="1"
                [totalPages]="1"
                [pageSize]="registros().length"
                [totalItems]="registros().length"
              />
            </div>
          } @else {
            <div class="flex min-h-[49px] items-center rounded-siaf-md bg-[var(--sys-color-bg-surfaces-surface-low)] px-siaf-md py-siaf-sm">
              <p class="m-0 text-sm text-[var(--sys-color-text-neutral-medium)]">
                Por favor, haga clic en el botón (+) para añadir el registro.
              </p>
            </div>
          }
        </siaf-solicitude-form-card>
        }

        @if (grabado()) {
          <siaf-action-tracker [showSummaryCards]="true" [showTabs]="false" [summaryItems]="trazabilidad()" />
        }
      </siaf-solicitude-page-layout>

      <!-- Búsqueda del indicador a modificar (datos reales del taller). -->
      <siaf-catalog-selection-modal
        [open]="modalBuscarIndicador()"
        title="Seleccionar registro"
        [mostrarMarcador]="true"
        [pageSize]="25"
        [columns]="columnasIndicador"
        [rows]="filasIndicador"
        [selectedId]="idsModificar()[0] || null"
        (accepted)="onIndicadoresModificarAceptado($event)"
        (closed)="modalBuscarIndicador.set(false)"
      />

      <!-- Alerta preventiva: se bajó una Vigencia de «Sí» a «No» en un indicador con uso activo. -->
      <siaf-modal
        [open]="modalAlertaVigencia()"
        variant="custom"
        icon="warning"
        [showIllustration]="true"
        title="Vigencia en procesos con uso activo"
        description="Este indicador tiene uso activo en los módulos de programación, seguimiento o evaluación del SIAF-RP para el año fiscal en curso. La actualización se registrará bajo su responsabilidad. ¿Desea continuar?"
        confirmLabel="Confirmar"
        (confirmed)="confirmarEdicionMod()"
        (canceled)="modalAlertaVigencia.set(false)"
        (closed)="modalAlertaVigencia.set(false)"
      />

      <!-- Error: en Año fin, Programación debe quedar en «No». -->
      <siaf-modal
        [open]="modalErrorProgramacion()"
        variant="custom"
        icon="error"
        [showIllustration]="true"
        title="No se puede registrar"
        description="Para una modificación por Año fin de medición, el proceso de Programación (P) debe registrarse en «No»."
        confirmLabel="Aceptar"
        [showFooter]="true"
        (confirmed)="modalErrorProgramacion.set(false)"
        (canceled)="modalErrorProgramacion.set(false)"
        (closed)="modalErrorProgramacion.set(false)"
      />

      <!-- Acciones del aprobador: validar, observar, rechazar. -->
      <siaf-modal
        [open]="modalValidar()"
        variant="custom"
        title="¿Validar solicitud?"
        description="Como resultado de la evaluación de la solicitud, el documento de solicitud pasará a estado validado."
        confirmLabel="Aceptar"
        [confirmDisabled]="!comentarioValidacion().trim()"
        (confirmed)="confirmarValidar()"
        (canceled)="cerrarModalValidar()"
        (closed)="cerrarModalValidar()"
      >
        <siaf-text-autocomplete
          [multiline]="true"
          placeholder="Comentarios de evaluación"
          [maxlength]="200"
          [suggestions]="sugerenciasValidacion"
          [value]="comentarioValidacion()"
          (valueChange)="comentarioValidacion.set($event)"
        />
      </siaf-modal>
      <siaf-modal
        [open]="modalObservarAp()"
        variant="custom"
        title="¿Observar solicitud?"
        description="La solicitud será observada."
        confirmLabel="Aceptar"
        [confirmDisabled]="!comentarioObservacionAp().trim()"
        (confirmed)="confirmarObservarAp()"
        (canceled)="cerrarModalObservarAp()"
        (closed)="cerrarModalObservarAp()"
      >
        <siaf-text-autocomplete
          [multiline]="true"
          placeholder="Comentario de la observación"
          [required]="true"
          [maxlength]="revisionFinal() ? 300 : 200"
          [suggestions]="sugerenciasObservacion"
          [value]="comentarioObservacionAp()"
          (valueChange)="comentarioObservacionAp.set($event)"
        />
      </siaf-modal>
      <siaf-modal
        [open]="modalRechazarAp()"
        variant="custom"
        title="¿Rechazar solicitud?"
        description="La solicitud será rechazada."
        confirmLabel="Aceptar"
        [confirmDisabled]="!comentarioRechazoAp().trim()"
        (confirmed)="confirmarRechazarAp()"
        (canceled)="cerrarModalRechazarAp()"
        (closed)="cerrarModalRechazarAp()"
      >
        <siaf-text-autocomplete
          [multiline]="true"
          placeholder="Descripción del motivo de rechazo"
          [required]="true"
          [maxlength]="300"
          [suggestions]="sugerenciasRechazo"
          [value]="comentarioRechazoAp()"
          (valueChange)="comentarioRechazoAp.set($event)"
        />
      </siaf-modal>

      <!-- Confirmación de aceptar la solicitud (aprobador): genera la constancia de aceptación. -->
      <siaf-modal
        [open]="modalAceptarAp()"
        variant="custom"
        [title]="'¿Aceptar ' + tipoSolicitud() + ' del catálogo de indicadores de desempeño?'"
        description="La solicitud será aceptada y se generará la constancia de aceptación."
        confirmLabel="Aceptar"
        [confirmDisabled]="!comentarioAceptacion().trim()"
        (confirmed)="confirmarAceptarAp()"
        (canceled)="cerrarModalAceptarAp()"
        (closed)="cerrarModalAceptarAp()"
      >
        <siaf-text-autocomplete
          [multiline]="true"
          placeholder="Comentario de determinación de la aceptación"
          [required]="true"
          [maxlength]="1000"
          [suggestions]="sugerenciasAceptacion"
          [value]="comentarioAceptacion()"
          (valueChange)="comentarioAceptacion.set($event)"
        />
      </siaf-modal>

      <!-- Confirmación de grabado del documento. -->
      <siaf-modal
        [open]="modalGrabar()"
        variant="save"
        title="¿Grabar documento?"
        description="Los registros se grabarán en este documento."
        [showIllustration]="true"
        (confirmed)="confirmarGrabar()"
        (canceled)="modalGrabar.set(false)"
        (closed)="modalGrabar.set(false)"
      />

      <!-- Confirmación de verificar y enviar el documento. -->
      <siaf-modal
        [open]="modalVerificar()"
        variant="verify"
        title="¿Verificar y enviar solicitud?"
        description="La solicitud será verificada y enviada."
        [showIllustration]="true"
        (confirmed)="confirmarVerificar()"
        (canceled)="modalVerificar.set(false)"
        (closed)="modalVerificar.set(false)"
      />

      <!-- Confirmación de borrado del registro (en la pantalla de Edición de una observada). -->
      <siaf-modal
        [open]="modalEliminarObservado()"
        variant="delete-record"
        title="¿Eliminar documento?"
        description="El documento será eliminado."
        [showIllustration]="true"
        (confirmed)="confirmarEliminarObservado()"
        (canceled)="modalEliminarObservado.set(false)"
        (closed)="modalEliminarObservado.set(false)"
      />

      <!-- Confirmación de borrado del registro seleccionado. -->
      <siaf-modal
        [open]="modalEliminar()"
        variant="delete-record"
        [showIllustration]="true"
        (confirmed)="confirmarEliminar()"
        (canceled)="modalEliminar.set(false)"
        (closed)="modalEliminar.set(false)"
      />

      <!-- Aviso de registro exitoso (aparece con un breve retraso tras aceptar). -->
      <div class="fixed bottom-6 right-6 z-[60]">
        <siaf-snackbar [open]="snackbarVisible()" variant="record-done" (closed)="snackbarVisible.set(false)" />
      </div>

      <!-- Aviso de documento elaborado (aparece tras grabar). -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar
          [open]="snackbarElaboradoVisible()"
          variant="creation-elaborated"
          [requestType]="tipoSolicitud()"
          [requestNumber]="numeroDocumento()"
          (closed)="snackbarElaboradoVisible.set(false)"
        />
      </div>

      <!-- Aviso de documento verificado y enviado (aparece tras verificar). -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar
          [open]="snackbarVerificadoVisible()"
          variant="creation-verified"
          [requestType]="tipoSolicitud()"
          requestAction="verificado y enviado"
          [requestNumber]="numeroDocumento()"
          (closed)="snackbarVerificadoVisible.set(false)"
        />
      </div>

      <!-- Aviso de cambios guardados (tras aceptar la edición en modificación). -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarCambiosVisible()" variant="changes-done" (closed)="snackbarCambiosVisible.set(false)" />
      </div>

      <!-- Aviso tras subsanar la observación. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarGuardadoVisible()" variant="changes-saved" (closed)="snackbarGuardadoVisible.set(false)" />
      </div>

      <!-- Aviso de solicitud eliminada. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarEliminadoDocVisible()" variant="creation-deleted" [requestType]="tipoSolicitud()" [requestNumber]="numeroDocumento()" (closed)="snackbarEliminadoDocVisible.set(false)" />
      </div>

      <!-- Aviso de solicitud validada. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarValidadoVisible()" variant="creation-validated" [requestType]="tipoSolicitud()" [requestNumber]="numeroDocumento()" (closed)="snackbarValidadoVisible.set(false)" />
      </div>

      <!-- Aviso de solicitud observada. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarObservadoVisible()" variant="creation-observed" [requestType]="tipoSolicitud()" [requestNumber]="numeroDocumento()" (closed)="snackbarObservadoVisible.set(false)" />
      </div>

      <!-- Aviso de solicitud rechazada. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarRechazadoVisible()" variant="creation-rejected" [requestType]="tipoSolicitud()" [requestNumber]="numeroDocumento()" (closed)="snackbarRechazadoVisible.set(false)" />
      </div>

      <!-- Aviso de solicitud aceptada. -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar [open]="snackbarAceptadoVisible()" variant="creation-accepted" [requestType]="tipoSolicitud()" [requestNumber]="numeroDocumento()" (closed)="snackbarAceptadoVisible.set(false)" />
      </div>

      <!-- Aviso de registro eliminado (aparece tras confirmar el borrado). -->
      <div class="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2">
        <siaf-snackbar
          [open]="snackbarEliminadoVisible()"
          variant="custom"
          tone="success"
          message="El registro ha sido eliminado con éxito del listado."
          (closed)="snackbarEliminadoVisible.set(false)"
        />
      </div>
    </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndicadorDesempenoRequestComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly heading = NOMBRE_DOCUMENTO;
  readonly detalle = viewChild(IndicadorDesempenoDetalleComponent);

  // Tipo de acción del documento (de la ruta): creacion (por defecto), modificacion o anulacion.
  readonly actionType = signal(this.route.snapshot.queryParamMap.get('actionType') ?? 'creacion');
  readonly esModificacion = computed(() => this.actionType() === 'modificacion');
  readonly secondaryText = computed(() => (this.esModificacion() ? 'Modificación' : 'Creación'));
  readonly tipoSolicitud = computed(() => (this.esModificacion() ? 'modificación' : 'creación'));

  // Modificación: tipo (Atributos / Año fin de medición), elegido a mano.
  readonly tipoModificacion = signal('');
  readonly modalBuscarIndicador = signal(false);
  readonly indicadoresModificar = signal<IndicadorDemo[]>([]);
  readonly idsModificar = computed(() => this.indicadoresModificar().map((i) => i.codigo));
  readonly busquedaMod = signal('');
  readonly modSeleccionados = signal<Set<string>>(new Set());
  readonly editandoIndicador = signal<IndicadorDemo | null>(null);
  readonly modalAlertaVigencia = signal(false);
  readonly modalErrorProgramacion = signal(false);
  readonly snackbarCambiosVisible = signal(false);
  /** Hay cambios confirmados en modificación: habilita «Grabar». */
  readonly modCambiosGuardados = signal(false);

  readonly indicadoresModificarFiltrados = computed<IndicadorDemo[]>(() => {
    const q = this.busquedaMod().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const lista = this.indicadoresModificar();
    if (!q) return lista;
    return lista.filter((i) =>
      [i.codigo, i.nombre, i.nivelMedicion, this.dimensionLabelDe(i)]
        .some((v) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q)),
    );
  });

  // Modal de búsqueda de indicador (datos reales del taller, del Excel).
  private readonly dimensionLabel: Record<string, string> = {
    eficacia: '1. Eficacia', eficiencia: '2. Eficiencia', calidad: '3. Calidad', economia: '4. Economía',
  };
  readonly columnasIndicador: CatalogColumn[] = [
    { key: 'codigo', label: 'Código indicador', widthClass: 'w-[140px]' },
    { key: 'nombre', label: 'Nombre indicador' },
    { key: 'nivelMedicion', label: 'Ámbito de control', widthClass: 'w-[180px]' },
    { key: 'dimension', label: 'Dimensión de desempeño', widthClass: 'w-[200px]' },
  ];
  readonly filasIndicador: CatalogRow[] = INDICADORES_DEMO.map((i) => ({
    id: i.codigo,
    codigo: i.codigo,
    nombre: i.nombre,
    nivelMedicion: i.nivelMedicion,
    dimension: this.dimensionLabel[i.dimension] ?? i.dimension,
  }));
  readonly opcTipoModificacion = [
    { label: 'Atributos', value: 'atributos' },
    { label: 'Año fin de medición', value: 'anio-fin' },
  ];

  readonly mostrandoForm = signal(false);
  /** Habilitación del formulario DETALLE (la emite el hijo); habilita «Aceptar» de forma fiable. */
  readonly detalleHabilitado = signal(false);
  readonly registros = signal<IndicadorRegistrado[]>([]);
  /** Registro que se está editando (obs. N° 39): al guardar se reemplaza en vez de agregarse. */
  readonly registroEnEdicion = signal<IndicadorRegistrado | null>(null);
  readonly seleccionados = signal<Set<number>>(new Set());
  readonly modalEliminar = signal(false);
  readonly modalGrabar = signal(false);
  readonly modalVerificar = signal(false);
  /** Alerta AE-27: el indicador debe estar vigente en Programación o en Gestión para poder verificar. */
  readonly alertaAE27 = signal(false);
  readonly snackbarVisible = signal(false);
  readonly snackbarEliminadoVisible = signal(false);
  readonly snackbarElaboradoVisible = signal(false);
  readonly snackbarVerificadoVisible = signal(false);
  readonly detalleVisto = signal<IndicadorRegistrado | null>(null);
  private correlativo = 23; // el primer registro queda como 0024, según el diseño

  // Estado del documento: «new» (Nuevo) → «elaborated» (Elaborado) → «verified» (Verificado).
  readonly estado = signal<'new' | 'elaborated' | 'verified' | 'observed' | 'deleted' | 'validated' | 'rejected' | 'accepted'>('new');
  readonly elaborado = computed(() => this.estado() === 'elaborated');
  readonly grabado = computed(() => this.estado() !== 'new');
  readonly esObservado = computed(() => this.estado() === 'observed');
  /** Verificar y enviar: habilitado en Elaborado; en el contexto observado también se mantiene en Verificado. */
  readonly verificarDeshabilitado = computed(() =>
    this.desdeObservado() ? !(this.elaborado() || this.estado() === 'verified') : !this.elaborado(),
  );
  // En «observed» el header reusa la botonera de «elaborated» (Eliminar/Editar/Verificar).
  readonly headerState = computed(() => {
    // Tag «Edición» + Cancelar/Grabar al entrar a Edición, editar el formulario o subsanar.
    if (this.editandoObservado() || this.edicion() || this.subsanado()) return 'edit';
    // En el contexto observado se mantienen Eliminar/Editar/Verificar en todos los estados.
    if (this.desdeObservado()) return 'elaborated';
    if (['observed', 'validated', 'rejected', 'accepted'].includes(this.estado())) return 'elaborated';
    return this.estado();
  });
  readonly estadoDocumento = computed<FlowStatus>(() =>
    this.estado() === 'verified' ? 'Verificado'
      : this.estado() === 'observed' ? 'Observado'
      : this.estado() === 'deleted' ? 'Eliminado'
      : this.estado() === 'validated' ? 'Validado'
      : this.estado() === 'rejected' ? 'Rechazado'
      : this.estado() === 'accepted' ? 'Aceptado'
      : 'Elaborado',
  );
  readonly numeroDocumento = signal('0001');
  readonly comentarioObservacion = { label: 'Comentario de observación', texto: 'El diccionario de datos está incorrecto' };
  readonly editandoObservado = signal(false);
  /** Contexto «abierta desde la bandeja observada»: persiste aunque el documento avance a Edición/Elaborado. */
  readonly desdeObservado = signal(false);
  /** Revisión del aprobador (solicitud Verificada): botones Rechazar/Observar/Validar. */
  readonly revisionAprobador = signal(false);
  /** Revisión final del aprobador (solicitud Validada): botones Rechazar/Observar/Aceptar. */
  readonly revisionFinal = signal(false);
  readonly modalAceptarAp = signal(false);
  readonly comentarioAceptacion = signal('');
  /** Comentarios de determinación de la aceptación sugeridos. */
  readonly sugerenciasAceptacion = [
    'La información registrada se encuentra correcta.',
    'La información registrada cumple con los criterios de aceptación.',
    'Se verificó la consistencia de los datos y se aprueba el registro.',
  ];
  readonly snackbarAceptadoVisible = signal(false);
  /** Tras aceptar la solicitud: oculta los botones del aprobador y marca el documento como Aceptado. */
  readonly aceptadoAp = signal(false);
  readonly modalValidar = signal(false);
  readonly comentarioValidacion = signal('');
  /** Tras validar la solicitud: oculta los botones del aprobador y muestra el comentario de evaluación. */
  readonly validado = signal(false);
  readonly comentarioEvaluacion = computed(() => ({
    label: 'Comentario de evaluación',
    texto: this.comentarioValidacion(),
  }));
  /** Respuestas sugeridas para el comentario de evaluación del aprobador. */
  readonly sugerenciasValidacion = [
    'Se validó la información registrada.',
    'Se validó la información registrada y cumple con los criterios establecidos.',
    'La información del indicador es correcta y consistente.',
    'Se verificó la consistencia de los datos del indicador.',
  ];
  readonly modalObservarAp = signal(false);
  readonly comentarioObservacionAp = signal('');
  /** Tras observar la solicitud: oculta los botones del aprobador y muestra el comentario de observación. */
  readonly observadoAp = signal(false);
  readonly comentarioObservacionApObj = computed(() => ({
    label: 'Comentario de observación',
    texto: this.comentarioObservacionAp(),
  }));
  /** Respuestas sugeridas para el comentario de observación del aprobador. */
  readonly sugerenciasObservacion = [
    'El diccionario de datos está incorrecto',
    'La información registrada no coincide con el sustento adjunto',
    'Falta completar la justificación del indicador',
    'Revisar el programa presupuestal y el producto asociados',
  ];
  readonly modalRechazarAp = signal(false);
  readonly comentarioRechazoAp = signal('');
  /** Tras rechazar la solicitud: oculta los botones del aprobador y muestra el motivo de rechazo. */
  readonly rechazadoAp = signal(false);
  readonly comentarioRechazoApObj = computed(() => ({
    label: 'Comentario de rechazo',
    texto: this.comentarioRechazoAp(),
  }));
  /** Motivos de rechazo sugeridos para el aprobador. */
  readonly sugerenciasRechazo = [
    'Revisión de estructura errado.',
    'La solicitud no cumple con los requisitos para su aprobación.',
    'La información registrada presenta inconsistencias.',
    'El indicador no corresponde al programa presupuestal indicado.',
  ];
  /** «Edición»: tras pulsar Editar se muestra la tabla con herramientas (+, buscar, editar/eliminar fila). */
  readonly edicion = signal(false);
  readonly modalEliminarObservado = signal(false);
  readonly snackbarEliminadoDocVisible = signal(false);
  readonly snackbarValidadoVisible = signal(false);
  readonly snackbarObservadoVisible = signal(false);
  readonly snackbarRechazadoVisible = signal(false);
  /** Fila seleccionada en la tabla de edición (muestra editar/eliminar). */
  readonly obsFilaSeleccionada = signal(false);
  /** Tras subsanar la observación (editar una fila), se habilita «Grabar». */
  readonly subsanado = signal(false);
  readonly snackbarGuardadoVisible = signal(false);
  // Indicador de ejemplo del flujo observado (HU-003): la tabla (Prototipo 4) y el detalle (Prototipo 6)
  // muestran el MISMO indicador, con su código y datos reales (obs. N° 47 y N° 48).
  private readonly indicadorObservadoBase = INDICADORES_DEMO.find((i) => i.codigo === '9008') as IndicadorDemo;
  // Se precarga en el formulario al subsanar la observación (sin sobrescribir el nombre: es el del propio indicador).
  readonly indicadorObservadoDemo: IndicadorDemo = this.indicadorObservadoBase;
  readonly historialObservacion = [
    {
      iteracion: 1,
      proceso: 'Observar Solicitud',
      comentario: 'Comentario de la Observación',
      descripcion: 'El diccionario de datos está incorrecto',
      fecha: '19/08/2025',
      hora: '08:00:59',
      rol: 'Evaluador',
      usuario: 'Karim Lucano Lara',
    },
  ];
  /** Historial del comentario de evaluación (pestaña «Historial» tras validar). */
  readonly historialEvaluacion = computed(() => [
    {
      iteracion: 1,
      proceso: 'Validar Solicitud',
      comentario: 'Comentario de evaluación',
      descripcion: this.comentarioValidacion(),
      fecha: '24/08/2025',
      hora: '08:00:59',
      rol: 'Evaluador',
      usuario: 'Luis Ramirez Torres',
    },
  ]);
  /** Historial del comentario de observación (pestaña «Historial» tras observar desde el aprobador). */
  readonly historialObservacionAp = computed(() => [
    {
      iteracion: 1,
      proceso: 'Observar Solicitud',
      comentario: 'Comentario de la observación',
      descripcion: this.comentarioObservacionAp(),
      fecha: '19/08/2025',
      hora: '08:00:59',
      rol: 'Evaluador',
      usuario: 'Luis Ramirez Torres',
    },
  ]);
  /** Historial del motivo de rechazo (pestaña «Historial» tras rechazar desde el aprobador). */
  readonly historialRechazoAp = computed(() => [
    {
      iteracion: 1,
      proceso: 'Rechazar Solicitud',
      comentario: 'Descripción del motivo de rechazo',
      descripcion: this.comentarioRechazoAp(),
      fecha: '19/08/2025',
      hora: '08:00:59',
      rol: 'Evaluador',
      usuario: 'Luis Ramirez Torres',
    },
  ]);
  private readonly elaboradorNombre = 'JUAN DOE PEREZ PEREZ';
  private readonly verificadorNombre = signal('JUAN DOE PEREZ PEREZ');
  private readonly validadorNombre = signal('LUIS RAMIREZ TORRES');
  private readonly aceptadorNombre = signal('MARIA GONZALES ROJAS');
  private readonly fechaElaboracion = signal('');
  private readonly fechaVerificacion = signal('');
  private readonly fechaValidacion = signal('');
  private readonly fechaAceptacion = signal('');

  // Trazabilidad: se van registrando los hitos a medida que avanza el documento.
  readonly trazabilidad = computed<ActionTrackerSummary[]>(() => [
    { label: 'Elaborado por', actionBy: this.elaboradorNombre, date: this.fechaElaboracion() },
    { label: 'Verificado por', actionBy: this.fechaVerificacion() ? this.verificadorNombre() : '', date: this.fechaVerificacion() },
    { label: 'Validado por', actionBy: this.fechaValidacion() ? this.validadorNombre() : '', date: this.fechaValidacion() },
    { label: 'Aceptado por', actionBy: this.fechaAceptacion() ? this.aceptadorNombre() : '', date: this.fechaAceptacion() },
  ]);

  constructor() {
    // Abierta desde la Bandeja del aprobador (solicitud Verificada): pantalla de revisión.
    if (this.route.snapshot.queryParamMap.get('estado') === 'verificado') {
      this.revisionAprobador.set(true);
      this.estado.set('verified');
      this.numeroDocumento.set(this.route.snapshot.queryParamMap.get('numero') || '0001');
      this.fechaElaboracion.set('19/08/2025 08:00:59');
      this.fechaVerificacion.set('22/08/2025 08:00:59');
      this.registros.set([this.registroObservadoDemo()]);
    }
    // Abierta desde la Bandeja del aprobador (solicitud Validada): revisión final, botones Rechazar/Observar/Aceptar.
    if (this.route.snapshot.queryParamMap.get('estado') === 'validado') {
      this.revisionAprobador.set(true);
      this.revisionFinal.set(true);
      this.estado.set('validated');
      this.numeroDocumento.set(this.route.snapshot.queryParamMap.get('numero') || '0001');
      this.fechaElaboracion.set('19/08/2025 08:00:59');
      this.fechaVerificacion.set('22/08/2025 08:00:59');
      this.fechaValidacion.set('24/08/2025 08:00:59');
      this.validadorNombre.set('LUIS RAMIREZ TORRES');
      this.comentarioValidacion.set('Se validó la información registrada.');
      this.registros.set([this.registroObservadoDemo()]);
    }
    // Abierta desde la Bandeja en estado Observado: carga el registro, la trazabilidad y el comentario.
    if (this.route.snapshot.queryParamMap.get('estado') === 'observado') {
      this.desdeObservado.set(true);
      this.verificadorNombre.set('RICARDO JOHN DOE BUSTAMANTE');
      this.estado.set('observed');
      this.numeroDocumento.set(this.route.snapshot.queryParamMap.get('numero') || '0001');
      this.fechaElaboracion.set('19/08/2025 08:00:59');
      this.registros.set([this.registroObservadoDemo()]);
    }
  }

  /**
   * Registro de ejemplo del indicador observado: se arma desde el MISMO indicador base que precarga el detalle,
   * de modo que la tabla (Prototipo 4) y el detalle (Prototipo 6) muestren el mismo código y los mismos datos
   * (obs. N° 47 y N° 48).
   */
  private registroObservadoDemo(): IndicadorRegistrado {
    const b = this.indicadorObservadoBase;
    const siNo = (v: string) => (v === 'SI' ? 'Sí' : v === 'NO' ? 'No' : v);
    const tipoCalculo = b.tipoCalculo === 'otro' ? 'Otro tipo de cálculo' : 'Numerador/denominador*100';
    const resumen: IndicadorDetalleResumen = {
      codigo: b.codigo, nombre: b.nombre, nivelMedicion: b.nivelMedicion,
      dimension: this.dimensionLabel[b.dimension] ?? b.dimension,
      programa: '0002. SALUD MATERNO NEONATAL', producto: '3033255. Atención del parto normal',
      programacion: siNo(b.programacion), gestion: siNo(b.gestion), evaluacion: siNo(b.evaluacion),
      anioInicio: b.anioInicio || '----', anioFin: b.anioFin || '',
      estado: siNo(b.estado), fechaDesde: b.fechaDesde, fechaHasta: b.fechaHasta,
      programaCodigo: '0002', programaNombre: 'SALUD MATERNO NEONATAL', respCodigo: '011', respNombre: 'M. DE SALUD',
      productoCodigo: '3033255', productoNombre: 'Atención del parto normal',
      unidadMedida: b.unidad, sentido: b.sentido, tipoCalculo,
      numerador: b.tipoCalculo === 'otro' ? '' : b.numerador,
      denominador: b.tipoCalculo === 'otro' ? '' : b.denominador,
      formula: b.tipoCalculo === 'otro' ? b.formula : '',
      tipoFuente: b.tipoFuente, fuenteDatos: b.fuenteDatos,
      limitacion: b.limitacion, supuestos: b.supuestos, precisiones: b.precisiones, periodicidad: b.periodicidad,
      alcanceGeografico: b.alcance, nivelResponsable: b.nivelResponsable,
      desagregaciones: b.desagregaciones.map((d) => ({ ...d })),
      variables: b.variables.map((v) => ({ ...v })),
      validaciones: b.validaciones.map((v) => ({ ...v })),
      codigoComentado: { nombre: 'Código comentado.pdf', tamano: '500kb' },
      sustento: { nombre: 'Sustento.pdf', tamano: '500kb' },
    };
    return { ...resumen, id: 1 };
  }

  // Migas como el diseño: Inicio › Catálogo de indicadores de desempeño › Registro.
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', href: '/panel' },
    { label: PROCESS_LABEL, href: PROCESS_ROUTE },
    { label: 'Registro' },
  ];

  readonly camposCabecera: SolicitudeInfoField[] = [
    { label: 'Fecha', value: '' },
    { label: 'ENTE RECTOR', value: ORGANO_RECTOR },
  ];

  todosSeleccionados(): boolean {
    const total = this.registros().length;
    return total > 0 && this.seleccionados().size === total;
  }

  regresar(): void {
    void this.router.navigate(['/panel']);
  }

  /** Abre la pantalla de detalle de solo lectura del indicador seleccionado. */
  verDetalle(registro: IndicadorRegistrado): void {
    this.detalleVisto.set(registro);
  }

  /** Etiqueta de la dimensión de un indicador de ejemplo. */
  dimensionLabelDe(ind: IndicadorDemo): string {
    return this.dimensionLabel[ind.dimension] ?? ind.dimension;
  }

  /** Al aceptar la búsqueda (un solo registro, por regla de negocio), guarda el indicador y cierra el modal. */
  onIndicadoresModificarAceptado(codigo: string): void {
    const ind = INDICADORES_DEMO.find((i) => i.codigo === codigo);
    this.indicadoresModificar.set(ind ? [ind] : []);
    this.modSeleccionados.set(new Set());
    this.busquedaMod.set('');
    this.modalBuscarIndicador.set(false);
  }

  todosModSeleccionados(): boolean {
    const total = this.indicadoresModificarFiltrados().length;
    return total > 0 && this.indicadoresModificarFiltrados().every((i) => this.modSeleccionados().has(i.codigo));
  }

  alternarTodosMod(marcado: boolean): void {
    this.modSeleccionados.set(marcado ? new Set(this.indicadoresModificarFiltrados().map((i) => i.codigo)) : new Set());
  }

  alternarUnoMod(codigo: string, marcado: boolean): void {
    this.modSeleccionados.update((s) => {
      const next = new Set(s);
      if (marcado) next.add(codigo); else next.delete(codigo);
      return next;
    });
  }

  /** Abre el formulario DETALLE pre-cargado con el primer indicador marcado. */
  editarSeleccionadoMod(): void {
    const codigo = [...this.modSeleccionados()][0];
    const ind = this.indicadoresModificar().find((i) => i.codigo === codigo);
    if (!ind) return;
    this.editandoIndicador.set(ind);
    // El formulario hijo se monta y se rellena tras este tick; re-evaluamos para que «Aceptar» salga ya habilitado.
    setTimeout(() => this.cdr.markForCheck());
  }

  /** Elimina los indicadores marcados de la tabla de modificación. */
  eliminarSeleccionadosMod(): void {
    const ids = this.modSeleccionados();
    this.indicadoresModificar.update((lista) => lista.filter((i) => !ids.has(i.codigo)));
    this.modSeleccionados.set(new Set());
  }

  cancelarEdicionMod(): void {
    this.editandoIndicador.set(null);
  }

  /** Al aceptar la edición, aplica las reglas de negocio de Vigencia antes de confirmar. */
  aceptarEdicionMod(): void {
    const det = this.detalle();
    // Año fin (DCGP-DGPP): Programación debe quedar en «No», si no, error.
    if (this.tipoModificacion() === 'anio-fin' && det && !det.programacionEnNo()) {
      this.modalErrorProgramacion.set(true);
      return;
    }
    // Atributos: si se bajó una Vigencia de «Sí» a «No», alerta preventiva antes de registrar.
    if (this.tipoModificacion() === 'atributos' && det?.vigenciaBajada()) {
      this.modalAlertaVigencia.set(true);
      return;
    }
    this.confirmarEdicionMod();
  }

  /** Confirma el registro de la edición: cierra el formulario, avisa y habilita Grabar. */
  confirmarEdicionMod(): void {
    this.modalAlertaVigencia.set(false);
    this.editandoIndicador.set(null);
    this.modSeleccionados.set(new Set());
    this.modCambiosGuardados.set(true);
    // Aviso de cambios guardados, una vez que ya se ve la tabla.
    setTimeout(() => this.snackbarCambiosVisible.set(true), 300);
    setTimeout(() => this.snackbarCambiosVisible.set(false), 300 + 5000);
  }

  abrirForm(): void {
    this.registroEnEdicion.set(null); // creación: formulario en blanco
    this.mostrandoForm.set(true);
  }

  cancelarForm(): void {
    this.mostrandoForm.set(false);
    this.registroEnEdicion.set(null);
  }

  onRegistroGuardado(resumen: IndicadorDetalleResumen): void {
    this.alertaAE27.set(false);
    const enEdicion = this.registroEnEdicion();
    if (enEdicion) {
      // Edición (obs. N° 39): se reemplaza el registro conservando su id y código.
      this.registros.update((r) => r.map((reg) => (reg.id === enEdicion.id ? { ...resumen, codigo: enEdicion.codigo, id: enEdicion.id } : reg)));
      this.seleccionados.set(new Set());
    } else {
      this.correlativo += 1;
      const id = this.correlativo;
      // El código del indicador aún no se genera al aceptar: la columna queda vacía.
      this.registros.update((r) => [...r, { ...resumen, codigo: '', id }]);
    }
    this.registroEnEdicion.set(null);
    this.mostrandoForm.set(false);
    // El aviso aparece con un breve retraso una vez que ya se ve la tabla, y se oculta solo.
    setTimeout(() => this.snackbarVisible.set(true), 800);
    setTimeout(() => this.snackbarVisible.set(false), 800 + 5000);
  }

  alternarUno(id: number, marcado: boolean): void {
    this.seleccionados.update((s) => {
      const next = new Set(s);
      if (marcado) next.add(id); else next.delete(id);
      return next;
    });
  }

  alternarTodos(marcado: boolean): void {
    this.seleccionados.set(marcado ? new Set(this.registros().map((r) => r.id)) : new Set());
  }

  /** Vuelve a abrir el formulario de detalle, cargando los datos del registro seleccionado (obs. N° 39). */
  editarSeleccionado(): void {
    const ids = this.seleccionados();
    const reg = this.registros().find((r) => ids.has(r.id));
    // Se carga una copia para que el formulario (recreado por el @if) tome los datos ya registrados.
    this.registroEnEdicion.set(reg ? { ...reg } : null);
    this.mostrandoForm.set(true);
  }

  /** Confirma el grabado: el documento pasa a «Elaborado», se registra la trazabilidad y se avisa. */
  confirmarGrabar(): void {
    this.modalGrabar.set(false);
    // Al grabar, la subsanación/edición se cierra y el documento pasa a Elaborado.
    this.subsanado.set(false);
    this.editandoObservado.set(false);
    this.edicion.set(false);
    this.obsFilaSeleccionada.set(false);
    this.fechaElaboracion.set(new Date().toLocaleString('es-PE'));
    this.estado.set('elaborated');
    setTimeout(() => this.snackbarElaboradoVisible.set(true), 300);
    setTimeout(() => this.snackbarElaboradoVisible.set(false), 300 + 5000);
  }

  /** Editar: en el contexto observado entra a «Edición» (tabla con herramientas); si no, vuelve a «Nuevo». */
  editar(): void {
    if (this.desdeObservado()) {
      this.edicion.set(true);
      this.obsFilaSeleccionada.set(false);
      return;
    }
    this.estado.set('new');
  }

  /** Abre el formulario de subsanación del indicador seleccionado. */
  editarIndicadorObservado(): void {
    this.editandoObservado.set(true);
    setTimeout(() => this.cdr.markForCheck());
  }

  cerrarModalValidar(): void {
    this.modalValidar.set(false);
    this.comentarioValidacion.set('');
  }

  cerrarModalObservarAp(): void {
    this.modalObservarAp.set(false);
    this.comentarioObservacionAp.set('');
  }

  /** Confirma la observación: la solicitud pasa a «Observado» y avisa. */
  confirmarObservarAp(): void {
    this.modalObservarAp.set(false);
    this.estado.set('observed');
    this.observadoAp.set(true);
    // El evaluador observa una verificada: la verificación se revierte. El aprobador observa una
    // validada: conserva verificación y validación (solo agrega la observación).
    if (!this.revisionFinal()) this.fechaVerificacion.set('');
    setTimeout(() => this.snackbarObservadoVisible.set(true), 300);
    setTimeout(() => this.snackbarObservadoVisible.set(false), 300 + 5000);
  }

  cerrarModalRechazarAp(): void {
    this.modalRechazarAp.set(false);
    this.comentarioRechazoAp.set('');
  }

  cerrarModalAceptarAp(): void {
    this.modalAceptarAp.set(false);
    this.comentarioAceptacion.set('');
  }

  /** Confirma la aceptación: la solicitud pasa a «Aceptado», registra el hito y avisa. */
  confirmarAceptarAp(): void {
    this.modalAceptarAp.set(false);
    this.estado.set('accepted');
    this.aceptadoAp.set(true);
    this.fechaAceptacion.set('25/08/2025 08:00:59');
    setTimeout(() => this.snackbarAceptadoVisible.set(true), 300);
    setTimeout(() => this.snackbarAceptadoVisible.set(false), 300 + 5000);
  }

  /** Confirma el rechazo: la solicitud pasa a «Rechazado» y avisa. */
  confirmarRechazarAp(): void {
    this.modalRechazarAp.set(false);
    this.estado.set('rejected');
    this.rechazadoAp.set(true);
    // El evaluador rechaza una verificada: la verificación se revierte. El aprobador rechaza una
    // validada: conserva verificación y validación.
    if (!this.revisionFinal()) this.fechaVerificacion.set('');
    setTimeout(() => this.snackbarRechazadoVisible.set(true), 300);
    setTimeout(() => this.snackbarRechazadoVisible.set(false), 300 + 5000);
  }

  /** Confirma la validación: la solicitud pasa a «Validado», registra el hito y avisa. */
  confirmarValidar(): void {
    this.modalValidar.set(false);
    this.estado.set('validated');
    this.validado.set(true);
    this.fechaValidacion.set('24/08/2025 08:00:59');
    setTimeout(() => this.snackbarValidadoVisible.set(true), 300);
    setTimeout(() => this.snackbarValidadoVisible.set(false), 300 + 5000);
  }

  /** Confirma el borrado: la solicitud pasa a «Eliminado», sale de edición y avisa. */
  confirmarEliminarObservado(): void {
    this.modalEliminarObservado.set(false);
    this.obsFilaSeleccionada.set(false);
    this.edicion.set(false);
    this.subsanado.set(false);
    this.editandoObservado.set(false);
    this.estado.set('deleted');
    setTimeout(() => this.snackbarEliminadoDocVisible.set(true), 300);
    setTimeout(() => this.snackbarEliminadoDocVisible.set(false), 300 + 5000);
  }

  /** Cierra el formulario de subsanación y vuelve a la pantalla de Edición (tabla). */
  cancelarEdicionObservado(): void {
    this.editandoObservado.set(false);
  }

  /** Cancelar del encabezado: cierra el formulario, o sale de Edición, o regresa al panel. */
  onCancelarLayout(): void {
    if (this.editandoObservado()) {
      this.editandoObservado.set(false);
    } else if (this.edicion() || this.subsanado()) {
      this.edicion.set(false);
      this.subsanado.set(false);
      this.obsFilaSeleccionada.set(false);
    } else {
      this.regresar();
    }
  }

  /** Registra la subsanación del indicador: vuelve a la tabla de Edición, habilita Grabar y avisa. */
  aceptarEdicionObservado(): void {
    this.editandoObservado.set(false);
    this.subsanado.set(true);
    setTimeout(() => this.snackbarGuardadoVisible.set(true), 300);
    setTimeout(() => this.snackbarGuardadoVisible.set(false), 300 + 5000);
  }

  /**
   * Intenta verificar: aplica la RN AE-27. Si algún indicador registrado no está vigente ni en Programación (P) ni en
   * Gestión (G) (ambos en «No»), no permite verificar y muestra la alerta AE-27; de lo contrario abre la confirmación.
   */
  intentarVerificar(): void {
    const sinVigencia = this.registros().some((r) => r.programacion === 'No' && r.gestion === 'No');
    if (sinVigencia) {
      this.alertaAE27.set(true);
      return;
    }
    this.alertaAE27.set(false);
    this.modalVerificar.set(true);
  }

  /** Confirma «Verificar y enviar»: el documento pasa a «Verificado» y se avisa. */
  confirmarVerificar(): void {
    this.modalVerificar.set(false);
    this.fechaVerificacion.set(new Date().toLocaleString('es-PE'));
    this.estado.set('verified');
    setTimeout(() => this.snackbarVerificadoVisible.set(true), 300);
    setTimeout(() => this.snackbarVerificadoVisible.set(false), 300 + 5000);
  }

  /** Confirma el borrado desde el modal: elimina los registros marcados, lo cierra y avisa. */
  confirmarEliminar(): void {
    const ids = this.seleccionados();
    this.registros.update((r) => r.filter((registro) => !ids.has(registro.id)));
    this.seleccionados.set(new Set());
    this.modalEliminar.set(false);
    // El aviso aparece una vez cerrado el modal y se oculta solo.
    setTimeout(() => this.snackbarEliminadoVisible.set(true), 300);
    setTimeout(() => this.snackbarEliminadoVisible.set(false), 300 + 5000);
  }
}
