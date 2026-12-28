import type { PerfilItem } from '../core/api/auth-api.service';

/**
 * Usuarios de demostración del taller. Entran con su DNI y la contraseña común.
 *
 * - Ana (creador) registra y verifica solicitudes.
 * - Luis (evaluador) valida, observa o rechaza lo verificado.
 * - María (aprobador) aprueba lo validado por el evaluador.
 * - Carla tiene dos perfiles: sirve para mostrar el cambio de perfil desde el menú del usuario.
 *
 * Son datos de ejemplo: no hay contraseñas reales ni se validan contra un servidor.
 */
export const CONTRASENA_DEMO = 'Taller2026*';

export interface UsuarioDemo {
  id: string;
  dni: string;
  email: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  /** Nombre a mostrar en la barra superior; si falta, la UI cae al rol del perfil. */
  nombre?: string;
  /** Oficina a mostrar en la barra superior; si falta, se arma con entidad/unidad. */
  oficina?: string;
  /** Qué muestra en el panel de usuarios del login. */
  descripcion: string;
  perfiles: PerfilItem[];
}

const ENTIDAD = {
  entidad: 'Ministerio de Economía y Finanzas',
  entidadId: 'ent-mef',
  entidadCodigo: '0001',
  entidadSiglas: 'MEF',
  ue: null,
  ueId: null,
  ueSiglas: null,
  unidad: 'Dirección de Calidad del Gasto Público',
  unidadSigla: 'DCGP',
  unidadId: 'uo-dcgp',
  procedimiento: 'Registro de indicadores de desempeño',
  procedimientoCodigo: 'RID',
  nivelAmbito: 'PLIEGO' as const,
  entidadAmbitoId: 'amb-gn',
  entidadAmbitoCodigo: 'GN',
};

function perfil(id: string, rolCodigo: 'CREADOR' | 'APROBADOR', rol: string, perfilFuncional: string): PerfilItem {
  return { id, ...ENTIDAD, rol, rolCodigo, perfilFuncional };
}

export const USUARIOS_DEMO: UsuarioDemo[] = [
  {
    id: 'usr-ana',
    dni: '11111111',
    email: 'juan.perez@taller.pe',
    nombres: 'Juan Doe',
    apellidoPaterno: 'Perez',
    apellidoMaterno: 'Perez',
    nombre: 'Juan Doe Perez Perez',
    oficina: 'DCGP',
    descripcion: 'Creador: registra y verifica solicitudes',
    perfiles: [perfil('perfil-ana-creador', 'CREADOR', 'Creador', 'Operador de indicadores de desempeño')],
  },
  {
    id: 'usr-luis',
    dni: '22222222',
    email: 'luis.ramirez@taller.pe',
    nombres: 'Luis',
    apellidoPaterno: 'Ramirez',
    apellidoMaterno: 'Torres',
    nombre: 'Luis Ramirez Torres',
    oficina: 'DCGP',
    descripcion: 'Evaluador: valida, observa o rechaza',
    perfiles: [perfil('perfil-luis-aprobador', 'APROBADOR', 'Evaluador', 'Evaluador de indicadores de desempeño')],
  },
  {
    id: 'usr-maria',
    dni: '44444444',
    email: 'maria.gonzales@taller.pe',
    nombres: 'Maria',
    apellidoPaterno: 'Gonzales',
    apellidoMaterno: 'Rojas',
    nombre: 'Maria Gonzales Rojas',
    oficina: 'DCGP',
    descripcion: 'Aprobador: aprueba lo validado por el evaluador',
    perfiles: [perfil('perfil-maria-aprobador', 'APROBADOR', 'Aprobador', 'Aprobador de indicadores de desempeño')],
  },
  {
    id: 'usr-carla',
    dni: '33333333',
    email: 'carla.mendoza@taller.pe',
    nombres: 'Carla',
    apellidoPaterno: 'Mendoza',
    apellidoMaterno: 'Ríos',
    descripcion: 'Dos perfiles: creador y aprobador (cambia de perfil)',
    perfiles: [
      perfil('perfil-carla-creador', 'CREADOR', 'Creador', 'Operador de indicadores de desempeño'),
      perfil('perfil-carla-aprobador', 'APROBADOR', 'Aprobador', 'Aprobador de indicadores de desempeño'),
    ],
  },
];

export function buscarUsuarioPorPerfil(perfilId: string): { usuario: UsuarioDemo; perfil: PerfilItem } | null {
  for (const usuario of USUARIOS_DEMO) {
    const encontrado = usuario.perfiles.find((p) => p.id === perfilId);
    if (encontrado) return { usuario, perfil: encontrado };
  }
  return null;
}
