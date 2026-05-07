'use client';

import { useState, useRef, type ChangeEvent, type FormEvent } from 'react';
import {
  buscarPersonaPorRUT,
  formatearRUT,
  formatearRUTInput,
  type PersonaMock,
  type OrdenJudicial,
  type FuenteDatos,
} from '@/lib/consulta-mock';

const EJEMPLOS = [
  { rut: '12.345.678', label: 'Sin alertas' },
  { rut: '9.876.543', label: 'Órdenes judiciales' },
  { rut: '11.223.344', label: 'Lista negra' },
  { rut: '5.566.778', label: 'Máxima alerta' },
  { rut: '33.445.566', label: 'Datos parciales' },
];

function nivelAlerta(p: PersonaMock): 'limpio' | 'judicial' | 'lista' | 'critico' {
  if (p.enListaNegra && p.ordenesJudiciales.length > 0) return 'critico';
  if (p.enListaNegra) return 'lista';
  if (p.ordenesJudiciales.length > 0) return 'judicial';
  return 'limpio';
}

function AlertaBanner({ persona }: { persona: PersonaMock }) {
  const nivel = nivelAlerta(persona);
  if (nivel === 'limpio') {
    return (
      <div className="flex items-center gap-3 px-6 py-3 bg-emerald-500 text-white rounded-t-xl">
        <ShieldOkIcon />
        <span className="font-semibold">SIN ALERTAS — Perfil sin antecedentes registrados</span>
      </div>
    );
  }
  if (nivel === 'critico') {
    return (
      <div className="flex items-center gap-3 px-6 py-3 bg-red-700 text-white rounded-t-xl">
        <AlertIcon />
        <span className="font-bold tracking-wide">
          ALERTA MÁXIMA — Sujeto con órdenes judiciales vigentes y registrado en lista negra
        </span>
      </div>
    );
  }
  if (nivel === 'lista') {
    return (
      <div className="flex items-center gap-3 px-6 py-3 bg-red-600 text-white rounded-t-xl">
        <AlertIcon />
        <span className="font-bold tracking-wide">LISTA NEGRA — Sujeto bloqueado en el sistema</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 px-6 py-3 bg-amber-500 text-white rounded-t-xl">
      <WarningIcon />
      <span className="font-semibold">ALERTA JUDICIAL — Sujeto con órdenes judiciales vigentes</span>
    </div>
  );
}

export default function ConsultaView() {
  const [rutInput, setRutInput] = useState('');
  const [persona, setPersona] = useState<PersonaMock | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Set<string>>(new Set());
  const [exportando, setExportando] = useState(false);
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

  function toggleSource(codigo: string) {
    setExpandedSources((prev: Set<string>) => {
      const next = new Set(prev);
      next.has(codigo) ? next.delete(codigo) : next.add(codigo);
      return next;
    });
  }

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

      // Intentar cargar foto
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
      } catch {
        fotoDataUrl = null;
      }

      // --- Cabecera ---
      const colorHeader =
        nivel === 'critico' || nivel === 'lista'
          ? [180, 30, 30]
          : nivel === 'judicial'
          ? [180, 100, 0]
          : [16, 122, 87];
      doc.setFillColor(...(colorHeader as [number, number, number]));
      doc.rect(0, 0, ancho, 28, 'F');

      doc.setFontSize(18);
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text('NEXOSDATA', 14, 12);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Plataforma de Inteligencia de Datos', 14, 18);
      doc.text('REPORTE DE CONSULTA — DOCUMENTO CONFIDENCIAL', 14, 24);

      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      const ahora = new Date().toLocaleString('es-CL');
      doc.text(`Generado: ${ahora}`, ancho - 14, 24, { align: 'right' });

      // --- Foto + datos básicos ---
      let startY = 36;

      if (fotoDataUrl) {
        doc.addImage(fotoDataUrl, 'JPEG', 14, startY, 32, 32, undefined, 'MEDIUM');
        doc.setDrawColor(200, 200, 200);
        doc.rect(14, startY, 32, 32);
      } else {
        doc.setFillColor(220, 230, 255);
        doc.rect(14, startY, 32, 32, 'F');
        doc.setFontSize(20);
        doc.setTextColor(60, 100, 200);
        doc.setFont('helvetica', 'bold');
        doc.text(persona.nombres.charAt(0), 30, startY + 20, { align: 'center' });
      }

      const infoX = 52;
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(persona.nombreCompleto, infoX, startY + 8);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 120);
      doc.text(`RUT: ${formatearRUT(persona.rutNumero)}`, infoX, startY + 16);

      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      doc.text(`${persona.ocupacion}  |  ${persona.comuna}, ${persona.region}`, infoX, startY + 23);
      doc.text(`Fecha nacimiento: ${formatFecha(persona.fechaNacimiento)}  |  Edad: ${persona.edad} años`, infoX, startY + 29);

      startY += 40;

      // --- Alertas ---
      if (nivel !== 'limpio') {
        const alertaColor =
          nivel === 'critico' || nivel === 'lista' ? [220, 50, 50] : [200, 120, 0];
        doc.setFillColor(...(alertaColor as [number, number, number]));
        doc.roundedRect(14, startY, ancho - 28, 10, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        const textoAlerta =
          nivel === 'critico'
            ? 'ALERTA MAXIMA: Sujeto con ordenes judiciales vigentes Y registrado en lista negra'
            : nivel === 'lista'
            ? 'LISTA NEGRA: Sujeto bloqueado en el sistema'
            : 'ALERTA JUDICIAL: Sujeto con ordenes judiciales vigentes';
        doc.text(textoAlerta, ancho / 2, startY + 6.5, { align: 'center' });
        startY += 15;
      }

      // --- Info personal ---
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('INFORMACIÓN PERSONAL', 14, startY + 5);
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.5);
      doc.line(14, startY + 7, ancho - 14, startY + 7);
      startY += 10;

      autoTable(doc, {
        startY,
        head: [],
        body: [
          ['Género', persona.genero, 'Estado civil', persona.estadoCivil],
          ['Nacionalidad', persona.nacionalidad, 'Ocupación', persona.ocupacion],
          ['Dirección', persona.direccion, 'Comuna', persona.comuna],
          ['Región', persona.region, 'Teléfono', persona.telefono],
          ['Email', persona.email, 'Fecha nacimiento', formatFecha(persona.fechaNacimiento)],
        ],
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        columnStyles: {
          0: { fontStyle: 'bold', fillColor: [245, 248, 255], cellWidth: 35 },
          1: { cellWidth: 60 },
          2: { fontStyle: 'bold', fillColor: [245, 248, 255], cellWidth: 35 },
          3: { cellWidth: 60 },
        },
        margin: { left: 14, right: 14 },
      });

      startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

      // --- Órdenes judiciales ---
      if (persona.ordenesJudiciales.length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(180, 50, 0);
        doc.text('ÓRDENES JUDICIALES PENDIENTES', 14, startY + 5);
        doc.setDrawColor(180, 50, 0);
        doc.line(14, startY + 7, ancho - 14, startY + 7);
        startY += 10;

        autoTable(doc, {
          startY,
          head: [['N° Causa', 'Tipo', 'Delito', 'Tribunal', 'Fecha', 'Estado']],
          body: persona.ordenesJudiciales.map((o: OrdenJudicial) => [
            o.numeroCausa,
            o.tipo,
            o.delito ?? '—',
            o.tribunal,
            o.fecha,
            o.estado,
          ]),
          theme: 'striped',
          headStyles: { fillColor: [180, 50, 0], textColor: 255, fontSize: 8 },
          styles: { fontSize: 7.5, cellPadding: 2 },
          margin: { left: 14, right: 14 },
        });
        startY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      }

      // --- Lista negra ---
      if (persona.enListaNegra) {
        if (startY > alto - 50) {
          doc.addPage();
          startY = 20;
        }
        doc.setFillColor(255, 240, 240);
        doc.roundedRect(14, startY, ancho - 28, 26, 2, 2, 'F');
        doc.setDrawColor(200, 50, 50);
        doc.roundedRect(14, startY, ancho - 28, 26, 2, 2, 'S');
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(180, 30, 30);
        doc.text('REGISTRO EN LISTA NEGRA', 18, startY + 8);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80, 0, 0);
        doc.text(`Categoría: ${persona.categoriaListaNegra ?? '—'}`, 18, startY + 15);
        doc.text(`Motivo: ${persona.motivoListaNegra ?? '—'}`, 18, startY + 20);
        doc.text(`Fecha ingreso: ${persona.fechaListaNegra ?? '—'}   Nivel: ${persona.nivelAlerta ?? '—'}`, 18, startY + 26);
        startY += 32;
      }

      // --- Fuentes ---
      if (startY > alto - 60) {
        doc.addPage();
        startY = 20;
      }
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('FUENTES DE DATOS CONSULTADAS', 14, startY + 5);
      doc.setDrawColor(37, 99, 235);
      doc.line(14, startY + 7, ancho - 14, startY + 7);
      startY += 10;

      autoTable(doc, {
        startY,
        head: [['Fuente', 'Código', 'Última Actualización', 'Estado']],
        body: persona.fuentes.map((f: FuenteDatos) => [f.nombre, f.codigo, f.ultimaActualizacion, f.estado]),
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2 },
        margin: { left: 14, right: 14 },
      });

      // --- Pie ---
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFillColor(245, 247, 250);
        doc.rect(0, alto - 12, ancho, 12, 'F');
        doc.setFontSize(7);
        doc.setTextColor(130, 130, 130);
        doc.setFont('helvetica', 'italic');
        doc.text('NEXOSDATA — Documento confidencial. Uso exclusivo interno. Prohibida su reproducción no autorizada.', ancho / 2, alto - 5, { align: 'center' });
        doc.text(`Página ${i} de ${totalPages}`, ancho - 14, alto - 5, { align: 'right' });
      }

      doc.save(`nexosdata-consulta-${persona.rutNumero}.pdf`);
    } finally {
      setExportando(false);
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Encabezado */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Consulta de Personas</h1>
        <p className="text-slate-500 mt-1">
          Ingresa el RUT sin dígito verificador para obtener el reporte completo
        </p>
      </div>

      {/* Formulario de búsqueda */}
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
            <button type="submit" className="btn-primary h-[42px] px-6 text-base">
              <SearchIcon />
              Consultar
            </button>
          </div>
        </form>

        {/* RUTs de ejemplo */}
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

      {/* Reporte */}
      {persona && (
        <div ref={reportRef} className="space-y-4">
          {/* Tarjeta principal */}
          <div className="card overflow-hidden">
            <AlertaBanner persona={persona} />

            <div className="p-6">
              <div className="flex gap-6 items-start">
                {/* Foto */}
                <div className="relative flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={persona.foto}
                    alt={persona.nombreCompleto}
                    className="w-36 h-36 rounded-2xl object-cover border-4 border-slate-100 shadow-md"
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

                {/* Info principal */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 leading-tight">
                        {persona.nombreCompleto}
                      </h2>
                      <p className="text-lg font-mono text-slate-500 mt-0.5">
                        RUT {formatearRUT(persona.rutNumero)}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <span className="badge-blue">{persona.ocupacion}</span>
                        <span className="badge-gray">{persona.estadoCivil}</span>
                        <span className="badge-gray">{persona.genero}</span>
                        <span className={persona.enListaNegra || persona.ordenesJudiciales.length > 0 ? 'badge-red' : 'badge-green'}>
                          {nivelAlerta(persona) === 'limpio' ? 'Sin alertas' : nivelAlerta(persona) === 'critico' ? 'Alerta crítica' : nivelAlerta(persona) === 'lista' ? 'Lista negra' : 'Alerta judicial'}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={handleExportPDF}
                      disabled={exportando}
                      className="btn-secondary flex-shrink-0"
                    >
                      <PdfIcon />
                      {exportando ? 'Generando…' : 'Exportar PDF'}
                    </button>
                  </div>

                  {/* Grid rápido */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mt-4 pt-4 border-t border-slate-100 text-sm">
                    <InfoRow label="Fecha nacimiento" value={formatFecha(persona.fechaNacimiento)} />
                    <InfoRow label="Edad" value={`${persona.edad} años`} />
                    <InfoRow label="Nacionalidad" value={persona.nacionalidad} />
                    <InfoRow label="Dirección" value={`${persona.direccion}, ${persona.comuna}`} />
                    <InfoRow label="Teléfono" value={persona.telefono} />
                    <InfoRow label="Email" value={persona.email} />
                  </div>
                </div>
              </div>
            </div>

            {/* Estadísticas rápidas */}
            <div className="grid grid-cols-3 gap-0 border-t border-slate-100">
              <StatBox
                label="Fuentes consultadas"
                value={persona.fuentes.length}
                color="blue"
              />
              <StatBox
                label="Órdenes judiciales"
                value={persona.ordenesJudiciales.length}
                color={persona.ordenesJudiciales.length > 0 ? 'amber' : 'gray'}
                border
              />
              <StatBox
                label="Lista negra"
                value={persona.enListaNegra ? 'SÍ' : 'NO'}
                color={persona.enListaNegra ? 'red' : 'gray'}
                border
              />
            </div>
          </div>

          {/* Órdenes judiciales */}
          {persona.ordenesJudiciales.length > 0 && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-3 px-6 py-4 bg-amber-50 border-b border-amber-100">
                <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center">
                  <GavelIcon className="text-amber-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Órdenes Judiciales Pendientes</h3>
                  <p className="text-xs text-amber-700 mt-0.5">
                    {persona.ordenesJudiciales.length} orden{persona.ordenesJudiciales.length > 1 ? 'es' : ''} activa{persona.ordenesJudiciales.length > 1 ? 's' : ''} registrada{persona.ordenesJudiciales.length > 1 ? 's' : ''}
                  </p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {persona.ordenesJudiciales.map((orden) => (
                  <div key={orden.id} className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 mb-2">
                          {orden.tipo}
                        </span>
                        {orden.delito && (
                          <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            {orden.delito}
                          </span>
                        )}
                        <p className="text-slate-500 text-xs font-mono mt-1">
                          {orden.numeroCausa}
                        </p>
                      </div>
                      <span className={`badge flex-shrink-0 ${
                        orden.estado === 'Vigente' ? 'badge-red' :
                        orden.estado === 'Cumplida' ? 'badge-gray' : 'badge-green'
                      }`}>
                        {orden.estado}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm mb-3">
                      <InfoRow label="Tribunal" value={orden.tribunal} />
                      <InfoRow label="Fecha" value={orden.fecha} />
                    </div>
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-lg px-4 py-2.5 border border-slate-100">
                      {orden.descripcion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lista negra */}
          {persona.enListaNegra && (
            <div className="card overflow-hidden border-red-200">
              <div className="flex items-center gap-3 px-6 py-4 bg-red-50 border-b border-red-100">
                <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
                  <BlockIcon className="text-red-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Registro en Lista Negra</h3>
                  <p className="text-xs text-red-700 mt-0.5">
                    Sujeto bloqueado — Nivel: <span className="font-bold">{persona.nivelAlerta}</span>
                  </p>
                </div>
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

          {/* Fuentes de datos */}
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center">
                <DatabaseIcon className="text-brand-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Fuentes de Datos</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {persona.fuentes.length} fuentes consultadas
                </p>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {persona.fuentes.map((fuente) => (
                <div key={fuente.codigo}>
                  <button
                    onClick={() => toggleSource(fuente.codigo)}
                    className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-slate-600">{fuente.codigo}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{fuente.nombre}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Actualizado: {fuente.ultimaActualizacion}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={fuente.estado === 'Activa' ? 'badge-green' : 'badge-gray'}>
                        {fuente.estado}
                      </span>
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

          {/* Pie del reporte */}
          <div className="text-center py-4">
            <p className="text-xs text-slate-400">
              Reporte generado el {new Date().toLocaleString('es-CL')} ·{' '}
              <span className="font-medium">NEXOSDATA</span> — Documento confidencial
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Helpers de UI ─── */

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-slate-400 text-xs font-medium">{label}</span>
      <p className="text-slate-800 font-medium truncate">{value}</p>
    </div>
  );
}

function StatBox({
  label,
  value,
  color,
  border,
}: {
  label: string;
  value: string | number;
  color: 'blue' | 'amber' | 'red' | 'gray';
  border?: boolean;
}) {
  const colors = {
    blue: 'text-brand-700',
    amber: 'text-amber-600',
    red: 'text-red-600',
    gray: 'text-slate-400',
  };
  return (
    <div className={`p-4 text-center${border ? ' border-l border-slate-100' : ''}`}>
      <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${colors[color]}`}>{value}</p>
    </div>
  );
}

function formatFecha(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      className={`w-4 h-4 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

/* ─── Íconos ─── */

function SearchIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  );
}

function NoResultIcon() {
  return (
    <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function ShieldOkIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function GavelIcon({ className = 'text-amber-600' }: { className?: string }) {
  return (
    <svg className={`w-4 h-4 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
    </svg>
  );
}

function BlockIcon({ className = 'text-red-600' }: { className?: string }) {
  return (
    <svg className={`w-4 h-4 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
    </svg>
  );
}

function DatabaseIcon({ className = 'text-brand-600' }: { className?: string }) {
  return (
    <svg className={`w-4 h-4 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582 4 8 4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
    </svg>
  );
}
