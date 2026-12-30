import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';

import { BreadcrumbComponent, BreadcrumbItem } from '../../../../../shared/components/breadcrumb/breadcrumb.component';
import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { PROCESS_LABEL, PROCESS_ROUTE } from '../../config/indicadores-desempeno.rutas';
import { IndicadorDetalleResumen } from './indicador-desempeno-detalle.component';

/**
 * Pantalla «Detalle de indicador de desempeño»: muestra, de solo lectura, el MISMO formulario que la creación de la
 * solicitud (una sola página en una tarjeta blanca), con las mismas secciones y el mismo orden de campos. La única
 * diferencia es que aquí los datos se presentan como valores, no como controles. Las secciones Definición,
 * Consideraciones, Cobertura y Sintaxis se muestran como plegables abiertos por defecto, igual que en el registro.
 */
@Component({
  selector: 'siaf-indicador-desempeno-detalle-vista',
  standalone: true,
  imports: [BreadcrumbComponent, ButtonComponent, IconComponent, TooltipDirective],
  template: `
    <div class="min-h-[calc(100vh-56px)] bg-[var(--sys-color-bg-surfaces-surface-lowest)] text-text">
      <!-- Barra superior blanca: migas + flecha de volver + título -->
      <div class="bg-surface">
        <div class="mx-auto flex max-w-[1200px] flex-col gap-siaf-sm px-siaf-lg py-siaf-md">
          <siaf-breadcrumb [items]="breadcrumbs" homeHref="/panel" />
          <div class="flex items-center gap-siaf-sm">
            <siaf-button variant="text" size="md" icon="arrow_back" [iconOnly]="true" ariaLabel="Volver" (click)="back.emit()" />
            <h1 class="m-0 text-base font-bold uppercase tracking-[0.5px] text-text">Detalle de indicador de desempeño</h1>
          </div>
        </div>
      </div>

      <!-- Un solo formulario (una página) dentro de una tarjeta blanca, como la creación -->
      <div class="mx-auto flex max-w-[1200px] flex-col px-siaf-lg py-siaf-md">
        <div class="flex flex-col gap-siaf-lg rounded-siaf-md bg-surface p-siaf-lg">

          <!-- Programa presupuestal -->
          <div class="flex flex-col gap-siaf-xs">
            <h2 class="m-0 text-sm font-bold text-text">Programa presupuestal</h2>
            <div class="grid gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] border-l-4 border-l-[var(--sys-color-bg-brand-primary)] px-siaf-lg py-siaf-md md:grid-cols-[200px_1fr]">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Código programa</span>
                <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.programaCodigo) }}</strong>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Nombre programa</span>
                <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.programaNombre) }}</strong>
              </div>
            </div>
          </div>

          <!-- Entidad responsable del programa presupuestal -->
          <div class="flex flex-col gap-siaf-xs">
            <h2 class="m-0 text-sm font-bold text-text">Entidad responsable del programa presupuestal</h2>
            <div class="grid gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] border-l-4 border-l-[var(--sys-color-bg-brand-primary)] px-siaf-lg py-siaf-md md:grid-cols-[200px_1fr]">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Código responsable</span>
                <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.respCodigo) }}</strong>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Nombre responsable</span>
                <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.respNombre) }}</strong>
              </div>
            </div>
          </div>

          <!-- Datos del indicador de desempeño (identificación) -->
          <h2 class="m-0 text-sm font-bold uppercase tracking-[0.5px] text-text">Datos del indicador de desempeño</h2>

          <!-- Indicador de desempeño -->
          <div class="flex flex-col gap-siaf-sm">
            <h3 class="m-0 text-sm font-bold text-text">Indicador de desempeño</h3>
            <div class="grid gap-siaf-md md:grid-cols-[220px_1fr]">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Código</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.codigo) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Nombre</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.nombre) }}</span>
              </div>
            </div>
          </div>

          <!-- Indicador que reemplaza -->
          <div class="flex flex-col gap-siaf-xs">
            <h3 class="m-0 text-sm font-bold text-text">Indicador que reemplaza</h3>
            <div class="grid gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] border-l-4 border-l-[var(--sys-color-bg-brand-primary)] px-siaf-lg py-siaf-md md:grid-cols-2">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Código indicador de desempeño no vigente</span>
                <strong class="text-sm font-bold uppercase text-text">--</strong>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Nombre indicador de desempeño no vigente</span>
                <strong class="text-sm font-bold uppercase text-text">--</strong>
              </div>
            </div>
          </div>

          <!-- Ámbito de control -->
          <div class="flex flex-col gap-siaf-xxs">
            <span class="text-xs text-text-muted">Ámbito de control</span>
            <span class="text-sm uppercase text-text">{{ v(indicador.nivelMedicion) }}</span>
          </div>

          <!-- Producto -->
          @if (indicador.productoCodigo || indicador.productoNombre) {
            <div class="flex flex-col gap-siaf-xs">
              <h3 class="m-0 text-sm font-bold text-text">Producto</h3>
              <div class="grid gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] border-l-4 border-l-[var(--sys-color-bg-brand-primary)] px-siaf-lg py-siaf-md md:grid-cols-[200px_1fr]">
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Código producto</span>
                  <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.productoCodigo) }}</strong>
                </div>
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Nombre producto</span>
                  <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.productoNombre) }}</strong>
                </div>
              </div>
            </div>
          }

          <!-- Definición del indicador (plegable, abierto) -->
          <section class="flex flex-col rounded-siaf-sm border border-[var(--sys-color-divider-strong)] bg-surface">
            <button
              class="flex w-full items-center gap-siaf-sm px-siaf-md py-siaf-sm text-left transition hover:bg-surface-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
              type="button"
              [attr.aria-expanded]="estaAbierta('definicion')"
              (click)="toggleSeccion('definicion')"
            >
              <siaf-icon [name]="estaAbierta('definicion') ? 'expand_less' : 'expand_more'" [size]="24" />
              <h3 class="m-0 min-w-0 flex-1 text-sm font-bold text-text">Definición del indicador</h3>
            </button>
            @if (estaAbierta('definicion')) {
              <div class="flex flex-col gap-siaf-md border-t border-[var(--sys-color-divider-default)] p-siaf-md">
                <div class="grid gap-siaf-md md:grid-cols-3">
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Dimensión de desempeño</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.dimension) }}</span>
                  </div>
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Unidad de medida</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.unidadMedida) }}</span>
                  </div>
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Sentido del indicador</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.sentido) }}</span>
                  </div>
                </div>
                <div class="grid gap-siaf-md md:grid-cols-3">
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Periodicidad</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.periodicidad) }}</span>
                  </div>
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Tipo de Fuente de Datos</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.tipoFuente) }}</span>
                  </div>
                </div>

                <!-- Fuente de datos -->
                <div class="flex flex-col gap-siaf-xs">
                  <h4 class="m-0 text-sm font-bold text-text">Fuente de datos</h4>
                  <div class="rounded-siaf-md border border-[var(--sys-color-divider-default)] border-l-4 border-l-[var(--sys-color-bg-brand-primary)] px-siaf-lg py-siaf-md">
                    <div class="flex flex-col gap-siaf-xxs">
                      <span class="text-[11px] font-medium uppercase tracking-[0.5px] text-text-muted">Nombre fuente de datos</span>
                      <strong class="text-sm font-bold uppercase text-text">{{ v(indicador.fuenteDatos) }}</strong>
                    </div>
                  </div>
                </div>

                <!-- Método de cálculo -->
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-xs text-text-muted">Método de cálculo</span>
                  <span class="whitespace-pre-line text-sm uppercase text-text">{{ v(indicador.formula) }}</span>
                </div>
              </div>
            }
          </section>

          <!-- Consideraciones técnicas (plegable, abierto) -->
          <section class="flex flex-col rounded-siaf-sm border border-[var(--sys-color-divider-strong)] bg-surface">
            <button
              class="flex w-full items-center gap-siaf-sm px-siaf-md py-siaf-sm text-left transition hover:bg-surface-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
              type="button"
              [attr.aria-expanded]="estaAbierta('consideraciones')"
              (click)="toggleSeccion('consideraciones')"
            >
              <siaf-icon [name]="estaAbierta('consideraciones') ? 'expand_less' : 'expand_more'" [size]="24" />
              <h3 class="m-0 min-w-0 flex-1 text-sm font-bold text-text">Consideraciones técnicas</h3>
            </button>
            @if (estaAbierta('consideraciones')) {
              <div class="flex flex-col gap-siaf-md border-t border-[var(--sys-color-divider-default)] p-siaf-md">
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-xs text-text-muted">Limitación</span>
                  <span class="whitespace-pre-line text-sm uppercase text-text">{{ v(indicador.limitacion) }}</span>
                </div>
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-xs text-text-muted">Supuesto</span>
                  <span class="whitespace-pre-line text-sm uppercase text-text">{{ v(indicador.supuestos) }}</span>
                </div>
                <div class="flex flex-col gap-siaf-xxs">
                  <span class="text-xs text-text-muted">Precisiones técnicas</span>
                  <span class="whitespace-pre-line text-sm uppercase text-text">{{ v(indicador.precisiones) }}</span>
                </div>
              </div>
            }
          </section>

          <!-- Cobertura y desagregación geográfica (plegable, abierto) -->
          <section class="flex flex-col rounded-siaf-sm border border-[var(--sys-color-divider-strong)] bg-surface">
            <button
              class="flex w-full items-center gap-siaf-sm px-siaf-md py-siaf-sm text-left transition hover:bg-surface-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
              type="button"
              [attr.aria-expanded]="estaAbierta('cobertura')"
              (click)="toggleSeccion('cobertura')"
            >
              <siaf-icon [name]="estaAbierta('cobertura') ? 'expand_less' : 'expand_more'" [size]="24" />
              <h3 class="m-0 min-w-0 flex-1 text-sm font-bold text-text">Cobertura y desagregación geográfica</h3>
            </button>
            @if (estaAbierta('cobertura')) {
              <div class="flex flex-col gap-siaf-md border-t border-[var(--sys-color-divider-default)] p-siaf-md">
                <div class="grid gap-siaf-md md:grid-cols-2">
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Alcance geográfico</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.alcanceGeografico) }}</span>
                  </div>
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Nivel responsable del registro</span>
                    <span class="text-sm uppercase text-text">{{ v(indicador.nivelResponsable) }}</span>
                  </div>
                </div>
                <div class="grid gap-siaf-md md:grid-cols-2">
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Ámbito geográfico</span>
                    @if (ambitos.length) {
                      <div class="flex flex-wrap gap-siaf-xs">
                        @for (ambito of ambitos; track ambito) {
                          <span class="inline-flex items-center rounded-siaf-md border border-[var(--sys-color-border-states-enabled)] px-siaf-xs py-0 text-sm uppercase text-text">{{ ambito }}</span>
                        }
                      </div>
                    } @else {
                      <span class="text-sm text-text-muted">--</span>
                    }
                  </div>
                  <div class="flex flex-col gap-siaf-xxs">
                    <span class="text-xs text-text-muted">Área geográfica</span>
                    @if (areas.length) {
                      <div class="flex flex-wrap gap-siaf-xs">
                        @for (area of areas; track area) {
                          <span class="inline-flex items-center rounded-siaf-md border border-[var(--sys-color-border-states-enabled)] px-siaf-xs py-0 text-sm uppercase text-text">{{ area }}</span>
                        }
                      </div>
                    } @else {
                      <span class="text-sm text-text-muted">--</span>
                    }
                  </div>
                </div>
              </div>
            }
          </section>

          <!-- Sintaxis (plegable, abierto) -->
          <section class="flex flex-col rounded-siaf-sm border border-[var(--sys-color-divider-strong)] bg-surface">
            <button
              class="flex w-full items-center gap-siaf-sm px-siaf-md py-siaf-sm text-left transition hover:bg-surface-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sys-color-border-states-focus)]"
              type="button"
              [attr.aria-expanded]="estaAbierta('sintaxis')"
              (click)="toggleSeccion('sintaxis')"
            >
              <siaf-icon [name]="estaAbierta('sintaxis') ? 'expand_less' : 'expand_more'" [size]="24" />
              <h3 class="m-0 min-w-0 flex-1 text-sm font-bold text-text">Sintaxis</h3>
            </button>
            @if (estaAbierta('sintaxis')) {
              <div class="flex flex-col gap-siaf-lg border-t border-[var(--sys-color-divider-default)] p-siaf-md">
                <!-- Diccionario de datos del indicador -->
                <div class="flex flex-col gap-siaf-sm">
                  <h4 class="m-0 text-sm font-bold text-text">Diccionario de datos del indicador</h4>
                  <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
                    <table class="w-full min-w-[720px] border-collapse bg-surface text-sm">
                      <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                        <tr>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Variable</th>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Descripción</th>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Fuente de datos</th>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Tipo variable</th>
                        </tr>
                      </thead>
                      <tbody class="uppercase">
                        @for (fila of indicador.variables; track $index) {
                          <tr class="border-b border-[var(--sys-color-divider-default)]">
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.variable) }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.descripcion) }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.fuente) }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.tipoVariable) }}</td>
                          </tr>
                        } @empty {
                          <tr><td class="px-siaf-md py-siaf-sm text-text-muted" colspan="4">Sin registros.</td></tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Validaciones -->
                <div class="flex flex-col gap-siaf-sm">
                  <h4 class="m-0 text-sm font-bold text-text">Validaciones</h4>
                  <div class="overflow-x-auto rounded-siaf-md border border-[var(--sys-color-divider-default)]">
                    <table class="w-full min-w-[560px] border-collapse bg-surface text-sm">
                      <thead class="bg-[var(--sys-color-bg-surfaces-surface-low)] text-[11px] font-bold uppercase tracking-[0.5px] text-text-muted">
                        <tr>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Elemento</th>
                          <th class="border-b border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm text-left">Descripción</th>
                        </tr>
                      </thead>
                      <tbody class="uppercase">
                        @for (fila of indicador.validaciones; track $index) {
                          <tr class="border-b border-[var(--sys-color-divider-default)]">
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.elemento) }}</td>
                            <td class="px-siaf-md py-siaf-sm">{{ v(fila.descripcion) }}</td>
                          </tr>
                        } @empty {
                          <tr><td class="px-siaf-md py-siaf-sm text-text-muted" colspan="2">Sin registros.</td></tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Código comentado -->
                <div class="flex flex-col gap-siaf-sm">
                  <h4 class="m-0 text-sm font-bold text-text">Código comentado</h4>
                  @if (indicador.codigoComentado; as archivo) {
                    <div class="flex items-center gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm">
                      <siaf-icon name="description" [size]="24" />
                      <div class="min-w-0 flex-1">
                        <p class="m-0 truncate text-sm text-text">{{ archivo.nombre }}</p>
                        <p class="m-0 text-xs text-text-muted">{{ archivo.tamano }}</p>
                      </div>
                      <siaf-button variant="text" size="md" icon="download" [iconOnly]="true" ariaLabel="Descargar" siafTooltip="Descargar" />
                    </div>
                  } @else {
                    <p class="m-0 text-sm text-text-muted">No se adjuntó archivo.</p>
                  }
                </div>
              </div>
            }
          </section>

          <!-- Vigencia en procesos -->
          <div class="flex flex-col gap-siaf-md">
            <h3 class="m-0 text-sm font-bold uppercase tracking-[0.02px] text-text">Vigencia en procesos</h3>
            <div class="grid gap-siaf-md md:grid-cols-3">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Programación (P)</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.programacion) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Gestión (G)</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.gestion) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Evaluación (E)</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.evaluacion) }}</span>
              </div>
            </div>
          </div>

          <!-- Medición -->
          <div class="flex flex-col gap-siaf-md">
            <h3 class="m-0 text-sm font-bold uppercase tracking-[0.02px] text-text">Medición</h3>
            <div class="grid gap-siaf-md md:grid-cols-2">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Año de inicio de medición</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.anioInicio) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Año de fin de medición</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.anioFin) }}</span>
              </div>
            </div>
          </div>

          <!-- Vigencia -->
          <div class="flex flex-col gap-siaf-md">
            <h3 class="m-0 text-sm font-bold uppercase tracking-[0.02px] text-text">Vigencia</h3>
            <div class="grid items-start gap-siaf-md md:grid-cols-[auto_1fr_1fr]">
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Estado</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.estado) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Fecha desde</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.fechaDesde) }}</span>
              </div>
              <div class="flex flex-col gap-siaf-xxs">
                <span class="text-xs text-text-muted">Fecha hasta</span>
                <span class="text-sm uppercase text-text">{{ v(indicador.fechaHasta) }}</span>
              </div>
            </div>
          </div>

          <!-- Documento de sustento de solicitud -->
          <div class="flex flex-col gap-siaf-sm">
            <h3 class="m-0 text-sm font-bold uppercase tracking-[0.02px] text-text">Documento de sustento de solicitud</h3>
            @if (indicador.sustento; as archivo) {
              <div class="flex items-center gap-siaf-md rounded-siaf-md border border-[var(--sys-color-divider-default)] px-siaf-md py-siaf-sm">
                <siaf-icon name="description" [size]="24" />
                <div class="min-w-0 flex-1">
                  <p class="m-0 truncate text-sm text-text">{{ archivo.nombre }}</p>
                  <p class="m-0 text-xs text-text-muted">{{ archivo.tamano }}</p>
                </div>
                <siaf-button variant="text" size="md" icon="download" [iconOnly]="true" ariaLabel="Descargar" siafTooltip="Descargar" />
              </div>
            } @else {
              <p class="m-0 text-sm text-text-muted">No se adjuntó archivo.</p>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndicadorDesempenoDetalleVistaComponent {
  @Input({ required: true }) indicador!: IndicadorDetalleResumen;
  @Output() back = new EventEmitter<void>();

  // Migas como el resto del proceso: Inicio › Catálogo de indicadores de desempeño › Registro.
  readonly breadcrumbs: BreadcrumbItem[] = [
    { label: 'Inicio', href: '/panel' },
    { label: PROCESS_LABEL, href: PROCESS_ROUTE },
    { label: 'Registro' },
  ];

  /** Ids de las secciones plegables abiertas. Por defecto todas abiertas; cada una se pliega de forma independiente. */
  readonly seccionesAbiertas = signal<ReadonlySet<string>>(new Set(['definicion', 'consideraciones', 'cobertura', 'sintaxis']));
  /** Indica si la sección está abierta. */
  estaAbierta(id: string): boolean {
    return this.seccionesAbiertas().has(id);
  }
  /** Alterna la sección indicada sin afectar a las demás. */
  toggleSeccion(id: string): void {
    this.seccionesAbiertas.update((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** Muestra el valor o un guion cuando está vacío. */
  v(valor: string): string {
    return valor?.trim() ? valor : '--';
  }

  /** Ámbitos geográficos distintos, para pintarlos como etiquetas (chips). */
  get ambitos(): string[] {
    return [...new Set((this.indicador.desagregaciones ?? []).map((d) => d.ambito).filter(Boolean))];
  }

  /** Áreas geográficas distintas de la desagregación, para pintarlas como etiquetas (chips). */
  get areas(): string[] {
    return [...new Set((this.indicador.desagregaciones ?? []).map((d) => d.area).filter(Boolean))];
  }
}
