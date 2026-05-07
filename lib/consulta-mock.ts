export interface OrdenJudicial {
  id: string;
  tipo: string;
  tribunal: string;
  numeroCausa: string;
  fecha: string;
  estado: 'Vigente' | 'Cumplida' | 'Revocada';
  descripcion: string;
  delito?: string;
}

export interface FuenteDatos {
  nombre: string;
  codigo: string;
  ultimaActualizacion: string;
  estado: 'Activa' | 'Histórica';
  datos: Record<string, string>;
}

export interface PersonaMock {
  rutNumero: number;
  nombreCompleto: string;
  nombres: string;
  apellidos: string;
  fechaNacimiento: string;
  edad: number;
  genero: 'Masculino' | 'Femenino';
  nacionalidad: string;
  estadoCivil: string;
  ocupacion: string;
  direccion: string;
  comuna: string;
  region: string;
  telefono: string;
  email: string;
  foto: string;
  ordenesJudiciales: OrdenJudicial[];
  enListaNegra: boolean;
  motivoListaNegra?: string;
  fechaListaNegra?: string;
  categoriaListaNegra?: string;
  nivelAlerta?: string;
  fuentes: FuenteDatos[];
}

export function calcularDV(rutNumero: number): string {
  let suma = 0;
  let multiplicador = 2;
  const digitos = rutNumero.toString().split('').reverse();
  for (const d of digitos) {
    suma += parseInt(d) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return resto.toString();
}

export function formatearRUT(rutNumero: number): string {
  const dv = calcularDV(rutNumero);
  const rutStr = rutNumero.toString();
  const chars = rutStr.split('').reverse();
  let formatted = '';
  for (let i = 0; i < chars.length; i++) {
    if (i > 0 && i % 3 === 0) formatted = '.' + formatted;
    formatted = chars[i] + formatted;
  }
  return `${formatted}-${dv}`;
}

export function formatearRUTInput(valor: string): string {
  const solo = valor.replace(/\D/g, '').slice(0, 8);
  if (!solo) return '';
  const chars = solo.split('').reverse();
  let f = '';
  for (let i = 0; i < chars.length; i++) {
    if (i > 0 && i % 3 === 0) f = '.' + f;
    f = chars[i] + f;
  }
  return f;
}

const PERSONAS_MOCK: PersonaMock[] = [
  // 1 — Perfil limpio
  {
    rutNumero: 12345678,
    nombreCompleto: 'Juan Pablo Rojas Morales',
    nombres: 'Juan Pablo',
    apellidos: 'Rojas Morales',
    fechaNacimiento: '1985-03-15',
    edad: 39,
    genero: 'Masculino',
    nacionalidad: 'Chilena',
    estadoCivil: 'Casado',
    ocupacion: 'Ingeniero Civil',
    direccion: 'Av. Providencia 1234, Depto 502',
    comuna: 'Providencia',
    region: 'Región Metropolitana',
    telefono: '+56 9 8765 4321',
    email: 'jprojas@gmail.com',
    foto: 'https://i.pravatar.cc/200?img=11',
    ordenesJudiciales: [],
    enListaNegra: false,
    fuentes: [
      {
        nombre: 'Registro Civil e Identificación',
        codigo: 'SRC',
        ultimaActualizacion: '2024-11-20',
        estado: 'Activa',
        datos: {
          'Tipo documento': 'Cédula de Identidad',
          'Número serie': 'A-123456789',
          'Fecha emisión': '2022-03-15',
          'Fecha vencimiento': '2032-03-15',
          'Estado civil': 'Casado',
          'Cónyuge': 'María Fernanda González López',
          'Fecha matrimonio': '2012-07-20',
          'Región nacimiento': 'Región Metropolitana',
        },
      },
      {
        nombre: 'SII – Servicio de Impuestos Internos',
        codigo: 'SII',
        ultimaActualizacion: '2025-01-15',
        estado: 'Activa',
        datos: {
          'Actividad económica': 'Ingeniería y actividades conexas',
          'Código SIC': '7110',
          'Inicio actividades': '2010-08-01',
          'Tipo contribuyente': 'Primera Categoría',
          'Situación tributaria': 'Al día',
          'Empresa empleadora': 'Constructora Sur S.A.',
          'RUT empresa': '76.543.210-9',
        },
      },
      {
        nombre: 'FONASA',
        codigo: 'FNSA',
        ultimaActualizacion: '2024-12-01',
        estado: 'Activa',
        datos: {
          'Sistema salud': 'FONASA',
          'Tramo': 'C',
          'Estado afiliación': 'Activo',
          'Cargas familiares': '2',
          'Cónyuge afiliada': 'Sí',
        },
      },
      {
        nombre: 'AFP Capital',
        codigo: 'AFP',
        ultimaActualizacion: '2025-01-10',
        estado: 'Activa',
        datos: {
          'AFP': 'Capital',
          'Tipo afiliado': 'Dependiente',
          'Saldo aproximado': '$45.230.000',
          'Cotizando': 'Sí',
          'Fecha afiliación': '2008-03-01',
        },
      },
      {
        nombre: 'Municipalidad de Providencia',
        codigo: 'MUN',
        ultimaActualizacion: '2024-09-30',
        estado: 'Activa',
        datos: {
          'Permiso circulación': 'Al día',
          'Patente vehículo': 'DKLN-45',
          'Contribuciones': 'Al día',
          'Unidad vecinal': 'N° 14',
        },
      },
    ],
  },

  // 2 — Con órdenes judiciales
  {
    rutNumero: 9876543,
    nombreCompleto: 'María José González Pinto',
    nombres: 'María José',
    apellidos: 'González Pinto',
    fechaNacimiento: '1992-07-28',
    edad: 32,
    genero: 'Femenino',
    nacionalidad: 'Chilena',
    estadoCivil: 'Divorciada',
    ocupacion: 'Contadora Auditora',
    direccion: 'Los Aromos 456, Casa B',
    comuna: 'Las Condes',
    region: 'Región Metropolitana',
    telefono: '+56 9 6543 2109',
    email: 'mjgonzalez@outlook.com',
    foto: 'https://i.pravatar.cc/200?img=45',
    ordenesJudiciales: [
      {
        id: 'OJ-2024-001',
        tipo: 'Orden de Arresto',
        tribunal: 'Juzgado de Garantía de Las Condes',
        numeroCausa: 'RUC 2024-1234567-8',
        fecha: '2024-08-15',
        estado: 'Vigente',
        descripcion: 'Orden de arresto por incumplimiento de obligaciones alimentarias.',
        delito: 'Delito de Alimentos',
      },
      {
        id: 'OJ-2023-087',
        tipo: 'Medida Cautelar',
        tribunal: 'Tribunal de Familia Las Condes',
        numeroCausa: 'RUC 2023-9876543-1',
        fecha: '2023-11-03',
        estado: 'Vigente',
        descripcion: 'Prohibición de acercamiento al domicilio de la parte denunciante.',
        delito: 'Violencia Intrafamiliar',
      },
    ],
    enListaNegra: false,
    fuentes: [
      {
        nombre: 'Registro Civil e Identificación',
        codigo: 'SRC',
        ultimaActualizacion: '2024-10-05',
        estado: 'Activa',
        datos: {
          'Tipo documento': 'Cédula de Identidad',
          'Número serie': 'B-987654321',
          'Fecha emisión': '2021-07-28',
          'Fecha vencimiento': '2031-07-28',
          'Estado civil': 'Divorciada',
          'Fecha divorcio': '2020-03-12',
          'Región nacimiento': 'Región de Valparaíso',
        },
      },
      {
        nombre: 'Poder Judicial',
        codigo: 'PJ',
        ultimaActualizacion: '2024-11-30',
        estado: 'Activa',
        datos: {
          'Causas activas': '2',
          'Última causa': 'RUC 2024-1234567-8',
          'Tribunal principal': 'Juzgado de Garantía Las Condes',
          'Estado general': 'Con causas pendientes',
          'Defensor': 'Abogado particular',
        },
      },
      {
        nombre: 'SII – Servicio de Impuestos Internos',
        codigo: 'SII',
        ultimaActualizacion: '2025-01-08',
        estado: 'Activa',
        datos: {
          'Actividad económica': 'Servicios contables y auditoría',
          'Inicio actividades': '2016-02-15',
          'Tipo contribuyente': 'Segunda Categoría',
          'Situación tributaria': 'Al día',
          'Empresa empleadora': 'Auditores Asociados SpA',
        },
      },
      {
        nombre: 'ISAPRE Cruz Blanca',
        codigo: 'ISP',
        ultimaActualizacion: '2024-12-15',
        estado: 'Activa',
        datos: {
          'Sistema salud': 'ISAPRE Cruz Blanca',
          'Plan': 'Plan Oro',
          'Estado afiliación': 'Activo',
          'Cargas familiares': '1',
          'Prima mensual': '$95.000',
        },
      },
    ],
  },

  // 3 — En lista negra (sin órdenes)
  {
    rutNumero: 11223344,
    nombreCompleto: 'Carlos Andrés Muñoz Silva',
    nombres: 'Carlos Andrés',
    apellidos: 'Muñoz Silva',
    fechaNacimiento: '1978-11-02',
    edad: 46,
    genero: 'Masculino',
    nacionalidad: 'Chilena',
    estadoCivil: 'Soltero',
    ocupacion: 'Comerciante',
    direccion: 'Av. Libertad 789, Local 3',
    comuna: 'Maipú',
    region: 'Región Metropolitana',
    telefono: '+56 9 7890 1234',
    email: 'camunoz@yahoo.com',
    foto: 'https://i.pravatar.cc/200?img=3',
    ordenesJudiciales: [],
    enListaNegra: true,
    motivoListaNegra: 'Fraude comercial y estafa reiterada a proveedores nacionales.',
    fechaListaNegra: '2023-05-10',
    categoriaListaNegra: 'Fraude Comercial',
    nivelAlerta: 'CRÍTICO',
    fuentes: [
      {
        nombre: 'Registro Civil e Identificación',
        codigo: 'SRC',
        ultimaActualizacion: '2024-06-15',
        estado: 'Activa',
        datos: {
          'Tipo documento': 'Cédula de Identidad',
          'Número serie': 'C-112233445',
          'Fecha emisión': '2019-11-02',
          'Fecha vencimiento': '2029-11-02',
          'Estado civil': 'Soltero',
          'Región nacimiento': 'Región del Biobío',
        },
      },
      {
        nombre: 'DICOM / Equifax',
        codigo: 'DCM',
        ultimaActualizacion: '2024-11-28',
        estado: 'Activa',
        datos: {
          'Estado financiero': 'Con protestos',
          'N° protestos activos': '7',
          'Monto total deuda': '$28.450.000',
          'Última actualización': '2024-10-15',
          'Tipo deuda principal': 'Comercial',
          'Años en DICOM': '3',
        },
      },
      {
        nombre: 'SII – Servicio de Impuestos Internos',
        codigo: 'SII',
        ultimaActualizacion: '2025-01-02',
        estado: 'Activa',
        datos: {
          'Actividad económica': 'Comercio al por mayor y menor',
          'Inicio actividades': '2005-03-20',
          'Tipo contribuyente': 'Primera Categoría',
          'Situación tributaria': 'Con observaciones',
          'Empresas vinculadas': '3',
        },
      },
      {
        nombre: 'Lista Negra NexoData',
        codigo: 'LN',
        ultimaActualizacion: '2023-05-10',
        estado: 'Activa',
        datos: {
          'Estado': 'BLOQUEADO',
          'Categoría': 'Fraude Comercial',
          'Fecha ingreso lista': '2023-05-10',
          'Operador registro': 'Sistema automático',
          'Nivel alerta': 'CRÍTICO',
        },
      },
    ],
  },

  // 4 — Ambas alertas (judicial + lista negra)
  {
    rutNumero: 5566778,
    nombreCompleto: 'Ana Beatriz Fernández Castro',
    nombres: 'Ana Beatriz',
    apellidos: 'Fernández Castro',
    fechaNacimiento: '1969-04-19',
    edad: 55,
    genero: 'Femenino',
    nacionalidad: 'Chilena',
    estadoCivil: 'Viuda',
    ocupacion: 'Empresaria',
    direccion: 'Calle Los Olivos 321',
    comuna: 'Vitacura',
    region: 'Región Metropolitana',
    telefono: '+56 9 4321 9876',
    email: 'abfernandez@empresa.cl',
    foto: 'https://i.pravatar.cc/200?img=47',
    ordenesJudiciales: [
      {
        id: 'OJ-2024-219',
        tipo: 'Formalización',
        tribunal: 'Juzgado de Garantía de Vitacura',
        numeroCausa: 'RUC 2024-5566778-0',
        fecha: '2024-05-22',
        estado: 'Vigente',
        descripcion: 'Imputada formalizada por delitos tributarios y lavado de activos ante el Ministerio Público.',
        delito: 'Delito Tributario / Lavado de Activos',
      },
    ],
    enListaNegra: true,
    motivoListaNegra: 'Investigada por lavado de activos y asociación ilícita con red de empresas fantasma.',
    fechaListaNegra: '2024-06-01',
    categoriaListaNegra: 'Lavado de Activos',
    nivelAlerta: 'CRÍTICO',
    fuentes: [
      {
        nombre: 'Registro Civil e Identificación',
        codigo: 'SRC',
        ultimaActualizacion: '2024-07-12',
        estado: 'Activa',
        datos: {
          'Tipo documento': 'Cédula de Identidad',
          'Número serie': 'D-556677890',
          'Fecha emisión': '2018-04-19',
          'Fecha vencimiento': '2028-04-19',
          'Estado civil': 'Viuda',
          'Región nacimiento': 'Región Metropolitana',
        },
      },
      {
        nombre: 'Poder Judicial',
        codigo: 'PJ',
        ultimaActualizacion: '2024-12-15',
        estado: 'Activa',
        datos: {
          'Causas activas': '1',
          'Última causa': 'RUC 2024-5566778-0',
          'Tribunal': 'Juzgado de Garantía de Vitacura',
          'Estado': 'Formalizada',
          'Fiscal a cargo': 'Fiscalía Metropolitana Occidente',
        },
      },
      {
        nombre: 'UAF – Unidad de Análisis Financiero',
        codigo: 'UAF',
        ultimaActualizacion: '2024-08-30',
        estado: 'Activa',
        datos: {
          'Reporte de operación sospechosa': 'Sí',
          'Número ROS': 'ROS-2024-1847',
          'Entidad reportante': 'Banco de Chile',
          'Monto operación': '$450.000.000',
          'Tipo operación': 'Transferencia internacional sospechosa',
        },
      },
      {
        nombre: 'SII – Servicio de Impuestos Internos',
        codigo: 'SII',
        ultimaActualizacion: '2025-01-14',
        estado: 'Activa',
        datos: {
          'Actividad económica': 'Holding y actividades financieras',
          'Inicio actividades': '1998-09-10',
          'Tipo contribuyente': 'Primera Categoría',
          'Situación tributaria': 'Investigado – Proceso SII',
          'Empresas directoras': '5',
        },
      },
      {
        nombre: 'Lista Negra NexoData',
        codigo: 'LN',
        ultimaActualizacion: '2024-06-01',
        estado: 'Activa',
        datos: {
          'Estado': 'BLOQUEADO',
          'Categoría': 'Lavado de Activos',
          'Fecha ingreso lista': '2024-06-01',
          'Nivel alerta': 'CRÍTICO',
          'Vinculación': 'Investigación penal activa',
        },
      },
    ],
  },

  // 5 — Datos incompletos + orden judicial
  {
    rutNumero: 33445566,
    nombreCompleto: 'Roberto Ignacio Pérez Lagos',
    nombres: 'Roberto Ignacio',
    apellidos: 'Pérez Lagos',
    fechaNacimiento: '2000-08-30',
    edad: 24,
    genero: 'Masculino',
    nacionalidad: 'Chilena',
    estadoCivil: 'Soltero',
    ocupacion: 'Estudiante universitario',
    direccion: 'Pasaje Las Violetas 55',
    comuna: 'Pudahuel',
    region: 'Región Metropolitana',
    telefono: '+56 9 2345 6789',
    email: 'No registrado',
    foto: 'https://i.pravatar.cc/200?img=68',
    ordenesJudiciales: [
      {
        id: 'OJ-2024-445',
        tipo: 'Control de Detención',
        tribunal: 'Juzgado de Garantía de Pudahuel',
        numeroCausa: 'RUC 2024-3344556-5',
        fecha: '2024-10-08',
        estado: 'Vigente',
        descripcion: 'Imputado por hurto en lugar destinado al libre acceso público (supermercado).',
        delito: 'Hurto Agravado – Art. 447 C.P.',
      },
    ],
    enListaNegra: false,
    fuentes: [
      {
        nombre: 'Registro Civil e Identificación',
        codigo: 'SRC',
        ultimaActualizacion: '2024-03-22',
        estado: 'Activa',
        datos: {
          'Tipo documento': 'Cédula de Identidad',
          'Número serie': 'E-334455667',
          'Fecha emisión': '2021-08-30',
          'Fecha vencimiento': '2031-08-30',
          'Estado civil': 'Soltero',
          'Región nacimiento': 'Región Metropolitana',
        },
      },
      {
        nombre: 'Poder Judicial',
        codigo: 'PJ',
        ultimaActualizacion: '2024-10-10',
        estado: 'Activa',
        datos: {
          'Causas activas': '1',
          'Última causa': 'RUC 2024-3344556-5',
          'Tribunal': 'Juzgado de Garantía de Pudahuel',
          'Estado': 'Con medidas cautelares',
          'Defensor': 'Defensoría Penal Pública',
        },
      },
      {
        nombre: 'FONASA',
        codigo: 'FNSA',
        ultimaActualizacion: '2023-12-01',
        estado: 'Histórica',
        datos: {
          'Sistema salud': 'FONASA',
          'Tramo': 'A (Indigente)',
          'Estado afiliación': 'Activo',
          'Cargas familiares': '0',
        },
      },
    ],
  },
];

export function buscarPersonaPorRUT(rutInput: string): PersonaMock | null {
  const numero = parseInt(rutInput.replace(/\./g, '').trim(), 10);
  if (isNaN(numero)) return null;
  return PERSONAS_MOCK.find((p) => p.rutNumero === numero) ?? null;
}

export { PERSONAS_MOCK };
