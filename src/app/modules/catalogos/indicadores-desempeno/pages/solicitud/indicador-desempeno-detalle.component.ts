import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, computed, effect, inject, signal } from '@angular/core';

import { ButtonComponent } from '../../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../../shared/ui/icon/icon.component';
import { RadioComponent } from '../../../../../shared/ui/radio/radio.component';
import { TextFieldComponent } from '../../../../../shared/ui/text-field/text-field.component';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { UploadSideNavComponent } from '../../../../../shared/ui/upload-side-nav/upload-side-nav.component';
import { UploadedFileCardComponent, UploadedFileInfo } from '../../../../../shared/ui/uploaded-file-card/uploaded-file-card.component';
import { TooltipDirective } from '../../../../../shared/ui/tooltip/tooltip.directive';
import { StatusTagComponent, StatusTagTone } from '../../../../../shared/ui/status-tag/status-tag.component';
import { CatalogColumn, CatalogRow, CatalogSelectionModalComponent } from './catalog-selection-modal.component';
import { TextAutocompleteComponent } from './text-autocomplete.component';
import { INDICADORES_DEMO, IndicadorDemo } from './indicadores-demo';
import { SUGERENCIAS_METODO_CALCULO } from './metodo-calculo.sugerencias';
import { UnidadesMedidaStore } from '../../../unidades-medida/state/unidades-medida.store';
import { FuentesDatosStore } from '../../../fuentes-datos/state/fuentes-datos.store';

/** Sugerencias de autocompletado para el nombre del indicador (datos de ejemplo del taller). */
const NOMBRES_INDICADOR: string[] = [
  'Cobertura de parto institucional',
  'Cobertura de parto institucional en gestantes procedentes de zonas rurales',
  'Proporción de menores de 5 años con desnutrición crónica',
  'Proporción de recién nacidos con bajo peso al nacer',
  'Tasa de mortalidad neonatal',
  'Porcentaje de niñas y niños con vacunas completas para su edad',
  'Cobertura de control prenatal con enfoque de riesgo',
];

/** Sugerencias de autocompletado (al escribir) para los campos de texto del registro. */
const SUGERENCIAS_NUMERADOR: string[] = [
  'total de mujeres que tuvieron nacimiento vivo atendido por personal de salud calificado en establecimientos de salud en los últimos cinco años.',
  'total de niñas y niños menores de 5 años con desnutrición crónica.',
  'total de recién nacidos con bajo peso al nacer.',
  'total de gestantes con al menos seis controles prenatales.',
];

const SUGERENCIAS_DENOMINADOR: string[] = [
  'total de mujeres que tuvieron nacimiento vivo en los últimos cinco años.',
  'total de niñas y niños menores de 5 años evaluados.',
  'total de recién nacidos vivos en el periodo.',
  'total de gestantes atendidas en el periodo.',
];

// Sugerencias para «Otro tipo de cálculo»: la fórmula completa con sus variables.
const SUGERENCIAS_FORMULA: string[] = [
  'RAFA = [SLCCP + SVCP]\nVARIABLES:\nRAFA: RECAUDACION POR ACCIONES DE FISCALIZACION ADUANERA\nSLCCP: SUMATORIA DE LIQUIDACIONES DE COBRANZA EMITIDAS EN CONTROL POSTERIOR CANCELADAS\nSVCP: SUMATORIA DE VALORES EMITIDOS EN CONTROL POSTERIOR CANCELADOS',
  'IEP = (GE / GP) * 100\nVARIABLES:\nIEP: ÍNDICE DE EJECUCIÓN PRESUPUESTAL\nGE: GASTO EJECUTADO\nGP: GASTO PROGRAMADO',
];

const SUGERENCIAS_FUENTE: string[] = [
  'ENCUESTA DEMOGRAFICA Y DE SALUD FAMILIAR (ENDES)',
  'Registro Nominal de Atenciones (HIS - MINSA)',
  'Sistema de Información del Estado Nutricional (SIEN)',
  'Certificado de Nacido Vivo en Línea (CNV)',
  'Censos Nacionales (INEI)',
];

const SUGERENCIAS_LIMITACION: string[] = [
  'La principal limitación del indicador es que la información recogida se basa en la declaración de las informantes, por lo cual, puede no ser una medición muy precisa, por problemas de recordación o conocimiento.',
  'La cobertura de la encuesta no permite estimaciones a nivel distrital.',
  'El indicador depende de la calidad del registro administrativo, que puede presentar subregistro.',
  'Los resultados no son comparables entre periodos cuando cambia la metodología de la fuente.',
];

const SUGERENCIAS_SUPUESTOS: string[] = [
  '-',
  'Se asume que la fuente de datos mantiene su cobertura y periodicidad en el tiempo.',
  'Se asume que la declaración de las informantes es veraz.',
  'Se asume que no hay cambios metodológicos en el periodo de medición.',
];

const SUGERENCIAS_PRECISIONES: string[] = [
  'Parto Institucional:\nLa variable Parto Institucional se construye a partir de las preguntas del Cuestionario Individual, Sección 4ª (Embarazo, parto, puerperio y lactancia).',
  'El indicador se calcula sobre la población objetivo definida en el marco lógico del programa presupuestal.',
  'Los valores se expresan en porcentaje con un decimal.',
  'Se excluyen del cálculo los registros con información inconsistente o incompleta.',
];

// ── Sugerencias del Diccionario de datos del indicador ──
const SUG_DICC_VARIABLE: string[] = ['PART_INST', 'Part_estab', 'M15', 'M3A', 'M3B', 'M3C', 'M3N'];
const SUG_DICC_DESCRIPCION: string[] = [
  'Identifica si el último parto ocurrió en un establecimiento de salud',
  'Variable auxiliar que identifica si el establecimiento de salud es público o privado',
  'Lugar donde ocurrió el parto.',
  'La atendió en el parto: Médico',
  'La atendió en el parto: Enfermera',
  'La atendió en el parto: Obstetra',
  'La atendió en el parto: Nadie',
];
const SUG_DICC_FUENTE: string[] = ['Encuesta', 'Encuesta (M15)', 'Base de datos de encuesta'];
const SUG_DICC_TIPO: string[] = ['Categórica dicotómica', 'Categórica', 'Numérica', 'Continua'];

// Al elegir una Variable del diccionario, se autocompletan sus otras columnas.
interface DiccionarioDato { descripcion: string; fuente: string; tipoVariable: string; }
const DICC_POR_VARIABLE: Record<string, DiccionarioDato> = {
  PART_INST: { descripcion: 'Identifica si el último parto ocurrió en un establecimiento de salud', fuente: 'Encuesta', tipoVariable: 'Categórica dicotómica' },
  Part_estab: { descripcion: 'Variable auxiliar que identifica si el establecimiento de salud es público o privado', fuente: 'Encuesta (M15)', tipoVariable: 'Categórica dicotómica' },
  M15: { descripcion: 'Lugar donde ocurrió el parto.', fuente: 'Base de datos de encuesta', tipoVariable: 'Categórica' },
  M3A: { descripcion: 'La atendió en el parto: Médico', fuente: 'Base de datos de encuesta', tipoVariable: 'Categórica' },
  M3B: { descripcion: 'La atendió en el parto: Enfermera', fuente: 'Base de datos de encuesta', tipoVariable: 'Categórica' },
  M3C: { descripcion: 'La atendió en el parto: Obstetra', fuente: 'Base de datos de encuesta', tipoVariable: 'Categórica' },
  M3N: { descripcion: 'La atendió en el parto: Nadie', fuente: 'Base de datos de encuesta', tipoVariable: 'Categórica' },
};

