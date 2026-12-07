import { TestBed } from '@angular/core/testing';

import { UnidadesMedidaStore } from './unidades-medida.store';

describe('UnidadesMedidaStore (Catálogo de unidades de medida)', () => {
  let store: UnidadesMedidaStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(UnidadesMedidaStore);
  });

  it('arranca con unidades de ejemplo: solo las vigentes van a la lista del indicador', () => {
    expect(store.registros().length).toBe(6);
    expect(store.vigentes().map((u) => u.nombre)).toEqual(['Porcentaje', 'Tasa', 'Índice', 'Ratio', 'Promedio']);
  });

  it('Creación: Grabar → Elaborado; Verificar → Verificado; el sistema la procesa → Aceptado y la unidad queda vigente', () => {
    const s = store.grabar(null, 'creacion', { codigo: '', nombre: 'Kilogramo', vigente: true }, null, 'JUAN');
    expect(s.estado).toBe('Elaborado');
    // El código lo genera el sistema recién al aceptar.
    expect(s.datos.codigo).toBe('');

    store.verificar(s.id, 'JUAN');
    expect(store.obtener(s.id)!.estado).toBe('Verificado');

    store.procesarAceptada(s.id);
    expect(store.obtener(s.id)!.estado).toBe('Aceptado');
    // Correlativo incremental: el mayor código existente es 006.
    expect(store.obtener(s.id)!.datos.codigo).toBe('007');
    const unidad = store.registros().find((u) => u.codigo === '007')!;
    expect(unidad.nombre).toBe('Kilogramo');
    expect(unidad.vigente).toBeTrue();
    expect(unidad.fechaHasta).toBeNull();
    expect(store.obtener(s.id)!.historial.map((h) => h.estado)).toEqual(['Elaborado', 'Verificado', 'Aceptado']);
    // La aceptación automática queda a nombre de quien verificó.
    expect(store.obtener(s.id)!.historial[2].usuario).toBe('JUAN');
  });

  it('Modificación con vigencia «No»: al aceptarse la unidad queda inactiva con Fecha hasta', () => {
    const tasa = store.registros().find((u) => u.nombre === 'Tasa')!;
    const s = store.grabar(null, 'modificacion', { codigo: tasa.codigo, nombre: 'Tasa', vigente: false }, tasa.id, 'JUAN');
    store.verificar(s.id, 'JUAN');
    store.procesarAceptada(s.id);

    const actualizada = store.obtenerRegistro(tasa.id)!;
    expect(actualizada.vigente).toBeFalse();
    expect(actualizada.fechaHasta).not.toBeNull();
    expect(store.vigentes().some((u) => u.id === tasa.id)).toBeFalse();
  });

  it('Eliminar deja la solicitud en «Eliminado» sin tocar el catálogo', () => {
    const antes = store.registros().length;
    const s = store.grabar(null, 'creacion', { codigo: '', nombre: 'Metro', vigente: true }, null, 'JUAN');
    store.eliminar(s.id, 'JUAN');
    expect(store.obtener(s.id)!.estado).toBe('Eliminado');
    expect(store.registros().length).toBe(antes);
  });

  it('valida duplicados de nombre, y bloquea una segunda solicitud en curso sobre la misma unidad', () => {
    expect(store.nombreDuplicado('porcentaje', null, null)).toBeTrue();
    // «Proporción» está inactiva: su nombre se puede reutilizar.
    expect(store.nombreDuplicado('Proporción', null, null)).toBeFalse();

    const indice = store.registros().find((u) => u.nombre === 'Índice')!;
    const s = store.grabar(null, 'modificacion', { codigo: indice.codigo, nombre: 'Índice compuesto', vigente: true }, indice.id, 'JUAN');
    expect(store.solicitudEnCurso(indice.id, null)?.id).toBe(s.id);
    expect(store.solicitudEnCurso(indice.id, s.id)).toBeNull();
  });

  it('historial del registro: una versión por solicitud aceptada, la más reciente primero, con su periodo de vigencia', () => {
    const proporcion = store.registros().find((u) => u.nombre === 'Proporción')!;
    const versiones = store.historialRegistro(proporcion.id);
    expect(versiones.map((v) => v.solicitud.tipoAccion)).toEqual(['modificacion', 'creacion']);
    expect(versiones[0].vigente).toBeFalse();
    // La versión de Creación termina el día anterior a la aceptación de la Modificación.
    expect(new Date(versiones[1].fechaHasta!).getDate()).toBe(new Date(versiones[0].fechaDesde).getDate() - 1);

    // Una Creación nueva, al aceptarse, queda en el historial de la unidad que crea.
    const s = store.grabar(null, 'creacion', { codigo: '', nombre: 'Litro', vigente: true }, null, 'JUAN');
    store.verificar(s.id, 'JUAN');
    store.procesarAceptada(s.id);
    const litro = store.registros().find((u) => u.nombre === 'Litro')!;
    expect(store.historialRegistro(litro.id).map((v) => v.solicitud.id)).toEqual([s.id]);
  });
});
