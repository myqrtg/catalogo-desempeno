import type { CreateDocumentProcessOption } from '../../../../shared/components/create-document/create-document.component';

/**
 * Rutas, ids y textos del proceso «Catálogo de unidades de medida» (catálogo auxiliar del indicador de desempeño).
 * Los ids existen en `DEFAULT_PROCESS_TREE` (shared/utils/process-tree.util.ts).
 */
export const PROCESS_ROUTE = '/procesos/catalogo-unidades-medida';
export const REQUEST_SEGMENT = 'solicitud';
export const REQUEST_ROUTE = `${PROCESS_ROUTE}/${REQUEST_SEGMENT}`;

/** Hoja del árbol de procesos: base de las migas de pan. */
export const PROCESS_ID = 'catalogo-unidades-medida';
export const PROCESS_LABEL = 'Catálogo de unidades de medida';

/** Documento del proceso (el que ofrece «Crear documento»). */
export const NOMBRE_DOCUMENTO = 'Solicitud de catálogo de unidades de medida';

/** Tipos de acción admitidos: el catálogo auxiliar no tiene Anulación (se inactiva con una Modificación). */
export const TIPOS_ACCION = ['Creación', 'Modificación'];

/** Sistema y entidad que muestra la lista de documentos (dato de demostración). */
export const SISTEMA = 'Presupuesto';
export const ENTIDAD = 'MEF Ministerio de Economía y Finanzas';
export const ORGANO_RECTOR = 'DIRECCIÓN GENERAL DE PRESUPUESTO PÚBLICO';
/** Unidad organizacional que registra y procesa las solicitudes (Rol Creador con perfil DCGP-DGPP). */
export const UNIDAD_ORGANIZACIONAL = 'DIRECCIÓN DE CALIDAD DEL GASTO PÚBLICO DE LA DIRECCIÓN GENERAL DE PRESUPUESTO PÚBLICO';

/** Opción del panel «Crear documento» de la pestaña Documentos. */
export const CREATE_DOCUMENT_OPTIONS: CreateDocumentProcessOption[] = [
  {
    id: PROCESS_ID,
    label: PROCESS_LABEL,
    route: REQUEST_ROUTE,
    documents: [NOMBRE_DOCUMENTO],
    documentOptions: [{ label: NOMBRE_DOCUMENTO, route: REQUEST_ROUTE, actionTypes: TIPOS_ACCION }],
    actionTypes: TIPOS_ACCION,
  },
];