// ── Sugerencias de las Validaciones ──
const SUG_VALID_ELEMENTO: string[] = ['Lugar del parto', 'Parto institucional', 'Parto no institucional', 'Valores finales', 'Consistencia'];

// Al elegir un Elemento de validación, se autocompleta su Descripción.
const VALID_POR_ELEMENTO: Record<string, string> = {
  'Lugar del parto': 'Se consideran institucionales los partos ocurridos en establecimientos de salud codificados entre 21-27, 31-32 y 41-42 en la variable M15.',
  'Parto institucional': 'Se asigna valor 1 cuando el parto ocurrió en un establecimiento de salud y fue atendido por un profesional de salud registrado en M3A, M3B o M3C.',
  'Parto no institucional': 'Se asigna valor 0 cuando el parto no ocurrió en un establecimiento de salud y no fue atendido por personal de salud (M3N=0).',
  'Valores finales': 'PART_INST: 1 = Sí, 0 = No.',
  'Consistencia': 'El parto institucional requiere simultáneamente establecimiento de salud y atención por personal de salud.',
};
const SUG_VALID_DESCRIPCION: string[] = [
  'Se consideran institucionales los partos ocurridos en establecimientos de salud codificados entre 21-27, 31-32 y 41-42 en la variable M15.',
  'Se asigna valor 1 cuando el parto ocurrió en un establecimiento de salud y fue atendido por un profesional de salud registrado en M3A, M3B o M3C.',
  'Se asigna valor 0 cuando el parto no ocurrió en un establecimiento de salud y no fue atendido por personal de salud (M3N=0).',
  'PART_INST: 1 = Sí, 0 = No.',
  'El parto institucional requiere simultáneamente establecimiento de salud y atención por personal de salud.',
];

/** Modo del formulario DETALLE: creación o modificación (por atributos o por año de fin de medición). */
export type FormularioModo = 'creacion' | 'atributos' | 'anio-fin' | 'subsanacion';

export interface FilaDesagregacion { ambito: string; area: string; periodicidad: string; }
export interface FilaVariable { variable: string; descripcion: string; fuente: string; tipoVariable: string; }
export interface FilaValidacion { elemento: string; descripcion: string; }
export interface ArchivoInfo { nombre: string; tamano: string; }

/**
 * Datos completos del indicador que se registran al aceptar: los de la tabla de la solicitud más todos los campos del
 * detalle, para poder mostrarlos de solo lectura en la pantalla «Detalle de indicador de desempeño».
 */
export interface IndicadorDetalleResumen {
  // ── Resumen que muestra la tabla de registros ──
  codigo: string;
  nombre: string;
  nivelMedicion: string;
  dimension: string;
  programa: string;
  producto: string;
  programacion: string;
  gestion: string;
  evaluacion: string;
  anioInicio: string;
  anioFin: string;
  estado: string;
  fechaDesde: string;
  fechaHasta: string;
  // ── Detalle completo (solo lectura) ──
  programaCodigo: string;
  programaNombre: string;
  respCodigo: string;
  respNombre: string;
  productoCodigo: string;
  productoNombre: string;
  unidadMedida: string;
  sentido: string;
  tipoCalculo: string;
  numerador: string;
  denominador: string;
  formula: string;
  tipoFuente: string;
  fuenteDatos: string;
  limitacion: string;
  supuestos: string;
  precisiones: string;
  periodicidad: string;
  alcanceGeografico: string;
  nivelResponsable: string;
  desagregaciones: FilaDesagregacion[];
  variables: FilaVariable[];
  validaciones: FilaValidacion[];
  codigoComentado: ArchivoInfo | null;
  sustento: ArchivoInfo | null;
}

interface ProgramaPresupuestal {
  id: string;
  codigo: string;
  nombre: string;
  /** Entidad responsable del programa (se autocompleta al elegir el programa). */
  respCodigo: string;
  respNombre: string;
}

const OPCIONES_PROGRAMA: ProgramaPresupuestal[] = [
  { id: '0002', codigo: '0002', nombre: 'SALUD MATERNO NEONATAL', respCodigo: '011', respNombre: 'M. DE SALUD' },
  { id: '1002', codigo: '1002', nombre: 'Productos específicos para desarrollo infantil temprano', respCodigo: '040', respNombre: 'M. DE DESARROLLO E INCLUSIÓN SOCIAL' },
  { id: '1003', codigo: '1003', nombre: 'Enfermedades metaxenicas y zoonosis', respCodigo: '011', respNombre: 'M. DE SALUD' },
  { id: '1004', codigo: '1004', nombre: 'Enfermedades no transmisibles', respCodigo: '011', respNombre: 'M. DE SALUD' },
  { id: '1005', codigo: '1005', nombre: 'Prevención y control del cáncer', respCodigo: '011', respNombre: 'M. DE SALUD' },
  { id: '1006', codigo: '1006', nombre: 'Reducción de delitos y faltas que afectan la seguridad ciudadana', respCodigo: '007', respNombre: 'M. DEL INTERIOR' },
  { id: '1007', codigo: '1007', nombre: 'Lucha contra el terrorismo', respCodigo: '026', respNombre: 'M. DE DEFENSA' },
  { id: '1008', codigo: '1008', nombre: 'Gestión integral de residuos sólidos', respCodigo: '005', respNombre: 'M. DEL AMBIENTE' },
  { id: '1009', codigo: '1009', nombre: 'Reducción del tráfico ilícito de drogas', respCodigo: '007', respNombre: 'M. DEL INTERIOR' },
  { id: '0068', codigo: '0068', nombre: 'Reducción de vulnerabilidad y atención de emergencias por desastres', respCodigo: '006', respNombre: 'PRESIDENCIA DEL CONSEJO DE MINISTROS' },
];

interface ProductoPresupuestal { id: string; codigo: string; nombre: string; }

const OPCIONES_PRODUCTO: ProductoPresupuestal[] = [
  { id: '3033255', codigo: '3033255', nombre: 'Atención del parto normal' },
  { id: '3033256', codigo: '3033256', nombre: 'Niños y niñas con atención de la anemia por deficiencia de hierro' },
  { id: '3033257', codigo: '3033257', nombre: 'Niños y niñas con CRED completo según edad' },
  { id: '3033258', codigo: '3033258', nombre: 'Población informada sobre salud sexual, salud reproductiva y métodos de planificación familiar' },
  { id: '3033259', codigo: '3033259', nombre: 'Adolescentes acceden a servicios de salud para prevención del embarazo' },
  { id: '3033260', codigo: '3033260', nombre: 'Adolescentes con atención preventiva de anemia y otras deficiencias nutricionales' },
  { id: '3033261', codigo: '3033261', nombre: 'Atención prenatal reenfocada' },
  { id: '3033262', codigo: '3033262', nombre: 'Población accede a métodos de planificación familiar' },
  { id: '3033263', codigo: '3033263', nombre: 'Gestante con suplemento de hierro y ácido fólico' },
  { id: '3033264', codigo: '3033264', nombre: 'Municipios saludables promueven el cuidado infantil' },
];

