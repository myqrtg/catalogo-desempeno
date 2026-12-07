import { Routes } from '@angular/router';

/** Procesos del área «Clasificadores y catálogos». */
export const CATALOGOS_ROUTES: Routes = [
  {
    path: 'procesos/catalogo-indicadores-desempeno/solicitud',
    loadComponent: () =>
      import('./indicadores-desempeno/pages/solicitud/indicador-desempeno-request.component').then(
        (m) => m.IndicadorDesempenoRequestComponent,
      ),
  },
  // ── Catálogo de unidades de medida (catálogo auxiliar del indicador de desempeño) ──
  {
    path: 'procesos/catalogo-unidades-medida',
    loadComponent: () =>
      import('./unidades-medida/pages/documents/unidades-medida-documents.component').then(
        (m) => m.UnidadesMedidaDocumentsComponent,
      ),
    data: { roles: ['creator'] },
  },
  {
    path: 'procesos/catalogo-unidades-medida/solicitud',
    loadComponent: () =>
      import('./unidades-medida/pages/solicitud/unidad-medida-request.component').then(
        (m) => m.UnidadMedidaRequestComponent,
      ),
    data: { roles: ['creator'] },
  },
  {
    path: 'procesos/catalogo-unidades-medida/solicitud/:id',
    loadComponent: () =>
      import('./unidades-medida/pages/solicitud/unidad-medida-request.component').then(
        (m) => m.UnidadMedidaRequestComponent,
      ),
    data: { roles: ['creator'] },
  },
  // ── Catálogo de fuentes de datos (catálogo auxiliar del indicador de desempeño) ──
  {
    path: 'procesos/catalogo-fuentes-datos',
    loadComponent: () =>
      import('./fuentes-datos/pages/documents/fuentes-datos-documents.component').then(
        (m) => m.FuentesDatosDocumentsComponent,
      ),
    data: { roles: ['creator'] },
  },
  {
    path: 'procesos/catalogo-fuentes-datos/solicitud',
    loadComponent: () =>
      import('./fuentes-datos/pages/solicitud/fuente-datos-request.component').then(
        (m) => m.FuenteDatosRequestComponent,
      ),
    data: { roles: ['creator'] },
  },
  {
    path: 'procesos/catalogo-fuentes-datos/solicitud/:id',
    loadComponent: () =>
      import('./fuentes-datos/pages/solicitud/fuente-datos-request.component').then(
        (m) => m.FuenteDatosRequestComponent,
      ),
    data: { roles: ['creator'] },
  },
];
