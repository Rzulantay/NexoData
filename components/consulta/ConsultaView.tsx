'use client';

import { useState, useRef, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import {
  buscarPersonaPorRUT,
  formatearRUT,
  formatearRUTInput,
  MODULOS_DISPONIBLES,
  type PersonaMock,
  type OrdenJudicial,
  type FuenteDatos,
  type Telefono,
  type DireccionContacto,
  type Correo,
  type Propiedad,
  type Vehiculo,
  type ImpagoBoletin,
  type BoletinLaboral,
  type ProcesoPenal,
  type Sociedad,
  type Relacionado,
  type AlertaDetalle,
} from '@/lib/consulta-mock';

const EJEMPLOS = [
  { rut: '12.345.678', label: 'Sin alertas' },
  { rut: '9.876.543',  label: 'Órdenes judiciales' },
  { rut: '11.223.344', label: 'Lista negra' },
  { rut: '5.566.778',  label: 'Máxima alerta' },
  { rut: '33.445.566', label: 'Datos parciales' },
];

const ALL_MODULE_IDS = new Set(MODULOS_DISPONIBLES.map((m) => m.id));

function nivelAlerta(p: PersonaMock): 'limpio' | 'judicial' | 'lista' | 'critico' {
  if (p.enListaNegra && p.ordenesJudiciales.length > 0) return 'critico';
  if (p.enListaNegra) return 'lista';
  if (p.ordenesJudiciales.length > 0) return 'judicial';
  return 'limpio';
}

function formatFecha(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/* ─── Main component ─── */

export default function ConsultaView() {
  const [rutInput, setRutInput] = useState('');
  const [persona, setPersona] = useState<PersonaMock | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Set<string>>(new Set());
  const [exportando, setExportando] = useState(false);
  const [selectedModules, setSelectedModules] = useState<Set<string>>(new Set(ALL_MODULE_IDS));
  const [modulosPanelOpen, setModulosPanelOpen] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  function handleRutChange(e: ChangeEvent<HTMLInputElement>) {
    setRutInput(formatearRUTInput(e.target.value));
    setNoEncontrado(false);
    setPersona(null);
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const resultado = buscarPersonaPorRUT(rutInput);
    if (resultado) {
      setPersona(resultado);
      setNoEncontrado(false);
      setExpandedSources(new Set());
    } else {
      setPersona(null);
      setNoEncontrado(true);
    }
  }

  function cargarEjemplo(rut: string) {
    setRutInput(rut.replace(/\./g, '').replace(/-/g, ''));
    const num = rut.replace(/\./g, '');
    const resultado = buscarPersonaPorRUT(num);
    setPersona(resultado);
    setNoEncontrado(!resultado);
    setExpandedSources(new Set());
  }

  function toggleFuenteDatos(codigo: string) {
    setExpandedSources((prev) => {
      const next = new Set(prev);
      next.has(codigo) ? next.delete(codigo) : next.add(codigo);
      return next;
    });
  }

  function toggleModule(id: string) {
    setSelectedModules((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function selectAllModules() {
    setSelectedModules(new Set(ALL_MODULE_IDS));
  }

  function clearAllModules() {
    setSelectedModules(new Set());
  }

  const has = (id: string) => selectedModules.has(id);

  /* ─── PDF Export ─── */
  async function handleExportPDF() {
    if (!persona) return;
    setExportando(true);
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const ancho = doc.internal.pageSize.getWidth();
      const alto = doc.internal.pageSize.getHeight();
      const nivel = nivelAlerta(persona);

      const colorHeader =
        nivel === 'critico' || nivel === 'lista' ? [180, 30, 30] :
        nivel === 'judicial' ? [180, 100, 0] : [16, 122, 87];

      doc.setFillColor(...(colorHeader as [number, number, number]));
      doc.rect(0, 0, ancho, 28, 'F');
      doc.setFontSize(18); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold');
      doc.text('NEXOSDATA', 14, 12);
      doc.setFontSize(9); doc.setFont('helvetica', 'normal');
      doc.text('Plataforma de Inteligencia de Datos', 14, 18);
      doc.text('REPORTE DE CONSULTA — DOCUMENTO CONFIDENCIAL', 14, 24);
      doc.setFontSize(8);
      doc.text(`Generado: ${new Date().toLocaleString('es-CL')}`, ancho - 14, 24, { align: 'right' });

      // Foto + datos básicos
      let startY = 36;
      let fotoDataUrl: string | null = null;
      try {
        const resp = await fetch(persona.foto);
        const blob = await resp.blob();
        fotoDataUrl = await new Promise<string>((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result as string);
          reader.onerror = rej;
          reader.readAsDataURL(blob);
        });
      } catch { fotoDataUrl = null; }

      if (fotoDataUrl) {
        doc.addImage(fotoDataUrl, 'JPEG', 14, startY, 32, 32, undefined, 'MEDIUM');
        doc.setDrawColor(200, 200, 200); doc.rect(14, startY, 32, 32);
      } else {
        doc.setFillColor(220, 230, 255); doc.rect(14, startY, 32, 32, 'F');
        doc.setFontSize(20); doc.setTextColor(60, 100, 200); doc.setFont('helvetica', 'bold');
        doc.text(persona.nombres.charAt(0), 30, startY + 20, { align: 'center' });
      }

      doc.setTextColor(15, 23, 42); doc.setFontSize(16); doc.setFont('helvetica', 'bold');
      doc.text(persona.nombreCompleto, 52, startY + 8);
      doc.setFontSize(11); doc.setFont('helvetica', 'normal'); doc.setTextColor(80, 80, 120);
      doc.text(`RUT: ${formatearRUT(persona.rutNumero)}`, 52, startY + 16);
      doc.setFontSize(9); doc.setTextColor(100, 100, 100);
      doc.text(`${persona.ocupacion}  |  ${persona.comuna}, ${persona.region}`, 52, startY + 23);
      doc.text(`Fecha nacimiento: ${formatFecha(persona.fechaNacimiento)}  |  Edad: ${persona.edad} años`, 52, startY + 29);
      startY += 40;

      // Alerta
      if (nivel !== 'limpio') {
        const alertaColor = nivel === 'critico' || nivel === 'lista' ? [220, 50, 50] : [200, 120, 0];
        doc.setFillColor(...(alertaColor as [number, number, number]));
        doc.roundedRect(14, startY, ancho - 28, 10, 2, 2, 'F');
        doc.setTextColor(255, 255, 255); doc.setFontSize(9); doc.setFont('helvetica', 'bold');
        const textoAlerta = nivel === 'critico' ? 'ALERTA MAXIMA: Sujeto con ordenes judiciales vigentes Y en lista negra'
          : nivel === 'lista' ? 'LISTA NEGRA: Sujeto bloqueado en el sistema'
          : 'ALERTA JUDICIAL: Sujeto con ordenes judiciales vigentes';
        doc.text(textoAlerta, ancho / 2, startY + 6.5, { align: 'center' });
        startY += 15;
      }

      type WithAutoTable = typeof doc & { lastAutoTable: { finalY: number } };

      const addSection = (title: string, color = [37, 99, 235] as [number, number, number]) => {
        if (startY > alto - 40) { doc.addPage(); startY = 20; }
        doc.setTextColor(15, 23, 42); doc.setFontSize(10); doc.setFont('helvetica', 'bold');
        doc.text(title, 14, startY + 5);
        doc.setDrawColor(...color); doc.setLineWidth(0.5);
        doc.line(14, startY + 7, ancho - 14, startY + 7);
        startY += 10;
      };

      // Info personal
      addSection('INFORMACIÓN PERSONAL');
      autoTable(doc, {
        startY, head: [],
        body: [
          ['Género', persona.genero, 'Nacionalidad', persona.nacionalidad],
          ['Estado civil', persona.estadoCivil, 'Ocupación', persona.ocupacion],
          ['Hijos', persona.hijos ? 'Sí' : 'No', 'Cónyuge', persona.conyuge ? 'Sí' : 'No'],
          ['Perfil socioecon.', persona.perfilSocioeconomico ?? '—', 'Región', persona.region],
        ],
        theme: 'grid', styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: { 0: { fontStyle: 'bold', fillColor: [245, 248, 255], cellWidth: 35 }, 1: { cellWidth: 60 }, 2: { fontStyle: 'bold', fillColor: [245, 248, 255], cellWidth: 35 }, 3: { cellWidth: 60 } },
        margin: { left: 14, right: 14 },
      });
      startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;

      // Propiedades
      const propVig = persona.propiedadesVigentes ?? [];
      const propHis = persona.propiedadesHistoricas ?? [];
      if (has('propiedades') && (propVig.length > 0 || propHis.length > 0)) {
        addSection('PROPIEDADES');
        if (propVig.length > 0) {
          autoTable(doc, {
            startY, head: [['Vigentes – Dirección', 'ROL', 'Avalúo Fiscal']],
            body: propVig.map((p) => [`${p.direccion}, ${p.comuna}`, p.rol, p.avaluoFiscal]),
            theme: 'striped', headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
            styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
          });
          startY = (doc as WithAutoTable).lastAutoTable.finalY + 4;
        }
        if (propHis.length > 0) {
          autoTable(doc, {
            startY, head: [['Históricas – Dirección', 'ROL', 'Avalúo Fiscal']],
            body: propHis.map((p) => [`${p.direccion}, ${p.comuna}`, p.rol, p.avaluoFiscal]),
            theme: 'striped', headStyles: { fillColor: [100, 116, 139], textColor: 255, fontSize: 8 },
            styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
          });
          startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
        }
      }

      // Vehículos
      const vehVig = persona.vehiculosVigentes ?? [];
      const vehHis = persona.vehiculosHistoricos ?? [];
      if (has('vehiculos') && (vehVig.length > 0 || vehHis.length > 0)) {
        addSection('VEHÍCULOS MOTORIZADOS');
        const allVeh = [
          ...vehVig.map((v) => [v.patente, `${v.marca} / ${v.modelo}`, String(v.anio), 'Vigente']),
          ...vehHis.map((v) => [v.patente, `${v.marca} / ${v.modelo}`, String(v.anio), 'Histórico']),
        ];
        autoTable(doc, {
          startY, head: [['Patente', 'Marca / Modelo', 'Año', 'Estado']],
          body: allVeh,
          theme: 'striped', headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
        });
        startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
      }

      // Teléfonos
      const telContact = persona.telefonosContacto ?? [];
      const telLab = persona.telefonosLaborales ?? [];
      if (has('telefonos') && (telContact.length > 0 || telLab.length > 0)) {
        addSection('TELÉFONOS');
        const allTel = [
          ...telContact.map((t) => [t.numero, t.tipo, 'Titular', `${t.contactabilidad}/5`, `${t.calidad}/5`]),
          ...telLab.map((t) => [t.numero, t.tipo, 'Empleador', `${t.contactabilidad}/5`, `${t.calidad}/5`]),
        ];
        autoTable(doc, {
          startY, head: [['Número', 'Tipo', 'Relación', 'Contact.', 'Calidad']],
          body: allTel,
          theme: 'striped', headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
        });
        startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
      }

      // Alertas
      if (has('alertas') && persona.boletinAlertas) {
        addSection('BOLETÍN DE ALERTAS', [180, 50, 0]);
        autoTable(doc, {
          startY, head: [['Tipo Alerta', 'Fuente', 'RUT', 'Fecha']],
          body: persona.boletinAlertas.detalle.map((d) => [d.tipoAlerta, d.fuente, d.rutCausante, d.fechaPublicacion]),
          theme: 'striped', headStyles: { fillColor: [180, 50, 0], textColor: 255, fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
        });
        startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
      }

      // Órdenes judiciales
      if (persona.ordenesJudiciales.length > 0) {
        addSection('ÓRDENES JUDICIALES PENDIENTES', [180, 50, 0]);
        autoTable(doc, {
          startY, head: [['N° Causa', 'Tipo', 'Delito', 'Tribunal', 'Estado']],
          body: persona.ordenesJudiciales.map((o: OrdenJudicial) => [o.numeroCausa, o.tipo, o.delito ?? '—', o.tribunal, o.estado]),
          theme: 'striped', headStyles: { fillColor: [180, 50, 0], textColor: 255, fontSize: 8 },
          styles: { fontSize: 7.5, cellPadding: 2 }, margin: { left: 14, right: 14 },
        });
        startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
      }

      // Lista negra
      if (persona.enListaNegra) {
        if (startY > alto - 50) { doc.addPage(); startY = 20; }
        doc.setFillColor(255, 240, 240); doc.roundedRect(14, startY, ancho - 28, 28, 2, 2, 'F');
        doc.setDrawColor(200, 50, 50); doc.roundedRect(14, startY, ancho - 28, 28, 2, 2, 'S');
        doc.setFontSize(10); doc.setFont('helvetica', 'bold'); doc.setTextColor(180, 30, 30);
        doc.text('REGISTRO EN LISTA NEGRA', 18, startY + 8);
        doc.setFontSize(8); doc.setFont('helvetica', 'normal'); doc.setTextColor(80, 0, 0);
        doc.text(`Categoría: ${persona.categoriaListaNegra ?? '—'}   Nivel: ${persona.nivelAlerta ?? '—'}`, 18, startY + 15);
        doc.text(`Motivo: ${persona.motivoListaNegra ?? '—'}`, 18, startY + 21);
        doc.text(`Fecha ingreso lista: ${persona.fechaListaNegra ?? '—'}`, 18, startY + 27);
        startY += 34;
      }

      // Relacionados
      if (has('relacionados') && (persona.relacionados ?? []).length > 0) {
        addSection('RELACIONADOS');
        autoTable(doc, {
          startY, head: [['RUT', 'Nombre', 'Relación']],
          body: (persona.relacionados ?? []).map((r) => [r.rut, r.nombre, r.relacion]),
          theme: 'striped', headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
        });
        startY = (doc as WithAutoTable).lastAutoTable.finalY + 6;
      }

      // Fuentes
      addSection('FUENTES CONSULTADAS');
      autoTable(doc, {
        startY, head: [['Fuente', 'Código', 'Última Actualización', 'Estado']],
        body: persona.fuentes.map((f: FuenteDatos) => [f.nombre, f.codigo, f.ultimaActualizacion, f.estado]),
        theme: 'striped', headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2 }, margin: { left: 14, right: 14 },
      });

      // Pie de página
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFillColor(245, 247, 250); doc.rect(0, alto - 12, ancho, 12, 'F');
        doc.setFontSize(7); doc.setTextColor(130, 130, 130); doc.setFont('helvetica', 'italic');
        doc.text('NEXOSDATA — Documento confidencial. Uso exclusivo interno.', ancho / 2, alto - 5, { align: 'center' });
        doc.text(`Página ${i} de ${totalPages}`, ancho - 14, alto - 5, { align: 'right' });
      }

      doc.save(`nexosdata-consulta-${persona.rutNumero}.pdf`);
    } finally {
      setExportando(false);
    }
  }

  /* ─── Render ─── */
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Consulta de Personas</h1>
        <p className="text-slate-500 mt-1">Ingresa el RUT sin dígito verificador para obtener el reporte completo</p>
      </div>

      {/* Search card */}
      <div className="card p-6 mb-6">
        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              RUT (sin dígito verificador)
            </label>
            <input
              className="input text-lg font-mono"
              placeholder="Ej: 12.345.678"
              value={rutInput}
              onChange={handleRutChange}
              autoFocus
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary h-[42px] px-6 text-base flex items-center gap-2">
              <SearchIcon />
              Consultar
            </button>
          </div>
        </form>

        {/* Ejemplos */}
        <div className="mt-4 flex flex-wrap gap-2 items-center">
          <span className="text-xs text-slate-400 font-medium">Perfiles de prueba:</span>
          {EJEMPLOS.map((ej) => (
            <button
              key={ej.rut}
              onClick={() => cargarEjemplo(ej.rut)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 hover:bg-brand-100 hover:text-brand-700 text-slate-600 transition-colors border border-slate-200 hover:border-brand-200"
            >
              <span className="font-mono">{ej.rut}</span>
              <span className="text-slate-400">·</span>
              <span>{ej.label}</span>
            </button>
          ))}
        </div>

        {/* Selector de módulos */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setModulosPanelOpen((v) => !v)}
              className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-600 transition-colors"
            >
              <ModulesIcon />
              Módulos a incluir
              <span className="text-xs font-normal text-slate-400">
                ({selectedModules.size} de {MODULOS_DISPONIBLES.length} seleccionados)
              </span>
              <ChevronIcon expanded={modulosPanelOpen} />
            </button>
            {modulosPanelOpen && (
              <div className="flex gap-3">
                <button type="button" onClick={selectAllModules} className="text-xs text-brand-600 hover:underline">Seleccionar todos</button>
                <button type="button" onClick={clearAllModules} className="text-xs text-slate-400 hover:underline">Limpiar</button>
              </div>
            )}
          </div>

          {modulosPanelOpen && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {MODULOS_DISPONIBLES.map((mod) => {
                const active = selectedModules.has(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      active
                        ? 'bg-brand-50 border-brand-200 text-brand-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleModule(mod.id)}
                      className="mt-0.5 accent-brand-600 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-tight">{mod.label}</p>
                      <p className="text-xs text-slate-400 leading-tight mt-0.5 truncate">{mod.descripcion}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Sin resultados */}
      {noEncontrado && (
        <div className="card p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
            <NoResultIcon />
          </div>
          <p className="text-slate-700 font-semibold">No se encontraron registros</p>
          <p className="text-slate-400 text-sm mt-1">
            El RUT <span className="font-mono font-medium">{rutInput}</span> no existe en la base de datos
          </p>
        </div>
      )}

      {/* ─── Reporte ─── */}
      {persona && (
        <div ref={reportRef} className="space-y-3">

          {/* Tarjeta cabecera */}
          <div className="card overflow-hidden">
            <AlertaBanner persona={persona} />
            <div className="p-6">
              <div className="flex gap-6 items-start">
                <div className="relative flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={persona.foto}
                    alt={persona.nombreCompleto}
                    className="w-32 h-32 rounded-2xl object-cover border-4 border-slate-100 shadow-md"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(persona.nombreCompleto)}&background=1d4ed8&color=fff&size=150`;
                    }}
                  />
                  <div className="absolute -bottom-2 -right-2 flex gap-1">
                    {persona.ordenesJudiciales.length > 0 && (
                      <span title="Órdenes judiciales" className="w-7 h-7 rounded-full bg-amber-500 border-2 border-white flex items-center justify-center">
                        <GavelIcon />
                      </span>
                    )}
                    {persona.enListaNegra && (
                      <span title="Lista negra" className="w-7 h-7 rounded-full bg-red-600 border-2 border-white flex items-center justify-center">
                        <BlockIcon />
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 leading-tight">{persona.nombreCompleto}</h2>
                      <p className="text-lg font-mono text-slate-500 mt-0.5">RUT {formatearRUT(persona.rutNumero)}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="badge-blue">{persona.ocupacion}</span>
                        <span className="badge-gray">{persona.estadoCivil}</span>
                        <span className="badge-gray">{persona.genero}</span>
                        {persona.perfilSocioeconomico && <span className="badge-gray">NSE {persona.perfilSocioeconomico}</span>}
                        <span className={persona.enListaNegra || persona.ordenesJudiciales.length > 0 ? 'badge-red' : 'badge-green'}>
                          {nivelAlerta(persona) === 'limpio' ? 'Sin alertas' : nivelAlerta(persona) === 'critico' ? 'Alerta crítica' : nivelAlerta(persona) === 'lista' ? 'Lista negra' : 'Alerta judicial'}
                        </span>
                      </div>
                    </div>
                    <button onClick={handleExportPDF} disabled={exportando} className="btn-secondary flex-shrink-0 flex items-center gap-2">
                      <PdfIcon />
                      {exportando ? 'Generando…' : 'Exportar PDF'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mt-4 pt-4 border-t border-slate-100 text-sm">
                    <InfoRow label="Fecha nacimiento" value={formatFecha(persona.fechaNacimiento)} />
                    <InfoRow label="Edad" value={`${persona.edad} años`} />
                    <InfoRow label="Nacionalidad" value={persona.nacionalidad} />
                    <InfoRow label="Hijos" value={persona.hijos ? 'Sí' : 'No'} />
                    <InfoRow label="Cónyuge" value={persona.conyuge ? 'Sí' : 'No'} />
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-0 border-t border-slate-100 divide-x divide-slate-100">
              <StatBox label="Fuentes" value={persona.fuentes.length} color="blue" />
              <StatBox label="Órdenes judiciales" value={persona.ordenesJudiciales.length} color={persona.ordenesJudiciales.length > 0 ? 'amber' : 'gray'} />
              <StatBox label="Lista negra" value={persona.enListaNegra ? 'SÍ' : 'NO'} color={persona.enListaNegra ? 'red' : 'gray'} />
              <StatBox label="Vehículos vigentes" value={(persona.vehiculosVigentes ?? []).length} color="blue" />
            </div>
          </div>

          {/* ─── Observaciones ─── */}
          {(persona.observaciones ?? []).length > 0 && (
            <div className="card overflow-hidden border-amber-200">
              <div className="px-6 py-3 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
                <WarningIcon className="text-amber-600 w-4 h-4 flex-shrink-0" />
                <h3 className="font-semibold text-sm text-amber-800">Observaciones</h3>
              </div>
              <div className="px-6 py-4 space-y-1">
                {(persona.observaciones ?? []).map((obs, i) => (
                  <p key={i} className="text-sm text-amber-900 font-medium">{obs}</p>
                ))}
              </div>
            </div>
          )}

          {/* ─── Perfil Personal ─── */}
          {has('perfil') && (
            <SectionCard title="Perfil Personal" icon={<PersonIcon />}>
              <div className="grid grid-cols-2 divide-y divide-slate-50">
                <TableRow label="Nacionalidad" value={persona.nacionalidad} />
                <TableRow label="Fecha de nacimiento" value={formatFecha(persona.fechaNacimiento)} />
                <TableRow label="Sexo" value={persona.genero} />
                <TableRow label="Edad" value={`${persona.edad} años`} />
                <TableRow label="Ocupación" value={persona.ocupacion} />
                <TableRow label="Perfil socioeconómico" value={persona.perfilSocioeconomico ?? '—'} />
                <TableRow label="Estado civil" value={persona.estadoCivil} />
                <TableRow label="Hijos" value={persona.hijos ? 'Sí' : 'No'} />
                <TableRow label="Cónyuge" value={persona.conyuge ? 'Sí' : 'No'} />
              </div>
            </SectionCard>
          )}

          {/* ─── Propiedades vigentes ─── */}
          {has('propiedades') && (
            <SectionCard title="Propiedades Vigentes" icon={<HomeIcon />} empty={(persona.propiedadesVigentes ?? []).length === 0}>
              {(persona.propiedadesVigentes ?? []).map((p, i) => (
                <PropiedadRow key={i} propiedad={p} />
              ))}
            </SectionCard>
          )}

          {/* ─── Propiedades históricas ─── */}
          {has('propiedades') && (
            <SectionCard title="Propiedades Históricas" icon={<HomeIcon />} empty={(persona.propiedadesHistoricas ?? []).length === 0}>
              {(persona.propiedadesHistoricas ?? []).map((p, i) => (
                <PropiedadRow key={i} propiedad={p} />
              ))}
            </SectionCard>
          )}

          {/* ─── Vehículos vigentes ─── */}
          {has('vehiculos') && (
            <SectionCard title="Vehículos Motorizados Vigentes" icon={<CarIcon />} empty={(persona.vehiculosVigentes ?? []).length === 0}>
              <VehiculoTable vehiculos={persona.vehiculosVigentes ?? []} />
            </SectionCard>
          )}

          {/* ─── Vehículos históricos ─── */}
          {has('vehiculos') && (
            <SectionCard title="Vehículos Motorizados Históricos" icon={<CarIcon />} empty={(persona.vehiculosHistoricos ?? []).length === 0}>
              <VehiculoTable vehiculos={persona.vehiculosHistoricos ?? []} />
            </SectionCard>
          )}

          {/* ─── Teléfonos contacto ─── */}
          {has('telefonos') && (
            <SectionCard title="Teléfonos más probables de contacto" icon={<PhoneIcon />} empty={(persona.telefonosContacto ?? []).length === 0}>
              {(persona.telefonosContacto ?? []).map((t, i) => <TelefonoRow key={i} telefono={t} />)}
            </SectionCard>
          )}

          {/* ─── Teléfonos alternativos ─── */}
          {has('telefonos') && (
            <SectionCard title="Teléfonos alternativos" icon={<PhoneIcon />} empty={(persona.telefonosAlternativos ?? []).length === 0}>
              {(persona.telefonosAlternativos ?? []).map((t, i) => <TelefonoRow key={i} telefono={t} />)}
            </SectionCard>
          )}

          {/* ─── Teléfonos laborales ─── */}
          {has('telefonos') && (
            <SectionCard title="Teléfonos laborales" icon={<PhoneIcon />} empty={(persona.telefonosLaborales ?? []).length === 0}>
              {(persona.telefonosLaborales ?? []).map((t, i) => <TelefonoRow key={i} telefono={t} />)}
            </SectionCard>
          )}

          {/* ─── Direcciones residencia ─── */}
          {has('direcciones') && (
            <SectionCard title="Direcciones más probables de residencia" icon={<MapPinIcon />} empty={(persona.direccionesResidencia ?? []).length === 0}>
              {(persona.direccionesResidencia ?? []).map((d, i) => <DireccionRow key={i} direccion={d} />)}
            </SectionCard>
          )}

          {/* ─── Direcciones alternativas ─── */}
          {has('direcciones') && (
            <SectionCard title="Direcciones alternativas" icon={<MapPinIcon />} empty={(persona.direccionesAlternativas ?? []).length === 0}>
              {(persona.direccionesAlternativas ?? []).map((d, i) => <DireccionRow key={i} direccion={d} />)}
            </SectionCard>
          )}

          {/* ─── Direcciones laborales ─── */}
          {has('direcciones') && (
            <SectionCard title="Direcciones laborales" icon={<MapPinIcon />} empty={(persona.direccionesLaborales ?? []).length === 0}>
              {(persona.direccionesLaborales ?? []).map((d, i) => <DireccionRow key={i} direccion={d} />)}
            </SectionCard>
          )}

          {/* ─── Correos más probables ─── */}
          {has('correos') && (
            <SectionCard title="Correos electrónicos más probables" icon={<MailIcon />} empty={(persona.correosContacto ?? []).length === 0}>
              {(persona.correosContacto ?? []).map((c, i) => <CorreoRow key={i} correo={c} />)}
            </SectionCard>
          )}

          {/* ─── Correos alternativos ─── */}
          {has('correos') && (
            <SectionCard title="Correos electrónicos alternativos" icon={<MailIcon />} empty={(persona.correosAlternativos ?? []).length === 0}>
              {(persona.correosAlternativos ?? []).map((c, i) => <CorreoRow key={i} correo={c} />)}
            </SectionCard>
          )}

          {/* ─── Correos laborales ─── */}
          {has('correos') && (
            <SectionCard title="Correos electrónicos laborales" icon={<MailIcon />} empty={(persona.correosLaborales ?? []).length === 0}>
              {(persona.correosLaborales ?? []).map((c, i) => <CorreoRow key={i} correo={c} />)}
            </SectionCard>
          )}

          {/* ─── Situación tributaria ─── */}
          {has('tributaria') && (
            <SectionCard title="Situación tributaria" icon={<DocumentIcon />} empty={!persona.situacionTributaria}>
              {persona.situacionTributaria && (
                <p className="px-6 py-4 text-sm text-slate-700">{persona.situacionTributaria}</p>
              )}
            </SectionCard>
          )}

          {/* ─── Boletín de alertas ─── */}
          {has('alertas') && (
            <SectionCard title="Boletín de Alertas" icon={<AlertTriangleIcon />} empty={!persona.boletinAlertas}>
              {persona.boletinAlertas && (
                <div>
                  {/* Resumen */}
                  <div className="px-6 py-3 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Resumen</p>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                          <th className="pb-1 font-medium">Alertas</th>
                          <th className="pb-1 font-medium">Cantidad</th>
                          <th className="pb-1 font-medium">Año</th>
                        </tr>
                      </thead>
                      <tbody>
                        {persona.boletinAlertas.resumen.map((r, i) => (
                          <tr key={i} className="border-b border-slate-50">
                            <td className="py-1.5 text-red-700 font-medium">{r.tipo}</td>
                            <td className="py-1.5 font-bold text-red-700">{r.cantidad}</td>
                            <td className="py-1.5 text-slate-500">{r.anio}</td>
                          </tr>
                        ))}
                        <tr className="font-bold text-red-800">
                          <td className="py-1.5">Total Alertas</td>
                          <td className="py-1.5">{persona.boletinAlertas.resumen.reduce((s, r) => s + r.cantidad, 0)}</td>
                          <td />
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  {/* Detalle */}
                  <div className="px-6 py-3">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Detalle</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-slate-400 border-b border-slate-100">
                            <th className="pb-1 font-medium">Identificación</th>
                            <th className="pb-1 font-medium">Tipo causante / Fuente</th>
                            <th className="pb-1 font-medium">RUT</th>
                            <th className="pb-1 font-medium">Alerta</th>
                            <th className="pb-1 font-medium">Fecha</th>
                          </tr>
                        </thead>
                        <tbody>
                          {persona.boletinAlertas.detalle.map((d: AlertaDetalle, i: number) => (
                            <tr key={i} className="border-b border-slate-50">
                              <td className="py-1.5 font-mono text-slate-600">{d.identificacion}</td>
                              <td className="py-1.5 text-slate-600">{d.fuente}</td>
                              <td className="py-1.5 font-mono text-slate-500">{d.rutCausante}</td>
                              <td className="py-1.5 text-red-700 font-medium">{d.tipoAlerta}</td>
                              <td className="py-1.5 text-slate-400">{d.fechaPublicacion}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </SectionCard>
          )}

          {/* ─── Boletín impagos vigente ─── */}
          {has('impagos') && (
            <SectionCard title="Boletín de Impagos Vigente" icon={<AlertTriangleIcon />} empty={(persona.boletinImpagosVigente ?? []).length === 0}>
              <ImpagosTable impagos={persona.boletinImpagosVigente ?? []} />
            </SectionCard>
          )}

          {/* ─── Boletín impagos histórico ─── */}
          {has('impagos') && (
            <SectionCard title="Boletín de Impagos Histórico" icon={<AlertTriangleIcon />} empty={(persona.boletinImpagosHistorico ?? []).length === 0}>
              <ImpagosTable impagos={persona.boletinImpagosHistorico ?? []} />
            </SectionCard>
          )}

          {/* ─── Boletín laboral vigente ─── */}
          {has('laboral') && (
            <SectionCard title="Boletín Laboral y Previsional Vigente" icon={<BriefcaseIcon />} empty={(persona.boletinLaboralVigente ?? []).length === 0}>
              <LaboralTable laboral={persona.boletinLaboralVigente ?? []} />
            </SectionCard>
          )}

          {/* ─── Boletín laboral histórico ─── */}
          {has('laboral') && (
            <SectionCard title="Boletín Laboral y Previsional Histórico" icon={<BriefcaseIcon />} empty={(persona.boletinLaboralHistorico ?? []).length === 0}>
              <LaboralTable laboral={persona.boletinLaboralHistorico ?? []} />
            </SectionCard>
          )}

          {/* ─── Órdenes judiciales ─── */}
          {has('penales') && persona.ordenesJudiciales.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-3 px-6 py-3 bg-amber-50 border-b border-amber-100">
                <GavelIcon className="text-amber-700 w-4 h-4" />
                <h3 className="font-semibold text-sm text-slate-900">Órdenes Judiciales Pendientes</h3>
                <span className="ml-auto text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  {persona.ordenesJudiciales.length} activa{persona.ordenesJudiciales.length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {persona.ordenesJudiciales.map((orden) => (
                  <div key={orden.id} className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 mr-2">{orden.tipo}</span>
                        {orden.delito && <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">{orden.delito}</span>}
                        <p className="text-xs font-mono text-slate-400 mt-1">{orden.numeroCausa}</p>
                      </div>
                      <span className={`badge flex-shrink-0 ${orden.estado === 'Vigente' ? 'badge-red' : orden.estado === 'Cumplida' ? 'badge-gray' : 'badge-green'}`}>{orden.estado}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm mb-2">
                      <InfoRow label="Tribunal" value={orden.tribunal} />
                      <InfoRow label="Fecha" value={orden.fecha} />
                    </div>
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-4 py-2.5 border border-slate-100">{orden.descripcion}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── Procesos penales vigentes ─── */}
          {has('penales') && (
            <SectionCard title="Boletín de Procesos Penales" icon={<ScaleIcon />} empty={(persona.procesosVigentes ?? []).length === 0}>
              {(persona.procesosVigentes ?? []).length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-400 border-b border-slate-100 bg-slate-50">
                        <th className="px-4 py-2 font-medium">RUC</th>
                        <th className="px-4 py-2 font-medium">Delito</th>
                        <th className="px-4 py-2 font-medium">Tribunal</th>
                        <th className="px-4 py-2 font-medium">Estado</th>
                        <th className="px-4 py-2 font-medium">Fiscal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(persona.procesosVigentes ?? []).map((p: ProcesoPenal, i: number) => (
                        <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono text-xs text-slate-600">{p.ruc}</td>
                          <td className="px-4 py-2 text-red-700 font-medium">{p.delito}</td>
                          <td className="px-4 py-2 text-slate-600">{p.tribunal}</td>
                          <td className="px-4 py-2"><span className="badge-red">{p.estado}</span></td>
                          <td className="px-4 py-2 text-slate-500 text-xs">{p.fiscal ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* ─── Boletín concursal ─── */}
          {has('concursal') && (
            <SectionCard title="Boletín Concursal" icon={<DocumentIcon />} empty={(persona.boletinConcursal ?? []).length === 0}>
              {(persona.boletinConcursal ?? []).map((b, i) => (
                <div key={i} className="px-6 py-3 border-b border-slate-50 text-sm">
                  <p className="font-medium text-slate-800">{b.tipo}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{b.tribunal} — {b.fecha}</p>
                  <span className="text-xs text-slate-400">{b.estado}</span>
                </div>
              ))}
            </SectionCard>
          )}

          {/* ─── Lista negra ─── */}
          {has('alertas') && persona.enListaNegra && (
            <div className="card overflow-hidden border-red-200">
              <div className="flex items-center gap-3 px-6 py-3 bg-red-50 border-b border-red-100">
                <BlockIcon className="text-red-700 w-4 h-4" />
                <h3 className="font-semibold text-sm text-slate-900">Registro en Lista Negra</h3>
                <span className="ml-auto text-xs font-bold text-red-700">Nivel: {persona.nivelAlerta}</span>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                    <p className="text-xs text-red-500 font-medium uppercase tracking-wide">Categoría</p>
                    <p className="text-sm font-bold text-red-800 mt-1">{persona.categoriaListaNegra}</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                    <p className="text-xs text-red-500 font-medium uppercase tracking-wide">Fecha ingreso</p>
                    <p className="text-sm font-bold text-red-800 mt-1">{persona.fechaListaNegra}</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                    <p className="text-xs text-red-500 font-medium uppercase tracking-wide">Nivel alerta</p>
                    <p className="text-sm font-bold text-red-800 mt-1">{persona.nivelAlerta}</p>
                  </div>
                </div>
                <div className="bg-red-50 rounded-xl px-5 py-4 border border-red-100">
                  <p className="text-xs text-red-500 font-medium uppercase tracking-wide mb-1">Motivo del bloqueo</p>
                  <p className="text-sm text-red-900">{persona.motivoListaNegra}</p>
                </div>
              </div>
            </div>
          )}

          {/* ─── Participaciones en sociedades ─── */}
          {has('sociedades') && (
            <SectionCard title="Participaciones en Sociedades" icon={<BuildingIcon />} empty={(persona.participacionesSociedades ?? []).length === 0}>
              {(persona.participacionesSociedades ?? []).length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-400 border-b border-slate-100 bg-slate-50">
                        <th className="px-4 py-2 font-medium">RUT</th>
                        <th className="px-4 py-2 font-medium">Nombre</th>
                        <th className="px-4 py-2 font-medium">Cargo</th>
                        <th className="px-4 py-2 font-medium">Participación</th>
                        <th className="px-4 py-2 font-medium">Desde</th>
                        <th className="px-4 py-2 font-medium">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(persona.participacionesSociedades ?? []).map((s: Sociedad, i: number) => (
                        <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono text-xs text-slate-500">{s.rut}</td>
                          <td className="px-4 py-2 font-medium text-slate-800">{s.nombre}</td>
                          <td className="px-4 py-2 text-slate-600">{s.cargo}</td>
                          <td className="px-4 py-2 text-slate-600">{s.participacion}</td>
                          <td className="px-4 py-2 text-slate-400 text-xs">{s.fechaIngreso}</td>
                          <td className="px-4 py-2"><span className={s.estado === 'Vigente' ? 'badge-green' : 'badge-gray'}>{s.estado}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* ─── Relacionados ─── */}
          {has('relacionados') && (
            <SectionCard title="Relacionados" icon={<UsersIcon />} empty={(persona.relacionados ?? []).length === 0}>
              {(persona.relacionados ?? []).length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-400 border-b border-slate-100 bg-slate-50">
                        <th className="px-4 py-2 font-medium">RUT</th>
                        <th className="px-4 py-2 font-medium">Nombre</th>
                        <th className="px-4 py-2 font-medium">Relación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(persona.relacionados ?? []).map((r: Relacionado, i: number) => (
                        <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                          <td className="px-4 py-2 font-mono text-xs text-slate-500">{r.rut}</td>
                          <td className="px-4 py-2 font-medium text-slate-800">{r.nombre}</td>
                          <td className="px-4 py-2 text-cyan-600 font-medium text-xs">{r.relacion}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}

          {/* ─── Fuentes de datos ─── */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-100">
              <DatabaseIcon className="text-brand-600 w-4 h-4" />
              <h3 className="font-semibold text-sm text-slate-900">Fuentes</h3>
              <div className="ml-auto flex gap-2 text-xs text-slate-400 flex-wrap">
                {['municipales', 'registros nacionales', 'registro automotriz', 'verificaciones'].map((f) => (
                  <span key={f} className="px-2 py-0.5 bg-slate-100 rounded text-slate-500">{f}</span>
                ))}
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {persona.fuentes.map((fuente) => (
                <div key={fuente.codigo}>
                  <button
                    onClick={() => toggleFuenteDatos(fuente.codigo)}
                    className="w-full flex items-center justify-between px-6 py-3 hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-slate-600">{fuente.codigo}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{fuente.nombre}</p>
                        <p className="text-xs text-slate-400">Actualizado: {fuente.ultimaActualizacion}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={fuente.estado === 'Activa' ? 'badge-green' : 'badge-gray'}>{fuente.estado}</span>
                      <ChevronIcon expanded={expandedSources.has(fuente.codigo)} />
                    </div>
                  </button>
                  {expandedSources.has(fuente.codigo) && (
                    <div className="px-6 pb-4">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-2 bg-slate-50 rounded-xl p-4 border border-slate-100">
                        {Object.entries(fuente.datos).map(([k, v]) => (
                          <div key={k}>
                            <span className="text-xs text-slate-400 font-medium">{k}</span>
                            <p className="text-sm text-slate-800 font-medium mt-0.5">{v}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="text-center py-3">
            <p className="text-xs text-slate-400">
              Reporte generado el {new Date().toLocaleString('es-CL')} · <span className="font-medium">NEXOSDATA</span> — Documento confidencial
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Section helpers ─── */

function SectionCard({ title, icon, children, empty }: { title: string; icon?: ReactNode; children?: ReactNode; empty?: boolean }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-100 bg-slate-50">
        {icon && <span className="text-slate-400 flex-shrink-0">{icon}</span>}
        <h3 className="font-semibold text-sm text-slate-700">{title}</h3>
        {empty && <span className="ml-auto text-xs text-slate-400 italic">No se registra información</span>}
      </div>
      {!empty && children}
    </div>
  );
}

function TableRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-6 py-2.5 border-b border-slate-50 flex gap-4">
      <span className="text-xs text-slate-400 font-medium w-40 flex-shrink-0">{label}</span>
      <span className="text-sm text-slate-800 font-medium">{value}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-slate-400 text-xs font-medium">{label}</span>
      <p className="text-slate-800 font-medium truncate">{value}</p>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string | number; color: 'blue' | 'amber' | 'red' | 'gray' }) {
  const colors = { blue: 'text-brand-700', amber: 'text-amber-600', red: 'text-red-600', gray: 'text-slate-400' };
  return (
    <div className="p-4 text-center">
      <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${colors[color]}`}>{value}</p>
    </div>
  );
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} className={`w-3.5 h-3.5 ${i <= value ? 'fill-cyan-500 text-cyan-500' : 'fill-slate-200 text-slate-200'}`} viewBox="0 0 24 24">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
}

function PropiedadRow({ propiedad: p }: { propiedad: Propiedad }) {
  return (
    <div className="px-6 py-3 border-b border-slate-50 flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-800">{p.direccion}</p>
        <p className="text-xs text-slate-400 mt-0.5">{p.comuna}, {p.region}</p>
        <p className="text-xs text-cyan-600 mt-0.5">Relación directa con {p.relacion}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-xs text-slate-400">ROL {p.rol}</p>
        <p className="text-sm font-bold text-slate-700 mt-0.5">{p.avaluoFiscal}</p>
      </div>
    </div>
  );
}

function VehiculoTable({ vehiculos }: { vehiculos: Vehiculo[] }) {
  if (vehiculos.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-400 border-b border-slate-100 bg-slate-50">
            <th className="px-4 py-2 font-medium">Patente</th>
            <th className="px-4 py-2 font-medium">Marca / Modelo</th>
            <th className="px-4 py-2 font-medium">Año</th>
          </tr>
        </thead>
        <tbody>
          {vehiculos.map((v, i) => (
            <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
              <td className="px-4 py-2 font-mono font-bold text-slate-700">{v.patente}</td>
              <td className="px-4 py-2 text-slate-700">{v.marca} / {v.modelo}</td>
              <td className="px-4 py-2 text-slate-500">{v.anio}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TelefonoRow({ telefono: t }: { telefono: Telefono }) {
  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-slate-50">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div>
          <p className="font-mono font-semibold text-slate-800 text-sm">{t.numero}</p>
          <p className="text-xs text-slate-400">{t.tipo}{t.ciudad ? ` · ${t.ciudad}` : ''}</p>
          {t.registradoWhatsapp && <p className="text-xs text-green-600 font-medium mt-0.5">Registrado en Whatsapp</p>}
          <p className="text-xs text-cyan-600 mt-0.5">Relación directa con {t.relacion}</p>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs text-slate-400">Contactabilidad</span>
          <StarRating value={t.contactabilidad} />
        </div>
        <div className="flex items-center gap-2 justify-end mt-1">
          <span className="text-xs text-slate-400">Calidad</span>
          <StarRating value={t.calidad} />
        </div>
      </div>
    </div>
  );
}

function DireccionRow({ direccion: d }: { direccion: DireccionContacto }) {
  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-slate-50">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <MapPinIcon className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div>
          <p className="font-medium text-slate-800 text-sm">{d.direccion}</p>
          <p className="text-xs text-slate-400">{d.comuna}, {d.region}</p>
          <p className="text-xs text-cyan-600 mt-0.5">Relación directa con {d.relacion}</p>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs text-slate-400">Contactabilidad</span>
          <StarRating value={d.contactabilidad} />
        </div>
        <div className="flex items-center gap-2 justify-end mt-1">
          <span className="text-xs text-slate-400">Calidad</span>
          <StarRating value={d.calidad} />
        </div>
      </div>
    </div>
  );
}

function CorreoRow({ correo: c }: { correo: Correo }) {
  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-slate-50">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <MailIcon className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div>
          <p className="font-mono font-medium text-slate-800 text-sm">{c.email}</p>
          <p className="text-xs text-cyan-600 mt-0.5">Relación directa con {c.relacion}</p>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="flex items-center gap-2 justify-end">
          <span className="text-xs text-slate-400">Contactabilidad</span>
          <StarRating value={c.contactabilidad} />
        </div>
        <div className="flex items-center gap-2 justify-end mt-1">
          <span className="text-xs text-slate-400">Calidad</span>
          <StarRating value={c.calidad} />
        </div>
      </div>
    </div>
  );
}

function ImpagosTable({ impagos }: { impagos: ImpagoBoletin[] }) {
  if (impagos.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-slate-400 border-b border-slate-100 bg-slate-50">
            <th className="px-4 py-2 font-medium">Acreedor</th>
            <th className="px-4 py-2 font-medium">Monto</th>
            <th className="px-4 py-2 font-medium">Tipo</th>
            <th className="px-4 py-2 font-medium">Documento</th>
            <th className="px-4 py-2 font-medium">Fecha</th>
          </tr>
        </thead>
        <tbody>
          {impagos.map((imp, i) => (
            <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
              <td className="px-4 py-2 font-medium text-slate-800">{imp.acreedor}</td>
              <td className="px-4 py-2 font-bold text-red-600">{imp.monto}</td>
              <td className="px-4 py-2 text-slate-600">{imp.tipo}</td>
              <td className="px-4 py-2 font-mono text-xs text-slate-500">{imp.documento}</td>
              <td className="px-4 py-2 text-slate-400 text-xs">{imp.fecha}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LaboralTable({ laboral }: { laboral: BoletinLaboral[] }) {
  if (laboral.length === 0) return null;
  return (
    <div className="divide-y divide-slate-50">
      {laboral.map((l, i) => (
        <div key={i} className="px-6 py-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-semibold text-slate-800 text-sm">{l.empleador}</p>
              <p className="text-xs font-mono text-slate-400">{l.rutEmpleador}</p>
              {l.cargo && <p className="text-xs text-slate-500 mt-0.5">{l.cargo}</p>}
            </div>
            <div className="text-right text-xs text-slate-400">
              <p>Desde: {l.fechaIngreso}</p>
              {l.fechaTermino && <p>Hasta: {l.fechaTermino}</p>}
            </div>
          </div>
          {(l.afp || l.prevision) && (
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              {l.afp && <span>AFP: <span className="font-medium text-slate-700">{l.afp}</span></span>}
              {l.prevision && <span>Previsión: <span className="font-medium text-slate-700">{l.prevision}</span></span>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── Banner de alerta ─── */

function AlertaBanner({ persona }: { persona: PersonaMock }) {
  const nivel = nivelAlerta(persona);
  const configs = {
    limpio:   { bg: 'bg-emerald-500', icon: <ShieldOkIcon />, text: 'SIN ALERTAS — Perfil sin antecedentes registrados' },
    judicial: { bg: 'bg-amber-500',   icon: <WarningIcon />,  text: 'ALERTA JUDICIAL — Sujeto con órdenes judiciales vigentes' },
    lista:    { bg: 'bg-red-600',     icon: <AlertIcon />,    text: 'LISTA NEGRA — Sujeto bloqueado en el sistema' },
    critico:  { bg: 'bg-red-700',     icon: <AlertIcon />,    text: 'ALERTA MÁXIMA — Sujeto con órdenes judiciales vigentes y en lista negra' },
  };
  const { bg, icon, text } = configs[nivel];
  return (
    <div className={`flex items-center gap-3 px-6 py-3 ${bg} text-white`}>
      {icon}
      <span className="font-bold text-sm tracking-wide">{text}</span>
    </div>
  );
}

/* ─── Íconos ─── */
type IconProps = { className?: string };

function SearchIcon() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>; }
function PdfIcon() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>; }
function NoResultIcon() { return <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>; }
function ShieldOkIcon() { return <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>; }
function AlertIcon() { return <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>; }
function WarningIcon({ className = 'w-5 h-5 flex-shrink-0' }: { className?: string }) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>; }
function GavelIcon({ className = 'text-amber-600 w-4 h-4' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /></svg>; }
function BlockIcon({ className = 'text-red-600 w-4 h-4' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>; }
function DatabaseIcon({ className = 'text-brand-600 w-4 h-4' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582 4 8 4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>; }
function PhoneIcon({ className = 'w-4 h-4 text-slate-400' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>; }
function MapPinIcon({ className = 'w-4 h-4 text-slate-400' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>; }
function MailIcon({ className = 'w-4 h-4 text-slate-400' }: IconProps) { return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>; }
function HomeIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>; }
function CarIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2 2h10l2-2h1a1 1 0 001-1v-3a1 1 0 00-1-1h-3" /></svg>; }
function DocumentIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>; }
function AlertTriangleIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>; }
function BriefcaseIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>; }
function ScaleIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" /></svg>; }
function BuildingIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>; }
function UsersIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>; }
function PersonIcon() { return <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>; }
function ModulesIcon() { return <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>; }
function ChevronIcon({ expanded }: { expanded: boolean }) { return <svg className={`w-4 h-4 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>; }
