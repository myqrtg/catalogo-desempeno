import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { DocumentsRecordsPageComponent } from '../../../../../shared/components/documents-records-page/documents-records-page.component';
import type { DocumentHistoryRow } from '../../../../../shared/components/document-history-panel/document-history-panel.component';
import type { DocumentsRecordsConfig, DocumentsRecordsRow } from '../../../../../shared/types/documents-records.types';
import { FUENTES_DATOS_DOCUMENTS_CONFIG } from '../../config/fuentes-datos-documents.config';
import { ENTIDAD, NOMBRE_DOCUMENTO, REQUEST_ROUTE, SISTEMA, UNIDAD_ORGANIZACIONAL } from '../../config/fuentes-datos.rutas';
import { FuentesDatosStore, formatoFecha, formatoFechaHora } from '../../state/fuentes-datos.store';
import { FuenteDatosHistoryPanelComponent } from './fuente-datos-history-panel.component';

const TIPO_ACCION = { creacion: 'Creación', modificacion: 'Modificación' } as const;

/**
 * «Documentos y registros» del Catálogo de fuentes de datos (prototipo con estado en memoria).
 * Documentos: las solicitudes de Creación y Modificación. Registros: las fuentes de datos del catálogo.
 */
@Component({
  selector: 'siaf-fuentes-datos-documents',
  standalone: true,
  imports: [DocumentsRecordsPageComponent, FuenteDatosHistoryPanelComponent],
  template: `
    <siaf-documents-records-page [config]="pageConfig()" (recordHistoryRequested)="abrirHistorialRegistro($event)" />
    <siaf-fuente-datos-history-panel [open]="historialAbierto()" [fuenteId]="fuenteHistorial()" (closed)="historialAbierto.set(false)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuentesDatosDocumentsComponent {
  private readonly store = inject(FuentesDatosStore);

  /** Historial del registro (pestaña Registros). */
  readonly historialAbierto = signal(false);
  readonly fuenteHistorial = signal<string | null>(null);

  abrirHistorialRegistro(fila: DocumentsRecordsRow): void {
    this.fuenteHistorial.set(String(fila['recordId'] ?? ''));
    this.historialAbierto.set(true);
  }

  readonly pageConfig = computed((): DocumentsRecordsConfig => {
    const documentRows: DocumentsRecordsRow[] = this.store.solicitudes().map((s) => ({
      document: NOMBRE_DOCUMENTO,
      documentId: s.id,
      number: s.numero,
      actionType: TIPO_ACCION[s.tipoAccion],
      status: s.estado,
      system: SISTEMA,
      date: formatoFecha(s.fechaRegistro),
      entity: ENTIDAD,
      creator: s.creador,
      subject: s.datos.codigo ? `${s.datos.codigo} · ${s.datos.nombre}` : s.datos.nombre,
      linkRoute: `${REQUEST_ROUTE}/${s.id}`,
    }));

    const recordRows: DocumentsRecordsRow[] = this.store.registros().map((r) => {
      const origen = this.store.obtener(r.documentoId);
      return {
        recordId: r.id,
        codigo: r.codigo,
        tipo: r.tipo,
        nombre: r.nombre,
        vigencia: r.vigente ? 'Sí' : 'No',
        fechaDesde: formatoFecha(r.fechaDesde),
        fechaHasta: formatoFecha(r.fechaHasta),
        // El catálogo auxiliar no tiene Anulación: el registro sigue activo y la vigencia indica si se puede usar.
        status: 'Activo',
        // Documento: la última solicitud aceptada que creó o modificó el registro (también arma su historial).
        number: origen?.numero ?? '',
        descripcion: NOMBRE_DOCUMENTO,
        document: NOMBRE_DOCUMENTO,
        documentId: r.documentoId,
        actionType: origen ? TIPO_ACCION[origen.tipoAccion] : 'Creación',
        linkRoute: `${REQUEST_ROUTE}/${r.documentoId}`,
      };
    }).sort((a, b) => String(a['codigo']).localeCompare(String(b['codigo'])));

    return {
      ...FUENTES_DATOS_DOCUMENTS_CONFIG,
      documentRows,
      recordRows,
      // El historial sale del estado en memoria, sin consultar la API de solicitudes.
      buildDocumentHistory: (row) => this.historial(String(row['documentId'] ?? '')),
    };
  });

  private historial(solicitudId: string): Record<string, unknown> | null {
    const s = this.store.obtener(solicitudId);
    if (!s) return null;
    const staticRows: DocumentHistoryRow[] = [...s.historial].reverse().map((h) => {
      const [fecha, hora] = formatoFechaHora(h.fecha).split(' ');
      // El panel muestra «rol» en la columna Unidad organizacional y reconoce los estados en mayúsculas.
      return { usuario: h.usuario, rol: UNIDAD_ORGANIZACIONAL, fecha, hora, estado: h.estado.toUpperCase(), comentario: '' };
    });
    return {
      attributesTitle: 'Datos de la fuente de datos',
      attributes: [
        { label: 'Código', value: s.datos.codigo || 'Por asignar' },
        { label: 'Tipo de fuente de datos', value: s.datos.tipo },
        { label: 'Nombre', value: s.datos.nombre },
        { label: 'Estado de vigencia', value: s.datos.vigente ? 'Sí' : 'No' },
      ],
      staticRows,
    };
  }
}
