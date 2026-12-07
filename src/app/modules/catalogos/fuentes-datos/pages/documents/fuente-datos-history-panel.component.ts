import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, inject, signal } from '@angular/core';

import { ActionTrackerComponent, ActionTrackerSummary } from '../../../../../shared/ui/action-tracker/action-tracker.component';
import { FocoDirective } from '../../../../../shared/ui/foco/foco.directive';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { RecordStatusTagComponent } from '../../../../../shared/ui/record-status-tag/record-status-tag.component';
import { SidePanelAnimacion } from '../../../../../shared/ui/side-panel-animacion';
import { StepItem, StepsComponent } from '../../../../../shared/ui/steps/steps.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { NOMBRE_DOCUMENTO } from '../../config/fuentes-datos.rutas';
import { FuentesDatosStore, VersionRegistro, formatoFecha, formatoFechaHora } from '../../state/fuentes-datos.store';

const TIPO_ACCION = { creacion: 'Creación', modificacion: 'Modificación' } as const;

/**
 * «Historial del registro» de una fuente de datos (pestaña Registros). A la izquierda, una tarjeta por cada solicitud
 * aceptada (la Creación y sus Modificaciones), de la más reciente a la más antigua; a la derecha, lo que dejó vigente la
 * versión elegida: documento, código, tipo, nombre, vigencia y la trazabilidad de esa solicitud.
 */
