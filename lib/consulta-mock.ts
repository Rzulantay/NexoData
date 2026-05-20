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

export interface Propiedad {
  direccion: string;
  comuna: string;
  region: string;
  rol: string;
  avaluoFiscal: string;
  relacion: 'Titular' | 'Cónyuge' | 'Sociedad';
}

export interface Vehiculo {
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
}

export interface Telefono {
  numero: string;
  tipo: 'Celular' | 'Fijo';
  ciudad?: string;
  relacion: 'Titular' | 'Empleador' | 'Familiar';
  registradoWhatsapp?: boolean;
  contactabilidad: number;
  calidad: number;
}

export interface DireccionContacto {
  direccion: string;
  comuna: string;
  region: string;
  relacion: 'Titular' | 'Empleador' | 'Familiar';
  contactabilidad: number;
  calidad: number;
}

export interface Correo {
  email: string;
  relacion: 'Titular' | 'Empleador' | 'Familiar';
  contactabilidad: number;
  calidad: number;
}

export interface AlertaDetalle {
  identificacion: string;
  referencia: string;
  fuente: string;
  rutCausante: string;
  tipoAlerta: string;
  fechaPublicacion: string;
}

export interface BoletinAlerta {
  resumen: { tipo: string; cantidad: number; anio: string }[];
  detalle: AlertaDetalle[];
}

export interface ImpagoBoletin {
  acreedor: string;
  monto: string;
  fecha: string;
  documento: string;
  tipo: string;
}

export interface BoletinLaboral {
  empleador: string;
  rutEmpleador: string;
  cargo?: string;
  fechaIngreso: string;
  fechaTermino?: string;
  afp?: string;
  prevision?: string;
}

export interface ProcesoPenal {
  ruc: string;
  tribunal: string;
  delito: string;
  fechaIngreso: string;
  estado: string;
  fiscal?: string;
}

export interface BoletinConcursal {
  tipo: string;
  tribunal: string;
  fecha: string;
  estado: string;
}

export interface Sociedad {
  rut: string;
  nombre: string;
  cargo: string;
  participacion: string;
  fechaIngreso: string;
  estado: 'Vigente' | 'Histórica';
}

export interface Relacionado {
  rut: string;
  nombre: string;
  relacion: string;
}

export interface FuenteModulo {
  id: string;
  label: string;
  descripcion: string;
}