/**
 * Formulario «Registro de indicador de desempeño» (DETALLE) que reemplaza el estado vacío de la tarjeta al pulsar «+».
 *
 * Cubre toda la maqueta del diseño: selección de programa/entidad (paneles), datos del indicador, cobertura, tablas
 * dinámicas (desagregación, diccionario, validaciones), archivos y vigencia. Las opciones de los selects y los paneles
 * de selección usan datos de ejemplo del taller. La validación de «Aceptar» es básica (código y nombre).
 */
@Component({
  selector: 'siaf-indicador-desempeno-detalle',
  standalone: true,
  imports: [
    ButtonComponent,
    IconComponent,
    RadioComponent,
    TextFieldComponent,
    ModalComponent,
    UploadSideNavComponent,
    UploadedFileCardComponent,
    CatalogSelectionModalComponent,
    TextAutocompleteComponent,
    TooltipDirective,
    StatusTagComponent,
  ],
  templateUrl: './indicador-desempeno-detalle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndicadorDesempenoDetalleComponent {
  @Output() canceled = new EventEmitter<void>();
  @Output() saved = new EventEmitter<IndicadorDetalleResumen>();
  /** Emite cuando se intenta aceptar con el indicador no vigente ni en Programación ni en Gestión (RN AE-27). */
  @Output() vigenciaInvalida = new EventEmitter<void>();
  /** Emite si «Aceptar» debe estar habilitado; el padre lo usa para el botón proyectado (evita problemas de timing). */
  @Output() habilitadoChange = new EventEmitter<boolean>();

  constructor() {
    effect(() => this.habilitadoChange.emit(this.aceptarHabilitado()));
  }
  /** Pre-carga el formulario con los datos de un indicador (para modificar). */
  @Input() set prefill(ind: IndicadorDemo | null) { if (ind) this.cargarDesde(ind); }
  /** Pre-carga desde un registro ya guardado en la solicitud (editar en «Elaborado», obs. N° 39). */
  @Input() set prefillResumen(r: IndicadorDetalleResumen | null) { if (r) this.cargarDesdeResumen(r); }
  /** Modo del formulario: creación (todo editable), o modificación por «atributos» / «anio-fin» (campos limitados). */
  @Input() set modo(m: FormularioModo) { this._modo.set(m); }

  private readonly _modo = signal<FormularioModo>('creacion');
  readonly esModificacion = computed(() => this._modo() !== 'creacion');
  private readonly snapshotMod = signal('');

  // Campos editables en cada tipo de modificación; el resto queda bloqueado.
  private readonly editablesAtributos = new Set([
    'limitacion', 'supuestos', 'precisiones', 'periodicidad', 'desagregacion', 'diccionario',
    'validaciones', 'codigoComentado', 'sustento', 'programacion', 'gestion', 'evaluacion',
  ]);

  // En año-fin se editan «Año Fin», el sustento y la Vigencia en procesos (perfil DCGP-DGPP).
  private readonly editablesAnioFin = new Set(['anioFin', 'sustento', 'programacion', 'gestion']);

  /** ¿El campo está bloqueado según el modo? En creación nunca; en modificación solo su conjunto editable queda libre. */
  bloqueado(campo: string): boolean {
    const m = this._modo();
    if (m === 'creacion' || m === 'subsanacion') return false; // subsanación: todo editable
    if (m === 'anio-fin') return !this.editablesAnioFin.has(campo);
    return !this.editablesAtributos.has(campo);
  }

  // Vigencia original (al precargar) para detectar cambios de «Sí» a «No».
  private readonly vigenciaOriginal = signal({ p: '', g: '', e: '' });
  /** Alguna Vigencia en procesos pasó de «Sí» a «No» respecto de lo precargado. */
  readonly vigenciaBajada = computed(() => {
    const o = this.vigenciaOriginal();
    return (o.p === 'SI' && this.programacion() === 'NO')
      || (o.g === 'SI' && this.gestion() === 'NO');
  });
  /** Programación está en «No» (regla de año-fin). */
  readonly programacionEnNo = computed(() => this.programacion() === 'NO');

  /** Foto de los campos editables en modificación (para saber si hubo cambios). */
  private readonly estadoModificables = computed(() => JSON.stringify({
    limitacion: this.limitacion(),
    supuestos: this.supuestos(),
    precisiones: this.precisiones(),
    periodicidad: this.periodicidad(),
    desagregaciones: this.desagregaciones(),
    variables: this.variables(),
    validaciones: this.validaciones(),
    codigoComentado: this.nombreArchivo(this.codigoComentado()),
    sustento: this.nombreArchivo(this.sustento()),
    programacion: this.programacion(),
    gestion: this.gestion(),
    evaluacion: this.evaluacion(),
    anioFin: this.anioFinMedicion(),
    // Campos adicionales (editables en subsanación): así se detecta cualquier cambio.
    programa: this.programa()?.codigo ?? '',
    producto: this.producto()?.codigo ?? '',
    nombre: this.nombre(),
    nivelMedicion: this.nivelMedicion(),
    dimension: this.dimension(),
    unidadMedida: this.unidadMedida(),
    sentido: this.sentido(),
    tipoCalculo: this.tipoCalculo(),
    numerador: this.numerador(),
    denominador: this.denominador(),
    formula: this.formula(),
    tipoFuente: this.tipoFuente(),
    fuenteDatos: this.fuentesConcatenadas(),
    alcance: this.alcanceGeografico(),
    nivelResponsable: this.nivelResponsable(),
  }));
  readonly huboCambio = computed(() => this.estadoModificables() !== this.snapshotMod());

  private nombreArchivo(f: UploadedFileInfo | null): string {
    return f ? f.name : '';
  }

  // ── Selección de programa y entidad ───────────────────────────────
  readonly programa = signal<ProgramaPresupuestal | null>(null);
  readonly modalPrograma = signal(false);

  // Filas y columnas del modal de selección. Se ordenan por código, de menor a mayor (obs. N° 36 del GT).
  readonly filasPrograma: CatalogRow[] = OPCIONES_PROGRAMA
    .map((p) => ({ id: p.id, codigo: p.codigo, nombre: p.nombre }))
    .sort((a, b) => a.codigo.localeCompare(b.codigo));
  readonly columnasPrograma: CatalogColumn[] = [
    { key: 'codigo', label: 'Código programa', widthClass: 'w-[200px]' },
    { key: 'nombre', label: 'Nombre programa' },
  ];

  // Producto (aparece solo cuando el nivel de medición es «2. Producto»).
  readonly producto = signal<ProductoPresupuestal | null>(null);
  readonly modalProducto = signal(false);
  readonly filasProducto: CatalogRow[] = OPCIONES_PRODUCTO.map((p) => ({ id: p.id, codigo: p.codigo, nombre: p.nombre }));
  readonly columnasProducto: CatalogColumn[] = [
    { key: 'codigo', label: 'Código producto', widthClass: 'w-[200px]' },
    { key: 'nombre', label: 'Nombre producto' },
  ];

  // Indicador que reemplaza (indicador de desempeño «no vigente» al que sustituye el nuevo).
  // R32: un indicador puede reemplazar a uno o más indicadores, así que se admiten varios.
  readonly indicadoresReemplaza = signal<CatalogRow[]>([]);
  readonly modalIndicadorReemplaza = signal(false);
  readonly columnasIndicadorReemplaza: CatalogColumn[] = [
    { key: 'codigo', label: 'Código indicador de desempeño no vigente', widthClass: 'w-[320px]' },
    { key: 'nombre', label: 'Nombre indicador de desempeño no vigente' },
  ];
  readonly filasIndicadorReemplaza: CatalogRow[] = [
    { id: '0040', codigo: '0040', nombre: 'Cobertura de parto institucional' },
    { id: '4499', codigo: '4499', nombre: 'Porcentaje de personas con diabetes mellitus que son diagnosticadas con retinopatía diabética.' },
    { id: '1148', codigo: '1148', nombre: 'Porcentaje de agentes de la pesca artesanal formalizados.' },
    { id: '1306', codigo: '1306', nombre: 'Recaudación por acciones de fiscalización aduanera.' },
    { id: '1794', codigo: '1794', nombre: 'Droga decomisada.' },
    { id: '3425', codigo: '3425', nombre: 'Porcentaje de sistemas eléctricos críticos supervisados.' },
    { id: '3892', codigo: '3892', nombre: 'Porcentaje de personas con competencias suficientes.' },
    { id: '3953', codigo: '3953', nombre: 'Índice global de vigilancia de distritos expuestos a sismos.' },
    { id: '5075', codigo: '5075', nombre: 'Porcentaje de kilómetros de red vial departamental con mejoramiento ejecutados por el Programa de Inversión Pública ProRegión.' },
    { id: '2042', codigo: '2042', nombre: 'Porcentaje de expedientes resueltos entre expedientes ingresados.' },
    { id: '2990', codigo: '2990', nombre: 'Número de acciones terroristas.' },
    { id: '3789', codigo: '3789', nombre: 'Nivel de ingreso anual familiar.' },
    { id: '4630', codigo: '4630', nombre: 'Frecuencia del consumo de bienes y/o servicios artísticos o culturales.' },
    { id: '4977', codigo: '4977', nombre: 'Costo promedio mensual en transporte público de los hogares urbanos de quintiles 1 y 2 de ingresos.' },
  ];
  /** Filas aún disponibles en el modal: las que no se han elegido todavía. */
  readonly filasIndicadorReemplazaDisponibles = computed<CatalogRow[]>(() => {
    const elegidos = new Set(this.indicadoresReemplaza().map((r) => r['id']));
    return this.filasIndicadorReemplaza.filter((f) => !elegidos.has(f['id']));
  });

  // ── Datos del indicador ───────────────────────────────────────────
  readonly codigo = signal('');
  readonly nombre = signal('');
  readonly nivelMedicion = signal('');
  readonly dimension = signal('');
  readonly unidadMedida = signal('');
  readonly sentido = signal('');
  readonly tipoCalculo = signal('');
  readonly numerador = signal('');
  readonly denominador = signal('');
  readonly formula = signal('');
  // Tipo de fuente de datos: selección única de tres valores fijos (Registros Administrativos / INEI / Ambos).
  readonly opcTipoFuente = [
    { value: 'Registros Administrativos', label: 'Registros Administrativos' },
    { value: 'INEI', label: 'INEI' },
    { value: 'Ambos', label: 'Ambos' },
  ];
  readonly tipoFuente = signal('');
  /** La fuente depende del tipo: al cambiar el tipo se limpia la fuente elegida. */
  onTipoFuenteChange(valor: string): void {
    this.tipoFuente.set(valor);
    this.fuentesDatos.set([]);
  }

  // Fuente de datos: lista vigente del Catálogo de fuentes de datos, filtrada por el tipo marcado (RN-GEN-051).
  // N° 30/32/25: el cálculo de un indicador puede requerir más de una fuente, así que se eligen una o varias
  // (del tipo marcado) y se guardan y muestran concatenadas, conservando el código de cada una.
  private readonly fuentesStore = inject(FuentesDatosStore);
  private readonly catalogoFuentes = computed(() =>
    this.fuentesStore.vigentes().map((f) => ({ id: f.id, codigo: f.codigo, nombre: f.nombre, tipo: f.tipo as string })));
  readonly fuentesDatos = signal<CatalogRow[]>([]);
  readonly filasFuenteDatos = computed<CatalogRow[]>(() =>
    this.catalogoFuentes().filter((f) => f.tipo === this.tipoFuente()).map((f) => ({ id: f.id, codigo: f.codigo, nombre: f.nombre })));
  readonly fuentesDatosIds = computed(() => this.fuentesDatos().map((f) => f['id'] as string));
  /** Texto concatenado de las fuentes elegidas, con el código por fuente: «COD1. NOMBRE1; COD2. NOMBRE2». */
  readonly fuentesConcatenadas = computed(() => this.fuentesDatos().map((f) => `${f['codigo']}. ${f['nombre']}`).join('; '));
  /** Opciones del select «Fuente de datos» del diccionario: las mismas fuentes disponibles arriba (según el tipo elegido). */
  readonly opcFuenteDatosDicc = computed(() =>
    this.filasFuenteDatos().map((f) => ({ value: f['nombre'], label: f['nombre'] })));
  /** Opciones del desplegable «Fuente de datos» (sección Definición): fuentes vigentes del tipo elegido, por id. */
  readonly opcFuenteDatos = computed(() =>
    this.filasFuenteDatos().map((f) => ({ value: f['id'] as string, label: f['nombre'] as string })));
  /** N° 30/32/25 (RN-GEN-051): el indicador puede usar una o más fuentes de datos (del tipo marcado). */
  onFuentesDatosChange(ids: string[]): void {
    const sel = ids
      .map((id) => this.catalogoFuentes().find((o) => o.id === id))
      .filter((f): f is NonNullable<typeof f> => !!f)
      .map((f) => ({ id: f.id, codigo: f.codigo, nombre: f.nombre }));
    this.fuentesDatos.set(sel);
  }
  limpiarFuenteDatos(): void {
    this.fuentesDatos.set([]);
  }
  /** Reconstruye las fuentes elegidas desde su texto concatenado («código. nombre; …») o un nombre suelto (demo). */
  private parseFuentes(texto: string): CatalogRow[] {
    if (!texto) return [];
    return texto
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((seg) => this.catalogoFuentes().find((f) => seg === `${f.codigo}. ${f.nombre}` || seg.startsWith(`${f.codigo}.`) || seg.startsWith(f.nombre)))
      .filter((f): f is NonNullable<typeof f> => !!f)
      .map((f) => ({ id: f.id, codigo: f.codigo, nombre: f.nombre }));
  }
  readonly limitacion = signal('');
  readonly supuestos = signal('');
  readonly precisiones = signal('');
  readonly periodicidad = signal('');

  // ── Cobertura de medición ─────────────────────────────────────────
  // Alcance geográfico: selección única (radio) «Nacional» o «Nacional y Regional».
  readonly opcAlcance = [
    { label: 'Nacional', value: 'Nacional' },
    { label: 'Nacional y Regional', value: 'Nacional y Regional' },
  ];
  readonly alcanceGeografico = signal('');
  readonly nivelResponsable = signal('');
  /** Confirmación al pasar el Alcance a «Nacional» con departamentos ya registrados (obs. N° 38 del GT). */
  readonly modalCambioNacional = signal(false);

  /** ¿Hay ámbitos de departamento registrados (algo distinto de «Perú»)? */
  private tieneDepartamentos(): boolean {
    return this.desagAmbitos().some((a) => a !== '65 PERU');
  }

  /**
   * Cambio de Alcance geográfico. Al pasar a «Nacional» con departamentos registrados se pide confirmación
   * (N° 38): al aceptar se borran los departamentos. Además el Nivel responsable queda coherente (N° 35).
   */
  onAlcanceChange(valor: string): void {
    if (valor === 'Nacional' && this.tieneDepartamentos()) {
      this.modalCambioNacional.set(true); // el cambio se aplica al confirmar
      return;
    }
    this.aplicarAlcance(valor);
  }

  private aplicarAlcance(valor: string): void {
    this.alcanceGeografico.set(valor);
    if (valor === 'Nacional') {
      // Solo aplica «Perú»: se retiran los departamentos y el Nivel responsable vuelve a «Nacional».
      this.desagAmbitos.update((xs) => xs.filter((a) => a === '65 PERU'));
      if (this.nivelResponsable() === 'Regional') this.nivelResponsable.set('Nacional');
    }
  }

  confirmarCambioNacional(): void {
    this.aplicarAlcance('Nacional');
    this.modalCambioNacional.set(false);
  }

  cancelarCambioNacional(): void {
    // Se mantiene el Alcance anterior (el radio refleja el valor enlazado, sin cambios).
    this.modalCambioNacional.set(false);
  }

  // ── Desagregación geográfica: Área y Periodicidad comunes + varios ámbitos (modal). ──
  readonly desagArea = signal<string[]>([]);
  readonly desagPeriodicidad = signal('');
  readonly desagAmbitos = signal<string[]>([]);
  /** Una fila por combinación ámbito × área, con la periodicidad común (formato que consume la tabla/resumen). */
  readonly desagregaciones = computed<FilaDesagregacion[]>(() => {
    const periodicidad = this.desagPeriodicidad();
    const areas = this.desagArea();
    return this.desagAmbitos().flatMap((ambito) =>
      (areas.length ? areas : ['']).map((area) => ({ ambito, area, periodicidad })),
    );
  });

  // ── Tablas dinámicas ──────────────────────────────────────────────
  readonly variables = signal<FilaVariable[]>([{ variable: '', descripcion: '', fuente: '', tipoVariable: '' }]);
  readonly validaciones = signal<FilaValidacion[]>([{ elemento: '', descripcion: '' }]);

  // ── Archivos ──────────────────────────────────────────────────────
  readonly codigoComentado = signal<UploadedFileInfo | null>(null);
  readonly sustento = signal<UploadedFileInfo | null>(null);
  readonly panelCodigoComentado = signal(false);
  readonly panelSustento = signal(false);

  // ── Vigencia en procesos ──────────────────────────────────────────
  readonly programacion = signal(''); // Programación (P): editable; arranca sin marcar (la sección queda «Pendiente»).
  readonly gestion = signal(''); // Gestión (G): editable; arranca sin marcar (la sección queda «Pendiente»).
  readonly evaluacion = signal('NO'); // Evaluación (E): fija en «No» y deshabilitada (regla de negocio).

  // ── Medición y Vigencia (prellenadas de ejemplo; se asignan al aceptar) ──
  // Año de inicio de medición: en creación se calcula según Vigencia en procesos (reglas de negocio); al modificar,
  // conserva el valor registrado.
  private readonly anioInicioManual = signal('----');
  readonly anioInicioMedicion = computed(() => {
    if (this._modo() !== 'creacion') return this.anioInicioManual();
    const t = new Date().getFullYear();
    // Caso A: Gestión = Sí (sin importar Programación) → año t. Caso B: Programación = Sí y Gestión = No → año t+1.
    if (this.gestion() === 'SI') return String(t);
    if (this.programacion() === 'SI' && this.gestion() === 'NO') return String(t + 1);
    return '----';
  });
  readonly anioFinMedicion = signal('----');
  readonly estadoVigencia = signal('SI');
  readonly fechaDesde = signal('23/01/2026');
  readonly fechaHasta = signal('--/--/----');

  // ── Opciones de selects y radios ──────────────────────────────────
  readonly opcNivelMedicion = [
    { label: '1. Resultado específico', value: '1. Resultado específico' },
    { label: '2. Producto', value: '2. Producto' },
  ];
  readonly opcSentido = [
    { label: 'Subir', value: 'Subir' },
    { label: 'Bajar', value: 'Bajar' },
  ];
  readonly opcTipoCalculo = [
    { label: 'Numerador/denominador*100', value: 'numerador' },
    { label: 'Otro tipo de cálculo', value: 'otro' },
  ];
  readonly opcSiNo = [
    { label: 'Sí', value: 'SI' },
    { label: 'No', value: 'NO' },
  ];
  readonly opcDimension = [
    { value: 'eficacia', label: '1. Eficacia' },
    { value: 'eficiencia', label: '2. Eficiencia' },
    { value: 'calidad', label: '3. Calidad' },
    { value: 'economia', label: '4. Economía' },
  ];

  // Unidades de medida: lista vigente del Catálogo de unidades de medida (RN-GEN-051), la misma para cualquier dimensión.
  private readonly unidadesStore = inject(UnidadesMedidaStore);
  private readonly unidadesMedida = computed(() => this.unidadesStore.vigentes().map((u) => u.nombre));

  readonly opcUnidad = computed(() =>
    this.dimension() ? this.unidadesMedida().map((v) => ({ value: v, label: v })) : [],
  );
  // Periodicidad del indicador: por ahora la lista vigente tiene un único valor, «Anual» (Estructura de Datos ítem 19, RN-GEN-030).
  readonly opcPeriodicidad = ['Anual'].map((v) => ({ value: v, label: v }));
  // Nivel responsable del registro: depende del Alcance geográfico (obs. N° 35 del GT).
  // Con Alcance «Nacional» solo se admite «Nacional»; con «Nacional y Regional», cualquiera de los dos.
  readonly opcNivelResponsable = computed(() =>
    (this.alcanceGeografico() === 'Nacional' ? ['Nacional'] : ['Nacional', 'Regional']).map((v) => ({ value: v, label: v })),
  );
  // Catálogos de la desagregación geográfica (departamentos, área y periodicidad numeradas).
  // Código de departamento a dos dígitos (01, 02…), obs. N° 37 del GT.
  readonly ambitosGeograficos = [
    '65 PERU', '01 AMAZONAS', '02 ANCASH', '03 APURIMAC', '04 AREQUIPA', '05 AYACUCHO', '06 CAJAMARCA', '07 CALLAO',
    '08 CUSCO', '09 HUANCAVELICA', '10 HUANUCO', '11 ICA', '12 JUNIN', '13 LA LIBERTAD', '14 LAMBAYEQUE',
    '15 LIMA', '16 LORETO', '17 MADRE DE DIOS', '18 MOQUEGUA', '19 PASCO', '20 PIURA', '21 PUNO',
    '22 SAN MARTIN', '23 TACNA', '24 TUMBES', '25 UCAYALI', '64 LIMA PROVINCIA',
  ];
  /** Opciones del desplegable multi-selección (checkbox) de ámbito geográfico.
   *  Con Alcance «Nacional» solo se admite «65 PERU» como opción seleccionable. */
  readonly opcAmbito = computed(() =>
    (this.alcanceGeografico() === 'Nacional' ? ['65 PERU'] : this.ambitosGeograficos).map((a) => ({ value: a, label: a })),
  );
  readonly opcArea = ['1 TOTAL', '2 URBANO', '3 RURAL'].map((v) => ({ value: v, label: v }));
  readonly opcPeriodicidadTabla = ['Anual', 'Semestral', 'Trimestral'].map((v) => ({ value: v, label: v }));
  // Indicadores de ejemplo del programa elegido (del Excel del taller); si no hay programa, todos.
  readonly indicadoresDelPrograma = computed<IndicadorDemo[]>(() => {
    const pp = this.programa()?.codigo ?? '';
    return pp ? INDICADORES_DEMO.filter((i) => i.pp === pp) : INDICADORES_DEMO;
  });

  /** Lista sin vacíos ni duplicados; si queda vacía usa el respaldo general. */
  private conRespaldo(valores: string[], respaldo: string[]): string[] {
    const limpios = [...new Set(valores.map((v) => (v ?? '').trim()).filter((v) => v.length))];
    return limpios.length ? limpios : respaldo;
  }

  // Sugerencias de autocompletado acotadas al programa elegido (cada campo se completa a mano eligiendo una opción).
  readonly nombresIndicador = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.nombre), NOMBRES_INDICADOR));
  readonly sugerenciasNumerador = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.numerador), SUGERENCIAS_NUMERADOR));
  readonly sugerenciasFormula = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.formula), SUGERENCIAS_FORMULA));
  /** Autocompletado de «Método de cálculo»: ejemplos tipo del Excel de fichas (pestaña Estructura). */
  readonly sugerenciasMetodoCalculo = SUGERENCIAS_METODO_CALCULO;
  readonly sugerenciasDenominador = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.denominador), SUGERENCIAS_DENOMINADOR));
  readonly sugerenciasFuente = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.fuenteDatos), SUGERENCIAS_FUENTE));
  readonly sugerenciasLimitacion = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.limitacion), SUGERENCIAS_LIMITACION));
  readonly sugerenciasSupuestos = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.supuestos), SUGERENCIAS_SUPUESTOS));
  readonly sugerenciasPrecisiones = computed(() => this.conRespaldo(this.indicadoresDelPrograma().map((i) => i.precisiones), SUGERENCIAS_PRECISIONES));
  readonly sugDiccVariable = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.variables.map((v) => v.variable)), SUG_DICC_VARIABLE));
  readonly sugDiccDescripcion = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.variables.map((v) => v.descripcion)), SUG_DICC_DESCRIPCION));
  readonly sugDiccFuente = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.variables.map((v) => v.fuente)), SUG_DICC_FUENTE));
  readonly sugDiccTipo = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.variables.map((v) => v.tipoVariable)), SUG_DICC_TIPO));
  readonly sugValidElemento = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.validaciones.map((v) => v.elemento)), SUG_VALID_ELEMENTO));
  readonly sugValidDescripcion = computed(() => this.conRespaldo(this.indicadoresDelPrograma().flatMap((i) => i.validaciones.map((v) => v.descripcion)), SUG_VALID_DESCRIPCION));

  // ── Secciones plegables (acordeón) ────────────────────────────────
  /** Ids de las secciones abiertas del acordeón. Por defecto todas cerradas (diseño CT39); cada una se pliega de forma independiente. */
  readonly seccionesAbiertas = signal<ReadonlySet<string>>(new Set());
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
  private lleno(v: string): boolean {
    return !!v && v.trim().length > 0;
  }
  /**
   * Estado por sección para el badge de la cabecera, en tres valores: «pendiente» (ningún campo obligatorio lleno),
   * «proceso» (algunos) y «completa» (todos). Arrancan en «pendiente» porque ningún campo trae valor por defecto.
   */
  private estadoSeccion(lleno: number, total: number): 'pendiente' | 'proceso' | 'completa' {
    if (lleno <= 0) return 'pendiente';
    if (lleno >= total) return 'completa';
    return 'proceso';
  }
  readonly estadoDefinicion = computed(() => {
    const campos = [this.dimension(), this.unidadMedida(), this.sentido(), this.periodicidad(), this.tipoFuente(), this.formula()];
    const lleno = campos.filter((c) => this.lleno(c)).length + (this.fuentesDatos().length ? 1 : 0);
    return this.estadoSeccion(lleno, 7);
  });
  readonly estadoConsideraciones = computed(() => {
    const campos = [this.limitacion(), this.supuestos(), this.precisiones()];
    return this.estadoSeccion(campos.filter((c) => this.lleno(c)).length, 3);
  });
  readonly estadoCobertura = computed(() => {
    const campos = [this.alcanceGeografico(), this.nivelResponsable()];
    const lleno =
      campos.filter((c) => this.lleno(c)).length +
      (this.desagAmbitos().length ? 1 : 0) +
      (this.desagArea().length ? 1 : 0);
    return this.estadoSeccion(lleno, 4);
  });
  readonly estadoSintaxis = computed(() => {
    let lleno = 0;
    if (this.variables().some((f) => this.lleno(f.variable) && this.lleno(f.descripcion) && this.lleno(f.fuente) && this.lleno(f.tipoVariable))) lleno++;
    if (this.validaciones().some((f) => this.lleno(f.elemento) && this.lleno(f.descripcion))) lleno++;
    if (this.codigoComentado()) lleno++;
    return this.estadoSeccion(lleno, 3);
  });
  /**
   * «Vigencia» arranca «Pendiente» (P y G sin marcar) y pasa a «En proceso» al marcarlas; el año y las fechas los
   * asigna el sistema al aceptar, por eso no llega a «Completa» durante la creación.
   */
  readonly estadoVigenciaSeccion = computed(() =>
    (this.lleno(this.programacion()) || this.lleno(this.gestion())) ? 'proceso' : 'pendiente');

  /**
   * Props de la etiqueta de estado que va en la cabecera de cada plegable: «Completado» (verde, con `check_circle`)
   * cuando la sección tiene todos sus campos; «En proceso» (azul, con `change_circle`) cuando tiene algunos; y
   * «Pendiente» (neutra, con `pending`) cuando no tiene ninguno.
   */
  etiquetaSeccion(estado: 'pendiente' | 'proceso' | 'completa'): { tone: StatusTagTone; icon: string; texto: string } {
    if (estado === 'completa') return { tone: 'success', icon: 'check_circle', texto: 'Completado' };
    if (estado === 'proceso') return { tone: 'info', icon: 'change_circle', texto: 'En proceso' };
    return { tone: 'default', icon: 'pending', texto: 'Pendiente' };
  }

  // ── Aceptar ───────────────────────────────────────────────────────
  /**
   * Señal que habilita el botón «Aceptar» del padre (contenido proyectado); es `computed` para que se refresque de
   * forma fiable. En este prototipo de taller el botón queda siempre activo, para poder demostrar el flujo sin llenar
   * todos los campos obligatorios.
   */
  readonly aceptarHabilitado = computed<boolean>(() => true);

  aceptar(): void {
    if (!this.aceptarHabilitado()) return;
    // RN AE-27: en creación, el indicador debe estar vigente al menos en Programación o en Gestión.
    if (this._modo() === 'creacion' && this.programacion() === 'NO' && this.gestion() === 'NO') {
      this.vigenciaInvalida.emit();
      return;
    }
    const dimension = this.opcDimension.find((o) => o.value === this.dimension())?.label ?? this.dimension();
    const tipoCalculo = this.opcTipoCalculo.find((o) => o.value === this.tipoCalculo())?.label ?? this.tipoCalculo();
    const siNo = (v: string) => (v === 'SI' ? 'Sí' : v === 'NO' ? 'No' : v);
    // N° 43/D10: el valor que se guarda va en MAYÚSCULAS (no solo la vista). Los
    // selects guardan códigos/etiquetas de catálogo y no se tocan aquí.
    const mayus = (v: string) => v.toUpperCase();
    const p = this.programa();
    const pr = this.producto();
    const archivo = (f: UploadedFileInfo | null): ArchivoInfo | null => {
      if (!f) return null;
      const bytes = f instanceof File ? f.size : f.size;
      const kb = bytes ? `${Math.max(1, Math.round(bytes / 1024))}kb` : '';
      return { nombre: f.name, tamano: kb };
    };
    this.saved.emit({
      codigo: this.codigo().trim(),
      nombre: mayus(this.nombre().trim()),
      nivelMedicion: this.nivelMedicion(),
      dimension,
      programa: p ? `${p.codigo}. ${p.nombre}` : '',
      producto: pr ? `${pr.codigo}. ${pr.nombre}` : '',
      programacion: siNo(this.programacion()),
      gestion: siNo(this.gestion()),
      evaluacion: siNo(this.evaluacion()),
      anioInicio: this.anioInicioMedicion(),
      anioFin: this.anioFinMedicion(),
      estado: siNo(this.estadoVigencia()),
      fechaDesde: this.fechaDesde(),
      fechaHasta: this.fechaHasta(),
      programaCodigo: p?.codigo ?? '',
      programaNombre: p?.nombre ?? '',
      respCodigo: p?.respCodigo ?? '',
      respNombre: p?.respNombre ?? '',
      productoCodigo: pr?.codigo ?? '',
      productoNombre: pr?.nombre ?? '',
      unidadMedida: this.unidadMedida(),
      sentido: this.sentido(),
      tipoCalculo,
      numerador: this.tipoCalculo() === 'otro' ? '' : mayus(this.numerador().trim()),
      denominador: this.tipoCalculo() === 'otro' ? '' : mayus(this.denominador().trim()),
      formula: this.tipoCalculo() === 'otro' ? mayus(this.formula().trim()) : '',
      tipoFuente: this.tipoFuente(),
      fuenteDatos: this.fuentesConcatenadas(),
      limitacion: mayus(this.limitacion().trim()),
      supuestos: mayus(this.supuestos().trim()),
      precisiones: mayus(this.precisiones().trim()),
      periodicidad: this.periodicidad(),
      alcanceGeografico: this.alcanceGeografico(),
      nivelResponsable: this.nivelResponsable(),
      desagregaciones: this.desagregaciones().filter((f) => f.ambito || f.area || f.periodicidad),
      variables: this.variables()
        .filter((f) => f.variable || f.descripcion || f.fuente || f.tipoVariable)
        .map((f) => ({ ...f, variable: mayus(f.variable), descripcion: mayus(f.descripcion), tipoVariable: mayus(f.tipoVariable) })),
      validaciones: this.validaciones()
        .filter((f) => f.elemento || f.descripcion)
        .map((f) => ({ ...f, elemento: mayus(f.elemento), descripcion: mayus(f.descripcion) })),
      codigoComentado: archivo(this.codigoComentado()),
      sustento: archivo(this.sustento()),
    });
  }

  /**
   * N° D10: el Nombre solo admite letras (con tildes y Ñ), números, espacio y los
   * signos `% ( ) , . - / < >`; además se guarda en MAYÚSCULAS. Lo demás se descarta
   * al escribir o pegar.
   */
  onNombreChange(valor: string): void {
    const limpio = valor.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9%(),./\-<> ]/g, '');
    this.nombre.set(limpio.toUpperCase());
  }

  // ── Selección de programa (modal) ─────────────────────────────────
  abrirModalPrograma(): void {
    this.modalPrograma.set(true);
  }

  onProgramaAceptado(id: string): void {
    this.programa.set(OPCIONES_PROGRAMA.find((o) => o.id === id) ?? null);
    this.modalPrograma.set(false);
  }

  /** Limpiar el programa también limpia la entidad responsable (derivada). */
  limpiarPrograma(): void {
    this.programa.set(null);
  }

  // ── Selección de producto (modal) ─────────────────────────────────
  abrirModalProducto(): void {
    this.modalProducto.set(true);
  }

  onProductoAceptado(id: string): void {
    this.producto.set(OPCIONES_PRODUCTO.find((o) => o.id === id) ?? null);
    this.modalProducto.set(false);
  }

  limpiarProducto(): void {
    this.producto.set(null);
  }

  // ── Selección del indicador que reemplaza (modal) ─────────────────
  abrirModalIndicadorReemplaza(): void {
    this.modalIndicadorReemplaza.set(true);
  }

  /** R32: agrega el indicador elegido a la lista (sin repetir) y cierra el modal. */
  onIndicadorReemplazaAceptado(id: string): void {
    const fila = this.filasIndicadorReemplaza.find((o) => o.id === id);
    if (fila && !this.indicadoresReemplaza().some((r) => r['id'] === id)) {
      this.indicadoresReemplaza.update((lista) => [...lista, fila]);
    }
    this.modalIndicadorReemplaza.set(false);
  }

  quitarIndicadorReemplaza(id: string): void {
    this.indicadoresReemplaza.update((lista) => lista.filter((r) => r['id'] !== id));
  }

  /** Cambiar la dimensión reinicia la unidad de medida (sus opciones dependen de la dimensión). */
  onDimensionChange(valor: string): void {
    this.dimension.set(valor);
    this.unidadMedida.set('');
  }


  // ── Tablas dinámicas ──────────────────────────────────────────────
  agregarVariable(): void {
    this.variables.update((f) => [...f, { variable: '', descripcion: '', fuente: '', tipoVariable: '' }]);
  }
  actualizarVariable(i: number, campo: keyof FilaVariable, valor: string): void {
    this.variables.update((f) => f.map((fila, idx) => (idx === i ? { ...fila, [campo]: valor } : fila)));
  }
  eliminarVariable(i: number): void {
    this.variables.update((f) => {
      const next = f.filter((_, idx) => idx !== i);
      return next.length ? next : [{ variable: '', descripcion: '', fuente: '', tipoVariable: '' }];
    });
  }
  /** Al elegir una Variable conocida, autocompleta Descripción, Fuente y Tipo de esa fila. */
  onVariableSeleccionada(i: number, variable: string): void {
    const delPrograma = this.indicadoresDelPrograma().flatMap((ind) => ind.variables).find((v) => v.variable === variable);
    const d = delPrograma ?? DICC_POR_VARIABLE[variable];
    this.variables.update((f) => f.map((fila, idx) => (idx === i
      ? { ...fila, variable, ...(d ? { descripcion: d.descripcion, fuente: d.fuente, tipoVariable: d.tipoVariable } : {}) }
      : fila)));
  }

  agregarValidacion(): void {
    this.validaciones.update((f) => [...f, { elemento: '', descripcion: '' }]);
  }
  actualizarValidacion(i: number, campo: keyof FilaValidacion, valor: string): void {
    this.validaciones.update((f) => f.map((fila, idx) => (idx === i ? { ...fila, [campo]: valor } : fila)));
  }
  eliminarValidacion(i: number): void {
    this.validaciones.update((f) => {
      const next = f.filter((_, idx) => idx !== i);
      return next.length ? next : [{ elemento: '', descripcion: '' }];
    });
  }
  /** Al elegir un Elemento conocido, autocompleta su Descripción. */
  onElementoSeleccionado(i: number, elemento: string): void {
    const delPrograma = this.indicadoresDelPrograma().flatMap((ind) => ind.validaciones).find((v) => v.elemento === elemento);
    const desc = delPrograma?.descripcion ?? VALID_POR_ELEMENTO[elemento];
    this.validaciones.update((f) => f.map((fila, idx) => (idx === i
      ? { ...fila, elemento, ...(desc !== undefined ? { descripcion: desc } : {}) }
      : fila)));
  }

  /** Rellena todo el formulario con los datos de un indicador de ejemplo (del Excel), para modificarlo. */
  cargarDesde(ind: IndicadorDemo): void {
    this.programa.set(OPCIONES_PROGRAMA.find((p) => p.codigo === ind.pp) ?? null);
    this.producto.set(ind.productoCodigo ? (OPCIONES_PRODUCTO.find((p) => p.codigo === ind.productoCodigo) ?? null) : null);
    this.nombre.set(ind.nombre);
    this.nivelMedicion.set(ind.nivelMedicion);
    this.dimension.set(ind.dimension);
    this.unidadMedida.set(ind.unidad);
    this.sentido.set(ind.sentido);
    this.tipoCalculo.set(ind.tipoCalculo);
    this.numerador.set(ind.numerador);
    this.denominador.set(ind.denominador);
    this.formula.set(ind.formula);
    this.tipoFuente.set(ind.tipoFuente);
    this.fuentesDatos.set(this.parseFuentes(ind.fuenteDatos));
    this.limitacion.set(ind.limitacion);
    this.supuestos.set(ind.supuestos);
    this.precisiones.set(ind.precisiones);
    this.periodicidad.set(ind.periodicidad);
    this.alcanceGeografico.set(/\bRegional\b/.test(ind.alcance) ? 'Nacional y Regional' : 'Nacional');
    // N° 35: con Alcance «Nacional» el Nivel responsable solo puede ser «Nacional».
    this.nivelResponsable.set(
      this.alcanceGeografico() === 'Nacional' && ind.nivelResponsable === 'Regional' ? 'Nacional' : ind.nivelResponsable,
    );
    this.programacion.set('NO'); // Vigencia en procesos fija en «No» (deshabilitada).
    this.gestion.set('NO');
    this.evaluacion.set('NO');
    this.anioInicioManual.set(ind.anioInicio || '----');
    this.anioFinMedicion.set(ind.anioFin || '----');
    this.vigenciaOriginal.set({ p: ind.programacion, g: ind.gestion, e: ind.evaluacion });
    this.estadoVigencia.set(ind.estado);
    this.fechaDesde.set(ind.fechaDesde || '--/--/----');
    this.fechaHasta.set(ind.fechaHasta || '--/--/----');
    this.desagArea.set([...new Set(ind.desagregaciones.map((d) => d.area).filter(Boolean))]);
    this.desagPeriodicidad.set(ind.desagregaciones[0]?.periodicidad ?? '');
    this.desagAmbitos.set([...new Set(ind.desagregaciones.map((d) => d.ambito).filter(Boolean))]);
    this.variables.set(ind.variables.length ? ind.variables.map((v) => ({ ...v })) : [{ variable: '', descripcion: '', fuente: '', tipoVariable: '' }]);
    this.validaciones.set(ind.validaciones.length ? ind.validaciones.map((v) => ({ ...v })) : [{ elemento: '', descripcion: '' }]);
    this.codigoComentado.set({ name: 'Código comentado.pdf', size: 500 * 1024 });
    this.sustento.set({ name: 'Sustento.pdf', size: 500 * 1024 });
    // Foto de los campos editables: «Aceptar» se habilita solo cuando algo cambie respecto de esta.
    this.snapshotMod.set(this.estadoModificables());
  }

  /**
   * Rellena el formulario desde un registro ya guardado en la solicitud (IndicadorDetalleResumen), para editarlo
   * en estado «Elaborado» (obs. N° 39). Es el inverso de `aceptar()`: reconstruye los valores de cada campo.
   */
  cargarDesdeResumen(r: IndicadorDetalleResumen): void {
    const siNoInv = (v: string) => (v === 'Sí' ? 'SI' : v === 'No' ? 'NO' : v);
    this.programa.set(OPCIONES_PROGRAMA.find((p) => p.codigo === r.programaCodigo) ?? null);
    this.producto.set(r.productoCodigo ? (OPCIONES_PRODUCTO.find((p) => p.codigo === r.productoCodigo) ?? null) : null);
    this.codigo.set(r.codigo);
    this.nombre.set(r.nombre);
    this.nivelMedicion.set(r.nivelMedicion);
    this.dimension.set(this.opcDimension.find((o) => o.label === r.dimension)?.value ?? r.dimension);
    this.unidadMedida.set(r.unidadMedida);
    this.sentido.set(r.sentido);
    this.tipoCalculo.set(this.opcTipoCalculo.find((o) => o.label === r.tipoCalculo)?.value ?? r.tipoCalculo);
    this.numerador.set(r.numerador);
    this.denominador.set(r.denominador);
    this.formula.set(r.formula);
    this.tipoFuente.set(r.tipoFuente);
    this.fuentesDatos.set(this.parseFuentes(r.fuenteDatos));
    this.limitacion.set(r.limitacion);
    this.supuestos.set(r.supuestos);
    this.precisiones.set(r.precisiones);
    this.periodicidad.set(r.periodicidad);
    this.alcanceGeografico.set(r.alcanceGeografico);
    this.nivelResponsable.set(r.nivelResponsable);
    this.programacion.set(siNoInv(r.programacion));
    this.gestion.set(siNoInv(r.gestion));
    this.evaluacion.set(siNoInv(r.evaluacion));
    this.anioInicioManual.set(r.anioInicio || '----');
    this.anioFinMedicion.set(r.anioFin || '----');
    this.estadoVigencia.set(r.estado === 'Sí' ? 'SI' : r.estado === 'No' ? 'NO' : r.estado);
    this.fechaDesde.set(r.fechaDesde || '--/--/----');
    this.fechaHasta.set(r.fechaHasta || '--/--/----');
    this.desagArea.set([...new Set(r.desagregaciones.map((d) => d.area).filter(Boolean))]);
    this.desagPeriodicidad.set(r.desagregaciones[0]?.periodicidad ?? '');
    this.desagAmbitos.set([...new Set(r.desagregaciones.map((d) => d.ambito).filter(Boolean))]);
    this.variables.set(r.variables.length ? r.variables.map((v) => ({ ...v })) : [{ variable: '', descripcion: '', fuente: '', tipoVariable: '' }]);
    this.validaciones.set(r.validaciones.length ? r.validaciones.map((v) => ({ ...v })) : [{ elemento: '', descripcion: '' }]);
    this.codigoComentado.set(r.codigoComentado ? { name: r.codigoComentado.nombre, size: 500 * 1024 } : null);
    this.sustento.set(r.sustento ? { name: r.sustento.nombre, size: 500 * 1024 } : null);
  }

  // ── Archivos ──────────────────────────────────────────────────────
  onCodigoComentadoConfirmado(archivo: File): void {
    this.codigoComentado.set(archivo);
    this.panelCodigoComentado.set(false);
  }
  onSustentoConfirmado(archivo: File): void {
    this.sustento.set(archivo);
    this.panelSustento.set(false);
  }
}