@Component({
  selector: 'siaf-fuente-datos-history-panel',
  standalone: true,
  imports: [ActionTrackerComponent, FocoDirective, IconComponent, NgTemplateOutlet, RecordStatusTagComponent, StepsComponent, TooltipDirective],
  template: `
    @if (anim.visible()) {
      <section class="siaf-sidepanel-overlay fixed inset-y-0 left-0 right-0 z-50 bg-black/55 pl-0 lg:pl-[65px]" [class.cerrando]="anim.cerrando()" aria-modal="true" role="dialog" aria-labelledby="fuente-historial-titulo" (click)="closed.emit()">
        <aside class="flex h-screen w-full flex-col overflow-hidden bg-surface text-text shadow-siaf-lg lg:rounded-l-siaf-md" [siafFoco]="open" (siafFocoEscape)="closed.emit()" (click)="$event.stopPropagation()">
          <header class="flex h-14 shrink-0 items-center gap-siaf-xs px-siaf-md">
            <h2 id="fuente-historial-titulo" class="m-0 min-w-0 flex-1 text-base font-bold uppercase leading-normal tracking-[0.02px] text-text">Historial del registro</h2>
            <button class="inline-flex size-10 items-center justify-center rounded-siaf-md text-text transition hover:bg-surface-muted active:bg-[var(--sys-color-bg-states-light-pressed)]" type="button" aria-label="Cerrar historial del registro" (click)="closed.emit()">
              <siaf-icon name="close" [size]="24" />
            </button>
          </header>

          <div class="min-h-0 flex-1 overflow-y-auto bg-surface">
            <div class="mx-auto grid min-h-full w-full max-w-[1160px] grid-cols-1 gap-[64px] px-siaf-md py-siaf-md sm:px-siaf-xl lg:grid-cols-[230px_minmax(0,890px)] lg:px-0">
              <aside class="hidden lg:block">
                <siaf-steps class="sticky top-siaf-md block" variant="cards" [steps]="tarjetas()" [activeStep]="elegida()" (activeStepChange)="elegida.set($event)" />
              </aside>

              @if (version(); as v) {
                <section class="flex min-w-0 flex-col gap-siaf-sm">
                  <!-- Documento de la versión elegida -->
                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface px-siaf-lg py-siaf-md">
                    <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Documento', valor: documento }" />
                    <div class="mt-siaf-lg grid gap-siaf-md md:grid-cols-3">
                      <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Nro de documento', valor: v.solicitud.numero }" />
                      <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Tipo de acción', valor: tipoAccion(v) }" />
                      <div class="flex min-w-0 flex-col gap-siaf-xxs">
                        <span class="text-[11px] font-medium uppercase leading-none tracking-[0.66px] text-text-muted">Estado del registro</span>
                        <siaf-record-status-tag status="Activo" size="small" />
                      </div>
                    </div>
                  </section>

                  <!-- Detalle de la fuente de datos en esa versión -->
                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface px-siaf-xl py-siaf-xl">
                    <h2 class="m-0 mb-siaf-xl text-base font-bold uppercase leading-normal tracking-[0.02px] text-text">Detalle de fuente de datos</h2>
                    <div class="flex flex-col gap-siaf-xl">
                      <section class="flex flex-col gap-siaf-md">
                        <h3 class="m-0 text-sm font-bold uppercase leading-normal tracking-[0.02px] text-text">Detalles del catálogo</h3>
                        <div class="relative rounded-siaf-md border border-[var(--sys-color-divider-strong)] px-siaf-lg py-siaf-sm">
                          <span class="absolute left-0 top-5 h-6 w-[3px] rounded-r bg-brand-primary" aria-hidden="true"></span>
                          <div class="grid gap-siaf-md md:grid-cols-[120px_220px_1fr]">
                            <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Código', valor: v.codigo }" />
                            <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Tipo de fuente de datos', valor: v.tipo }" />
                            <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Nombre de la fuente de datos', valor: v.nombre }" />
                          </div>
                        </div>
                      </section>

                      <section class="flex flex-col gap-siaf-md">
                        <h3 class="m-0 text-sm font-bold uppercase leading-normal tracking-[0.02px] text-text">Vigencia</h3>
                        <div class="grid gap-siaf-md md:grid-cols-3">
                          <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Estado', valor: v.vigente ? 'Sí' : 'No', normal: true }" />
                          <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Fecha desde', valor: fecha(v.fechaDesde), normal: true }" />
                          <ng-container [ngTemplateOutlet]="campo" [ngTemplateOutletContext]="{ label: 'Fecha hasta', valor: fecha(v.fechaHasta) || '--/--/----', normal: true }" />
                        </div>
                      </section>
                    </div>
                  </section>

                  <!-- Trazabilidad de la solicitud de esa versión -->
                  <section class="rounded-siaf-md border border-[var(--sys-color-divider-strong)] bg-surface">
                    <siaf-action-tracker [summaryItems]="trazabilidad()" />
                  </section>
                </section>
              }
            </div>
          </div>

          <ng-template #campo let-label="label" let-valor="valor" let-normal="normal">
            <div class="min-w-0">
              <span class="block text-[11px] font-medium uppercase leading-none tracking-[0.66px] text-text-muted">{{ label }}</span>
              <span class="mt-siaf-xs block text-sm leading-normal text-text sm:truncate" [class.font-bold]="!normal" siafTooltip>{{ valor || '--' }}</span>
            </div>
          </ng-template>
        </aside>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuenteDatosHistoryPanelComponent implements OnChanges {
  private readonly store = inject(FuentesDatosStore);

  @Input() open = false;
  /** Id de la fuente de datos (registro) cuyo historial se muestra. */
  @Input() set fuenteId(valor: string | null) {
    this._fuenteId.set(valor);
  }
  @Output() closed = new EventEmitter<void>();

  readonly documento = NOMBRE_DOCUMENTO;
  readonly anim = new SidePanelAnimacion();
  private readonly _fuenteId = signal<string | null>(null);

  readonly versiones = computed<VersionRegistro[]>(() => {
    const id = this._fuenteId();
    return id ? this.store.historialRegistro(id) : [];
  });
  /** Tarjeta elegida (1 = la más reciente, arriba). */
  readonly elegida = signal(1);
  readonly version = computed(() => this.versiones()[this.elegida() - 1] ?? null);

  readonly tarjetas = computed<StepItem[]>(() =>
    this.versiones().map((v) => {
      const [fecha, hora] = formatoFechaHora(v.solicitud.historial.find((h) => h.estado === 'Aceptado')?.fecha ?? v.solicitud.fechaRegistro).split(' ');
      return {
        label: TIPO_ACCION[v.solicitud.tipoAccion],
        fields: [
          { label: 'N° documento', value: v.solicitud.numero, weight: 'bold' as const },
          { label: 'Tipo de acción', value: TIPO_ACCION[v.solicitud.tipoAccion], weight: 'bold' as const },
          // Año corto (dd/mm/aa), como el diseño: cabe en la tarjeta sin cortarse.
          { label: 'Fecha', value: `${fecha.slice(0, 6)}${fecha.slice(8)}   ${hora}`, weight: 'bold' as const },
        ],
      };
    }),
  );

  readonly trazabilidad = computed<ActionTrackerSummary[]>(() => {
    const historial = this.version()?.solicitud.historial ?? [];
    const hito = (estado: string, label: string): ActionTrackerSummary => {
      const h = [...historial].reverse().find((x) => x.estado === estado);
      return { label, actionBy: h ? h.usuario.toUpperCase() : '', date: h ? formatoFechaHora(h.fecha) : '' };
    };
    return [hito('Elaborado', 'Elaborado por'), hito('Verificado', 'Verificado por'), hito('Aceptado', 'Aceptado por')];
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open']) {
      this.anim.actualizar(this.open);
      if (this.open) this.elegida.set(1);
    }
  }

  tipoAccion(v: VersionRegistro): string {
    return TIPO_ACCION[v.solicitud.tipoAccion];
  }

  fecha(iso: string | null): string {
    return formatoFecha(iso);
  }
}