export const MODULOS_DISPONIBLES: FuenteModulo[] = [
  { id: 'perfil',       label: 'Perfil Personal',        descripcion: 'Datos básicos, estado civil, ocupación' },
  { id: 'propiedades',  label: 'Propiedades',             descripcion: 'Bienes raíces vigentes e históricos' },
  { id: 'vehiculos',    label: 'Vehículos',               descripcion: 'Motorizados vigentes e históricos' },
  { id: 'telefonos',    label: 'Teléfonos',               descripcion: 'Contacto, alternativos y laborales' },
  { id: 'direcciones',  label: 'Direcciones',             descripcion: 'Residencia, alternativas y laborales' },
  { id: 'correos',      label: 'Correos Electrónicos',    descripcion: 'Emails probables y laborales' },
  { id: 'tributaria',   label: 'Situación Tributaria',    descripcion: 'Estado tributario SII' },
  { id: 'alertas',      label: 'Boletín de Alertas',      descripcion: 'Difuntos, protestos y alertas civiles' },
  { id: 'impagos',      label: 'Boletín de Impagos',      descripcion: 'Deudas vigentes e históricas' },
  { id: 'laboral',      label: 'Boletín Laboral',         descripcion: 'Historial previsional y laboral' },
  { id: 'penales',      label: 'Procesos Penales',        descripcion: 'Causas penales activas' },
  { id: 'concursal',    label: 'Boletín Concursal',       descripcion: 'Quiebras y reorganizaciones' },
  { id: 'sociedades',   label: 'Participaciones',         descripcion: 'Empresas y cargos directivos' },
  { id: 'relacionados', label: 'Relacionados',            descripcion: 'Vínculos y relaciones registradas' },
];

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
  hijos: boolean;
  conyuge: boolean;
  ocupacion: string;
  perfilSocioeconomico?: string;
  // compat fields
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
  // new extended fields
  observaciones?: string[];
  propiedadesVigentes?: Propiedad[];
  propiedadesHistoricas?: Propiedad[];
  vehiculosVigentes?: Vehiculo[];
  vehiculosHistoricos?: Vehiculo[];
  telefonosContacto?: Telefono[];
  telefonosAlternativos?: Telefono[];
  telefonosLaborales?: Telefono[];
  direccionesResidencia?: DireccionContacto[];
  direccionesAlternativas?: DireccionContacto[];
  direccionesLaborales?: DireccionContacto[];
  correosContacto?: Correo[];
  correosAlternativos?: Correo[];
  correosLaborales?: Correo[];
  situacionTributaria?: string | null;
  boletinAlertas?: BoletinAlerta | null;
  boletinImpagosVigente?: ImpagoBoletin[];
  boletinImpagosHistorico?: ImpagoBoletin[];
  boletinLaboralVigente?: BoletinLaboral[];
  boletinLaboralHistorico?: BoletinLaboral[];
  procesosVigentes?: ProcesoPenal[];
  boletinConcursal?: BoletinConcursal[];
  participacionesSociedades?: Sociedad[];
  relacionados?: Relacionado[];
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
  // 1 — Sin alertas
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
    hijos: true,
    conyuge: true,
    ocupacion: 'Ingeniero Civil',
    perfilSocioeconomico: 'C1B',
    direccion: 'Av. Providencia 1234, Depto 502',
    comuna: 'Providencia',
    region: 'Región Metropolitana',
    telefono: '+56 9 8765 4321',
    email: 'jprojas@gmail.com',
    foto: 'https://i.pravatar.cc/200?img=11',
    ordenesJudiciales: [],
    enListaNegra: false,
    fuentes: [
      { nombre: 'Registro Civil e Identificación', codigo: 'SRC', ultimaActualizacion: '2024-11-20', estado: 'Activa', datos: { 'Tipo documento': 'Cédula de Identidad', 'Número serie': 'A-123456789', 'Fecha emisión': '2022-03-15', 'Estado civil': 'Casado', 'Cónyuge': 'María Fernanda González López' } },
      { nombre: 'SII – Servicio de Impuestos Internos', codigo: 'SII', ultimaActualizacion: '2025-01-15', estado: 'Activa', datos: { 'Actividad económica': 'Ingeniería y actividades conexas', 'Tipo contribuyente': 'Primera Categoría', 'Situación tributaria': 'Al día', 'Empresa empleadora': 'Constructora Sur S.A.' } },
      { nombre: 'FONASA', codigo: 'FNSA', ultimaActualizacion: '2024-12-01', estado: 'Activa', datos: { 'Sistema salud': 'FONASA', 'Tramo': 'C', 'Estado afiliación': 'Activo', 'Cargas familiares': '2' } },
      { nombre: 'AFP Capital', codigo: 'AFP', ultimaActualizacion: '2025-01-10', estado: 'Activa', datos: { 'AFP': 'Capital', 'Tipo afiliado': 'Dependiente', 'Cotizando': 'Sí' } },
    ],
    // Extended
    propiedadesVigentes: [
      { direccion: 'Av. Providencia 1234 Depto 502', comuna: 'Providencia', region: 'Metropolitana', rol: '00123-00456', avaluoFiscal: '$ 98.420.000', relacion: 'Titular' },
    ],
    propiedadesHistoricas: [
      { direccion: 'Calle Los Alamos 789', comuna: 'Ñuñoa', region: 'Metropolitana', rol: '00789-00012', avaluoFiscal: '$ 62.100.000', relacion: 'Titular' },
    ],
    vehiculosVigentes: [
      { patente: 'FKTP45', marca: 'CHEVROLET', modelo: 'CRUZE LTZ 1.4T', anio: 2022 },
    ],
    vehiculosHistoricos: [
      { patente: 'BSLN34', marca: 'TOYOTA', modelo: 'COROLLA XEI 1.8', anio: 2015 },
      { patente: 'XJMK92', marca: 'HONDA', modelo: 'CIVIC EX 1.5T', anio: 2010 },
    ],
    telefonosContacto: [
      { numero: '56 (9) 87654321', tipo: 'Celular', relacion: 'Titular', registradoWhatsapp: true, contactabilidad: 4, calidad: 5 },
    ],
    telefonosAlternativos: [],
    telefonosLaborales: [
      { numero: '56 (2) 22345678', tipo: 'Fijo', ciudad: 'Santiago', relacion: 'Empleador', contactabilidad: 3, calidad: 4 },
    ],
    direccionesResidencia: [
      { direccion: 'Av. Providencia 1234 Depto 502', comuna: 'Providencia', region: 'Metropolitana', relacion: 'Titular', contactabilidad: 5, calidad: 5 },
    ],
    direccionesAlternativas: [],
    direccionesLaborales: [
      { direccion: 'Rosario Norte 615 Of. 1102', comuna: 'Las Condes', region: 'Metropolitana', relacion: 'Empleador', contactabilidad: 3, calidad: 4 },
    ],
    correosContacto: [],
    correosAlternativos: [],
    correosLaborales: [
      { email: 'jprojas@constructorasur.cl', relacion: 'Titular', contactabilidad: 5, calidad: 5 },
    ],
    situacionTributaria: 'Al día – Primera Categoría – Inicio actividades: 2010-08-01',
    boletinAlertas: null,
    boletinImpagosVigente: [],
    boletinImpagosHistorico: [],
    boletinLaboralVigente: [
      { empleador: 'Constructora Sur S.A.', rutEmpleador: '76.543.210-9', cargo: 'Jefe de Proyectos', fechaIngreso: '2018-05-01', afp: 'Capital', prevision: 'FONASA Tramo C' },
    ],
    boletinLaboralHistorico: [
      { empleador: 'Ingeniería del Pacífico Ltda.', rutEmpleador: '78.234.567-1', cargo: 'Ingeniero Senior', fechaIngreso: '2012-03-01', fechaTermino: '2018-04-30' },
    ],
    procesosVigentes: [],
    boletinConcursal: [],
    participacionesSociedades: [],
    relacionados: [
      { rut: '12.345.678-9', nombre: 'Juan Pablo Rojas Morales', relacion: 'Titular' },
      { rut: '76.543.210-9', nombre: 'Constructora Sur S.A.', relacion: 'Empleador' },
      { rut: '14.111.222-3', nombre: 'María Fernanda González López', relacion: 'Cónyuge' },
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
    hijos: true,
    conyuge: false,
    ocupacion: 'Contadora Auditora',
    perfilSocioeconomico: 'C2',
    direccion: 'Los Aromos 456, Casa B',
    comuna: 'Las Condes',
    region: 'Región Metropolitana',
    telefono: '+56 9 6543 2109',
    email: 'mjgonzalez@outlook.com',
    foto: 'https://i.pravatar.cc/200?img=45',
    ordenesJudiciales: [
      { id: 'OJ-2024-001', tipo: 'Orden de Arresto', tribunal: 'Juzgado de Garantía de Las Condes', numeroCausa: 'RUC 2024-1234567-8', fecha: '2024-08-15', estado: 'Vigente', descripcion: 'Orden de arresto por incumplimiento de obligaciones alimentarias.', delito: 'Delito de Alimentos' },
      { id: 'OJ-2023-087', tipo: 'Medida Cautelar', tribunal: 'Tribunal de Familia Las Condes', numeroCausa: 'RUC 2023-9876543-1', fecha: '2023-11-03', estado: 'Vigente', descripcion: 'Prohibición de acercamiento al domicilio de la parte denunciante.', delito: 'Violencia Intrafamiliar' },
    ],
    enListaNegra: false,
    fuentes: [
      { nombre: 'Registro Civil e Identificación', codigo: 'SRC', ultimaActualizacion: '2024-10-05', estado: 'Activa', datos: { 'Estado civil': 'Divorciada', 'Fecha divorcio': '2020-03-12' } },
      { nombre: 'Poder Judicial', codigo: 'PJ', ultimaActualizacion: '2024-11-30', estado: 'Activa', datos: { 'Causas activas': '2', 'Estado general': 'Con causas pendientes' } },
      { nombre: 'SII', codigo: 'SII', ultimaActualizacion: '2025-01-08', estado: 'Activa', datos: { 'Tipo contribuyente': 'Segunda Categoría', 'Situación tributaria': 'Al día' } },
    ],
    propiedadesVigentes: [],
    propiedadesHistoricas: [],
    vehiculosVigentes: [
      { patente: 'HDNP31', marca: 'KIA', modelo: 'MORNING EX 1.2', anio: 2020 },
    ],
    vehiculosHistoricos: [],
    telefonosContacto: [
      { numero: '56 (9) 65432109', tipo: 'Celular', relacion: 'Titular', registradoWhatsapp: true, contactabilidad: 3, calidad: 4 },
    ],
    telefonosAlternativos: [],
    telefonosLaborales: [
      { numero: '56 (2) 23456789', tipo: 'Fijo', ciudad: 'Santiago', relacion: 'Empleador', contactabilidad: 2, calidad: 3 },
    ],
    direccionesResidencia: [
      { direccion: 'Los Aromos 456 Casa B', comuna: 'Las Condes', region: 'Metropolitana', relacion: 'Titular', contactabilidad: 4, calidad: 4 },
    ],
    direccionesAlternativas: [],
    direccionesLaborales: [
      { direccion: 'Av. Apoquindo 4501 Of. 605', comuna: 'Las Condes', region: 'Metropolitana', relacion: 'Empleador', contactabilidad: 2, calidad: 3 },
    ],
    correosContacto: [],
    correosAlternativos: [],
    correosLaborales: [
      { email: 'mjgonzalez@auditoresasociados.cl', relacion: 'Titular', contactabilidad: 4, calidad: 5 },
    ],
    situacionTributaria: 'Al día – Segunda Categoría',
    boletinAlertas: {
      resumen: [{ tipo: 'Alerta Judicial', cantidad: 2, anio: '2024' }],
      detalle: [
        { identificacion: 'RUC 2024-1234567-8', referencia: 'OJ-2024-001', fuente: 'Poder Judicial', rutCausante: '9.876.543-3', tipoAlerta: 'Orden de Arresto', fechaPublicacion: '2024-08-15' },
        { identificacion: 'RUC 2023-9876543-1', referencia: 'OJ-2023-087', fuente: 'Tribunal de Familia', rutCausante: '9.876.543-3', tipoAlerta: 'Medida Cautelar', fechaPublicacion: '2023-11-03' },
      ],
    },
    boletinImpagosVigente: [],
    boletinImpagosHistorico: [],
    boletinLaboralVigente: [
      { empleador: 'Auditores Asociados SpA', rutEmpleador: '77.888.999-0', cargo: 'Auditora Senior', fechaIngreso: '2016-02-15', afp: 'Provida', prevision: 'ISAPRE Cruz Blanca' },
    ],
    boletinLaboralHistorico: [],
    procesosVigentes: [
      { ruc: 'RUC 2024-1234567-8', tribunal: 'Juzgado de Garantía Las Condes', delito: 'Delito de Alimentos', fechaIngreso: '2024-08-15', estado: 'Activo', fiscal: 'Fiscalía Oriente' },
    ],
    boletinConcursal: [],
    participacionesSociedades: [],
    relacionados: [
      { rut: '9.876.543-3', nombre: 'María José González Pinto', relacion: 'Titular' },
      { rut: '77.888.999-0', nombre: 'Auditores Asociados SpA', relacion: 'Empleador' },
    ],
  },

  // 3 — Lista negra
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
    hijos: false,
    conyuge: false,
    ocupacion: 'Comerciante',
    perfilSocioeconomico: 'D',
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
      { nombre: 'DICOM / Equifax', codigo: 'DCM', ultimaActualizacion: '2024-11-28', estado: 'Activa', datos: { 'N° protestos activos': '7', 'Monto total deuda': '$28.450.000', 'Tipo deuda principal': 'Comercial' } },
      { nombre: 'SII', codigo: 'SII', ultimaActualizacion: '2025-01-02', estado: 'Activa', datos: { 'Situación tributaria': 'Con observaciones', 'Empresas vinculadas': '3' } },
      { nombre: 'Lista Negra NexoData', codigo: 'LN', ultimaActualizacion: '2023-05-10', estado: 'Activa', datos: { 'Estado': 'BLOQUEADO', 'Nivel alerta': 'CRÍTICO' } },
    ],
    observaciones: ['Sujeto con antecedentes de fraude comercial reiterado'],
    propiedadesVigentes: [],
    propiedadesHistoricas: [
      { direccion: 'Av. Libertad 789 Local 3', comuna: 'Maipú', region: 'Metropolitana', rol: '01234-00089', avaluoFiscal: '$ 18.300.000', relacion: 'Titular' },
    ],
    vehiculosVigentes: [],
    vehiculosHistoricos: [
      { patente: 'CXJK78', marca: 'FORD', modelo: 'RANGER XLT 2.5', anio: 2018 },
      { patente: 'WBML12', marca: 'CHEVROLET', modelo: 'S10 4X4 2.8TD', anio: 2015 },
    ],
    telefonosContacto: [
      { numero: '56 (9) 78901234', tipo: 'Celular', relacion: 'Titular', registradoWhatsapp: false, contactabilidad: 2, calidad: 2 },
    ],
    telefonosAlternativos: [],
    telefonosLaborales: [],
    direccionesResidencia: [
      { direccion: 'Av. Libertad 789 Local 3', comuna: 'Maipú', region: 'Metropolitana', relacion: 'Titular', contactabilidad: 2, calidad: 2 },
    ],
    direccionesAlternativas: [],
    direccionesLaborales: [],
    correosContacto: [],
    correosAlternativos: [],
    correosLaborales: [],
    situacionTributaria: 'Con observaciones – Investigación tributaria activa desde 2022',
    boletinAlertas: {
      resumen: [{ tipo: 'Fraude Comercial', cantidad: 7, anio: '2023' }],
      detalle: [
        { identificacion: '-', referencia: 'LN-2023-001', fuente: 'NexoData', rutCausante: '11.223.344-K', tipoAlerta: 'Lista Negra – Fraude Comercial', fechaPublicacion: '2023-05-10' },
      ],
    },
    boletinImpagosVigente: [
      { acreedor: 'Banco Santander', monto: '$4.200.000', fecha: '2023-09-14', documento: 'Cheque N°3847291', tipo: 'Cheque Protestado' },
      { acreedor: 'Cencosud S.A.', monto: '$1.870.000', fecha: '2023-11-22', documento: 'Factura N°0098745', tipo: 'Factura Impaga' },
      { acreedor: 'Proveedor Norte Ltda.', monto: '$3.450.000', fecha: '2024-01-08', documento: 'Pagaré N°0012345', tipo: 'Pagaré' },
    ],
    boletinImpagosHistorico: [
      { acreedor: 'Banco BCI', monto: '$2.100.000', fecha: '2021-06-30', documento: 'Cheque N°1234567', tipo: 'Cheque Protestado' },
      { acreedor: 'Ripley Corp.', monto: '$890.000', fecha: '2022-03-15', documento: 'Nota de Débito N°456', tipo: 'Deuda Comercial' },
    ],
    boletinLaboralVigente: [],
    boletinLaboralHistorico: [
      { empleador: 'Comercial Norte Ltda.', rutEmpleador: '79.112.334-5', cargo: 'Gerente Comercial', fechaIngreso: '2015-01-01', fechaTermino: '2020-12-31' },
    ],
    procesosVigentes: [],
    boletinConcursal: [],
    participacionesSociedades: [
      { rut: '76.234.567-8', nombre: 'Comercial Muñoz e Hijos Ltda.', cargo: 'Representante Legal', participacion: '60%', fechaIngreso: '2008-03-20', estado: 'Histórica' },
      { rut: '77.345.678-9', nombre: 'Distribuidora Norte SpA', cargo: 'Socio', participacion: '40%', fechaIngreso: '2014-07-15', estado: 'Histórica' },
    ],
    relacionados: [
      { rut: '11.223.344-K', nombre: 'Carlos Andrés Muñoz Silva', relacion: 'Titular' },
      { rut: '76.234.567-8', nombre: 'Comercial Muñoz e Hijos Ltda.', relacion: 'Empresa vinculada (Ex-socio)' },
      { rut: '77.345.678-9', nombre: 'Distribuidora Norte SpA', relacion: 'Empresa vinculada (Ex-socio)' },
    ],
  },

  // 4 — Alerta máxima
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
    hijos: true,
    conyuge: false,
    ocupacion: 'Empresaria',
    perfilSocioeconomico: 'ABC1',
    direccion: 'Calle Los Olivos 321',
    comuna: 'Vitacura',
    region: 'Región Metropolitana',
    telefono: '+56 9 4321 9876',
    email: 'abfernandez@empresa.cl',
    foto: 'https://i.pravatar.cc/200?img=47',
    ordenesJudiciales: [
      { id: 'OJ-2024-219', tipo: 'Formalización', tribunal: 'Juzgado de Garantía de Vitacura', numeroCausa: 'RUC 2024-5566778-0', fecha: '2024-05-22', estado: 'Vigente', descripcion: 'Imputada formalizada por delitos tributarios y lavado de activos ante el Ministerio Público.', delito: 'Delito Tributario / Lavado de Activos' },
    ],
    enListaNegra: true,
    motivoListaNegra: 'Investigada por lavado de activos y asociación ilícita con red de empresas fantasma.',
    fechaListaNegra: '2024-06-01',
    categoriaListaNegra: 'Lavado de Activos',
    nivelAlerta: 'CRÍTICO',
    fuentes: [
      { nombre: 'UAF – Unidad de Análisis Financiero', codigo: 'UAF', ultimaActualizacion: '2024-08-30', estado: 'Activa', datos: { 'Reporte de operación sospechosa': 'Sí', 'Número ROS': 'ROS-2024-1847', 'Monto operación': '$450.000.000' } },
      { nombre: 'SII', codigo: 'SII', ultimaActualizacion: '2025-01-14', estado: 'Activa', datos: { 'Situación tributaria': 'Investigado – Proceso SII', 'Empresas directoras': '5' } },
      { nombre: 'Lista Negra NexoData', codigo: 'LN', ultimaActualizacion: '2024-06-01', estado: 'Activa', datos: { 'Estado': 'BLOQUEADO', 'Nivel alerta': 'CRÍTICO' } },
    ],
    observaciones: ['Investigación penal activa – Fiscalía Metropolitana Occidente'],
    propiedadesVigentes: [
      { direccion: 'Calle Los Olivos 321', comuna: 'Vitacura', region: 'Metropolitana', rol: '00445-00123', avaluoFiscal: '$ 480.200.000', relacion: 'Titular' },
      { direccion: 'El Golf 150 Depto 1401', comuna: 'Las Condes', region: 'Metropolitana', rol: '00312-00567', avaluoFiscal: '$ 312.000.000', relacion: 'Titular' },
    ],
    propiedadesHistoricas: [
      { direccion: 'Alonso de Córdova 5151 Of. 201', comuna: 'Las Condes', region: 'Metropolitana', rol: '00211-00334', avaluoFiscal: '$ 98.500.000', relacion: 'Sociedad' },
    ],
    vehiculosVigentes: [
      { patente: 'JHKL99', marca: 'MERCEDES-BENZ', modelo: 'GLE 400 4MATIC', anio: 2023 },
      { patente: 'PXRT55', marca: 'BMW', modelo: 'X5 xDrive40i', anio: 2021 },
    ],
    vehiculosHistoricos: [
      { patente: 'VLMC33', marca: 'AUDI', modelo: 'Q7 3.0 TDI', anio: 2018 },
    ],
    telefonosContacto: [
      { numero: '56 (9) 43219876', tipo: 'Celular', relacion: 'Titular', registradoWhatsapp: false, contactabilidad: 1, calidad: 1 },
    ],
    telefonosAlternativos: [],
    telefonosLaborales: [
      { numero: '56 (2) 23321000', tipo: 'Fijo', ciudad: 'Santiago', relacion: 'Empleador', contactabilidad: 1, calidad: 2 },
    ],
    direccionesResidencia: [
      { direccion: 'Calle Los Olivos 321', comuna: 'Vitacura', region: 'Metropolitana', relacion: 'Titular', contactabilidad: 2, calidad: 2 },
    ],
    direccionesAlternativas: [],
    direccionesLaborales: [
      { direccion: 'Alonso de Córdova 5151 Of. 201', comuna: 'Las Condes', region: 'Metropolitana', relacion: 'Empleador', contactabilidad: 1, calidad: 2 },
    ],
    correosContacto: [],
    correosAlternativos: [],
    correosLaborales: [
      { email: 'abfernandez@fernandezholding.cl', relacion: 'Titular', contactabilidad: 2, calidad: 3 },
    ],
    situacionTributaria: 'Investigado – Proceso SII activo desde 2023. Deuda tributaria estimada: $120.000.000',
    boletinAlertas: {
      resumen: [
        { tipo: 'Alerta Penal', cantidad: 1, anio: '2024' },
        { tipo: 'Lista Negra', cantidad: 1, anio: '2024' },
      ],
      detalle: [
        { identificacion: 'RUC 2024-5566778-0', referencia: 'OJ-2024-219', fuente: 'Poder Judicial', rutCausante: '5.566.778-7', tipoAlerta: 'Formalización penal', fechaPublicacion: '2024-05-22' },
        { identificacion: '-', referencia: 'LN-2024-001', fuente: 'NexoData', rutCausante: '5.566.778-7', tipoAlerta: 'Lista Negra – Lavado de Activos', fechaPublicacion: '2024-06-01' },
      ],
    },
    boletinImpagosVigente: [],
    boletinImpagosHistorico: [],
    boletinLaboralVigente: [],
    boletinLaboralHistorico: [],
    procesosVigentes: [
      { ruc: 'RUC 2024-5566778-0', tribunal: 'Juzgado de Garantía de Vitacura', delito: 'Delito Tributario / Lavado de Activos', fechaIngreso: '2024-05-22', estado: 'Formalizado', fiscal: 'Fiscalía Metropolitana Occidente' },
    ],
    boletinConcursal: [],
    participacionesSociedades: [
      { rut: '76.100.200-3', nombre: 'Fernández Holding SpA', cargo: 'Representante Legal', participacion: '100%', fechaIngreso: '1998-09-10', estado: 'Vigente' },
      { rut: '76.200.300-4', nombre: 'Inversiones Los Olivos S.A.', cargo: 'Directora', participacion: '45%', fechaIngreso: '2005-03-15', estado: 'Vigente' },
      { rut: '76.300.400-5', nombre: 'Comercial Andina Ltda.', cargo: 'Socia', participacion: '33%', fechaIngreso: '2010-07-20', estado: 'Histórica' },
    ],
    relacionados: [
      { rut: '5.566.778-7', nombre: 'Ana Beatriz Fernández Castro', relacion: 'Titular' },
      { rut: '76.100.200-3', nombre: 'Fernández Holding SpA', relacion: 'Empleador / Empresa propia' },
      { rut: '61.002.000-3', nombre: 'UAF – Unidad de Análisis Financiero', relacion: 'Organismo investigador' },
    ],
  },

  // 5 — Datos parciales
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
    hijos: false,
    conyuge: false,
    ocupacion: 'Estudiante universitario',
    direccion: 'Pasaje Las Violetas 55',
    comuna: 'Pudahuel',
    region: 'Región Metropolitana',
    telefono: '+56 9 2345 6789',
    email: 'No registrado',
    foto: 'https://i.pravatar.cc/200?img=68',
    ordenesJudiciales: [
      { id: 'OJ-2024-445', tipo: 'Control de Detención', tribunal: 'Juzgado de Garantía de Pudahuel', numeroCausa: 'RUC 2024-3344556-5', fecha: '2024-10-08', estado: 'Vigente', descripcion: 'Imputado por hurto en lugar destinado al libre acceso público.', delito: 'Hurto Agravado – Art. 447 C.P.' },
    ],
    enListaNegra: false,
    fuentes: [
      { nombre: 'Registro Civil e Identificación', codigo: 'SRC', ultimaActualizacion: '2024-03-22', estado: 'Activa', datos: { 'Estado civil': 'Soltero', 'Región nacimiento': 'Región Metropolitana' } },
      { nombre: 'Poder Judicial', codigo: 'PJ', ultimaActualizacion: '2024-10-10', estado: 'Activa', datos: { 'Causas activas': '1', 'Defensor': 'Defensoría Penal Pública' } },
    ],
    propiedadesVigentes: [],
    propiedadesHistoricas: [],
    vehiculosVigentes: [],
    vehiculosHistoricos: [],
    telefonosContacto: [
      { numero: '56 (9) 23456789', tipo: 'Celular', relacion: 'Titular', registradoWhatsapp: false, contactabilidad: 1, calidad: 1 },
    ],
    telefonosAlternativos: [],
    telefonosLaborales: [],
    direccionesResidencia: [
      { direccion: 'Pasaje Las Violetas 55', comuna: 'Pudahuel', region: 'Metropolitana', relacion: 'Titular', contactabilidad: 1, calidad: 2 },
    ],
    direccionesAlternativas: [],
    direccionesLaborales: [],
    correosContacto: [],
    correosAlternativos: [],
    correosLaborales: [],
    situacionTributaria: null,
    boletinAlertas: {
      resumen: [{ tipo: 'Alerta Judicial', cantidad: 1, anio: '2024' }],
      detalle: [
        { identificacion: 'RUC 2024-3344556-5', referencia: 'OJ-2024-445', fuente: 'Poder Judicial', rutCausante: '33.445.566-3', tipoAlerta: 'Causa penal activa', fechaPublicacion: '2024-10-08' },
      ],
    },
    boletinImpagosVigente: [],
    boletinImpagosHistorico: [],
    boletinLaboralVigente: [],
    boletinLaboralHistorico: [],
    procesosVigentes: [
      { ruc: 'RUC 2024-3344556-5', tribunal: 'Juzgado de Garantía de Pudahuel', delito: 'Hurto Agravado – Art. 447 C.P.', fechaIngreso: '2024-10-08', estado: 'Con medidas cautelares', fiscal: 'Fiscalía Occidente' },
    ],
    boletinConcursal: [],
    participacionesSociedades: [],
    relacionados: [
      { rut: '33.445.566-3', nombre: 'Roberto Ignacio Pérez Lagos', relacion: 'Titular' },
    ],
  },
];

export function buscarPersonaPorRUT(rutInput: string): PersonaMock | null {
  const numero = parseInt(rutInput.replace(/\./g, '').trim(), 10);
  if (isNaN(numero)) return null;
  return PERSONAS_MOCK.find((p) => p.rutNumero === numero) ?? null;
}

export { PERSONAS_MOCK };
