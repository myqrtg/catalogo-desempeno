import { TestBed } from '@angular/core/testing';

import { FuentesDatosStore } from './fuentes-datos.store';

describe('FuentesDatosStore (Catálogo de fuentes de datos)', () => {
  let store: FuentesDatosStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(FuentesDatosStore);
  });

  it('arranca con fuentes de ejemplo: solo las vigentes van a la lista del indicador, con su tipo', () => {
    expect(store.registros().length).toBe(6);
    expect(store.vigentes().map((f) => f.codigo)).toEqual(['0001', '0002', '0003', '0004', '0005']);
    expect(store.vigentes().filter((f) => f.tipo === 'INEI').length).toBe(2);
  });

  it('Creación: Grabar → Elaborado; Verificar → Verificado; el sistema la procesa → Aceptado y la fuente queda vigente', () => {
    const s = store.grabar(null, 'creacion', { codigo: '', tipo: 'INEI', nombre: 'Encuesta Nacional de Hogares (ENAHO)', vigente: true }, null, 'JUAN');
    expect(s.estado).toBe('Elaborado');
    // El código lo genera el sistema recién al aceptar.
    expect(s.datos.codigo).toBe('');

    store.verificar(s.id, 'JUAN');
    expect(store.obtener(s.id)!.estado).toBe('Verificado');

    store.procesarAceptada(s.id);
    expect(store.obtener(s.id)!.estado).toBe('Aceptado');
    // Correlativo incremental de 4 dígitos: el mayor código existente es 0006.
    expect(store.obtener(s.id)!.datos.codigo).toBe('0007');
    const fuente = store.registros().find((f) => f.codigo === '0007')!;
    expect(fuente.tipo).toBe('INEI');
    expect(fuente.vigente).toBeTrue();
    expect(fuente.fechaHasta).toBeNull();
    expect(store.obtener(s.id)!.historial.map((h) => h.estado)).toEqual(['Elaborado', 'Verificado', 'Aceptado']);
    // La aceptación automática queda a nombre de quien verificó.
    expect(store.obtener(s.id)!.historial[2].usuario).toBe('JUAN');
  });

  it('Modificación: cambia el tipo y, con vigencia «No», la fuente queda inactiva con Fecha hasta', () => {
    const sij = store.registros().find((f) => f.codigo === '0003')!;
    const s = store.grabar(null, 'modificacion', { codigo: sij.codigo, tipo: 'Ambos', nombre: sij.nombre, vigente: false }, sij.id, 'JUAN');
    store.verificar(s.id, 'JUAN');
    store.procesarAceptada(s.id);

    const actualizada = store.obtenerRegistro(sij.id)!;
    expect(actualizada.tipo).toBe('Ambos');
    expect(actualizada.vigente).toBeFalse();
    expect(actualizada.fechaHasta).not.toBeNull();
    expect(store.vigentes().some((f) => f.id === sij.id)).toBeFalse();
  });

  it('Eliminar deja la solicitud en «Eliminado» sin tocar el catálogo', () => {
    const antes = store.registros().length;
    const s = store.grabar(null, 'creacion', { codigo: '', tipo: 'Registros Administrativos', nombre: 'Padrón nominal', vigente: true }, null, 'JUAN');
    store.eliminar(s.id, 'JUAN');
    expect(store.obtener(s.id)!.estado).toBe('Eliminado');
    expect(store.registros().length).toBe(antes);
  });

  it('valida duplicados de nombre, y bloquea una segunda solicitud en curso sobre la misma fuente', () => {
    expect(store.nombreDuplicado('encuesta demografica y de salud familiar (endes)', null, null)).toBeTrue();
    // RENAMU 2019 está inactiva: su nombre se puede reutilizar.
    expect(store.nombreDuplicado('Registro Nacional de Municipalidades (RENAMU) 2019', null, null)).toBeFalse();

    const endes = store.registros().find((f) => f.codigo === '0001')!;
    const s = store.grabar(null, 'modificacion', { codigo: endes.codigo, tipo: 'INEI', nombre: 'ENDES continua', vigente: true }, endes.id, 'JUAN');
    expect(store.solicitudEnCurso(endes.id, null)?.id).toBe(s.id);
    expect(store.solicitudEnCurso(endes.id, s.id)).toBeNull();
  });

  it('historial del registro: una versión por solicitud aceptada, la más reciente primero', () => {
    const renamu = store.registros().find((f) => f.codigo === '0006')!;
    const versiones = store.historialRegistro(renamu.id);
    expect(versiones.map((v) => v.solicitud.tipoAccion)).toEqual(['modificacion', 'creacion']);
    expect(versiones[0].vigente).toBeFalse();
    expect(versiones[1].tipo).toBe('INEI');
  });
});
