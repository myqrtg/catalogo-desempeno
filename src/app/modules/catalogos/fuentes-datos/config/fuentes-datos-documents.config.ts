import type {
  DocumentsRecordsColumn,
  DocumentsRecordsConfig,
  DocumentsRecordsFilterOption,
  DocumentsRecordsMenuOption,
} from '../../../../shared/types/documents-records.types';
import { buildProcessBreadcrumbs } from '../../../../shared/utils/breadcrumbs.util';
import { CREATE_DOCUMENT_OPTIONS, NOMBRE_DOCUMENTO, PROCESS_ID, PROCESS_LABEL, PROCESS_ROUTE, REQUEST_ROUTE, TIPOS_ACCION } from './fuentes-datos.rutas';

/**
 * Configuración de «Documentos y registros» del Catálogo de fuentes de datos. La pantalla la pinta
 * `siaf-documents-records-page`: aquí solo van columnas, filtros y opciones.
 */

const ESTADOS_DOCUMENTO = ['Elaborado', 'Verificado', 'Aceptado', 'Eliminado'];

const documentColumns: DocumentsRecordsColumn[] = [
  { key: 'document', label: 'Documento', visibility: 'visible', group: 'default', widthClass: 'w-[380px]', kind: 'document-link' },
  { key: 'number', label: 'Número', visibility: 'visible', group: 'default', widthClass: 'w-[140px]' },
  { key: 'actionType', label: 'Tipo de acción', visibility: 'visible', group: 'default', widthClass: 'w-[160px]' },
  { key: 'status', label: 'Estado', visibility: 'visible', group: 'default', widthClass: 'w-[150px]', kind: 'flow-status' },
  { key: 'system', label: 'Sistema', visibility: 'visible', group: 'default', widthClass: 'w-[180px]' },
  { key: 'date', label: 'Fecha de registro', visibility: 'visible', group: 'default', widthClass: 'w-[170px]' },
  { key: 'entity', label: 'Entidad', visibility: 'visible', group: 'default', widthClass: 'w-[320px]' },
  { key: 'creator', label: 'Creador', visibility: 'hidden', group: 'more', widthClass: 'w-[240px]' },
  { key: 'subject', label: 'Fuente de datos', visibility: 'hidden', group: 'more', widthClass: 'w-[240px]' },
];

const recordColumns: DocumentsRecordsColumn[] = [
  { key: 'codigo', label: 'Código', visibility: 'visible', group: 'default', widthClass: 'w-[110px]' },
  { key: 'tipo', label: 'Tipo de fuente de datos', visibility: 'visible', group: 'default', widthClass: 'w-[220px]' },
  { key: 'nombre', label: 'Nombre', visibility: 'visible', group: 'default', widthClass: 'min-w-[320px]' },
  { key: 'vigencia', label: 'Estado', visibility: 'visible', group: 'default', widthClass: 'w-[100px]', align: 'center', headerGroup: 'Vigencia' },
  { key: 'fechaDesde', label: 'Fecha desde', visibility: 'visible', group: 'default', widthClass: 'w-[140px]', align: 'center', headerGroup: 'Vigencia' },
  { key: 'fechaHasta', label: 'Fecha hasta', visibility: 'visible', group: 'default', widthClass: 'w-[140px]', align: 'center', headerGroup: 'Vigencia' },
  { key: 'status', label: 'Estado del registro', visibility: 'visible', group: 'default', widthClass: 'w-[170px]', align: 'center', kind: 'record-status' },
  { key: 'number', label: 'Número', visibility: 'visible', group: 'default', widthClass: 'w-[110px]', headerGroup: 'Documento' },
  { key: 'descripcion', label: 'Descripción', visibility: 'visible', group: 'default', widthClass: 'w-[300px]', headerGroup: 'Documento' },
];

const fieldsMenuOptions: DocumentsRecordsMenuOption[] = [
  { label: 'Documento' },
  { label: 'Tipo de acción' },
  { label: 'Estado' },
  { label: 'Fecha de registro', hasChildren: true },
  { label: 'Entidad' },
];

const filterCampoOptions: DocumentsRecordsFilterOption[] = [
  { label: 'Número', value: 'number' },
  { label: 'Tipo de acción', value: 'actionType' },
  { label: 'Estado', value: 'status' },
  { label: 'Fecha', value: 'date' },
];

const filterValorOptions: DocumentsRecordsFilterOption[] = [
  ...ESTADOS_DOCUMENTO.map((e) => ({ label: e, value: e })),
  ...TIPOS_ACCION.map((t) => ({ label: t, value: t })),
];

export const FUENTES_DATOS_DOCUMENTS_CONFIG: DocumentsRecordsConfig = {
  title: PROCESS_LABEL,
  processId: PROCESS_ID,
  defaultRequestRoute: REQUEST_ROUTE,
  createDocumentOptions: CREATE_DOCUMENT_OPTIONS,
  breadcrumbs: buildProcessBreadcrumbs(PROCESS_ID, PROCESS_ROUTE, 'Documentos y registros'),
  documentRows: [],
  recordRows: [],
  documentColumns,
  recordColumns,
  documentTableMinWidthClass: 'min-w-[1500px]',
  recordTableMinWidthClass: 'min-w-[1600px]',
  recordTrackKey: 'recordId',
  recordHistoryDocumentLabel: NOMBRE_DOCUMENTO,
  // El historial del registro (versiones de la fuente) lo pinta la página del proceso.
  recordHistoryKind: 'externo',
  flujoPropio: true,
  statusFilterOptions: ESTADOS_DOCUMENTO,
  actionTypeFilterOptions: TIPOS_ACCION,
  filterCampoOptions,
  filterValorOptions,
  fieldsMenuOptions,
  recordFilter1Label: 'Estado de vigencia',
  recordFilter1Key: 'vigencia',
  recordFilter1Options: ['Sí', 'No'],
  recordFilter2Label: 'Tipo de fuente de datos',
  recordFilter2Key: 'tipo',
  recordFilter2Options: ['Registros Administrativos', 'INEI', 'Ambos'],
  recordFilterCampoOptions: [
    { label: 'Estado de vigencia', value: 'vigencia' },
    { label: 'Código', value: 'codigo' },
    { label: 'Tipo de fuente de datos', value: 'tipo' },
    { label: 'Nombre', value: 'nombre' },
  ],
  recordFilterValorOptions: [
    { label: 'Sí', value: 'Sí' },
    { label: 'No', value: 'No' },
  ],
};
