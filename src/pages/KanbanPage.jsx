import React, { useMemo, useState } from 'react';
import { FolderOpen, MessageSquare, Clock, CheckSquare, ArrowRight, Wrench } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import FluentModal from '../components/ui/FluentModal';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';
import { erpBridge } from '../services/ipcBridge';
import { formatMoney } from '../utils/pdfGenerator';

const COLUMNS = ['Pendiente', 'En preparación', 'En progreso', 'Finalizado'];

export default function KanbanPage({ data, user, globalSearch, onRefresh }) {
  const [filterOperario, setFilterOperario] = useState('ALL');
  const [filterCategoria, setFilterCategoria] = useState('ALL');
  const [filterFecha, setFilterFecha] = useState('');
  const [selectedOtId, setSelectedOtId] = useState(null);
  const [newComment, setNewComment] = useState('');
  const [draggedOtId, setDraggedOtId] = useState(null);
  const [notice, setNotice] = useState(null);

  const selectedOt = useMemo(
    () => data.ordenes.find((o) => o.id === selectedOtId) || null,
    [data.ordenes, selectedOtId]
  );

  const filteredOts = useMemo(() => {
    const q = (globalSearch || '').trim().toLowerCase();
    return data.ordenes.filter((ot) => {
      if (filterOperario !== 'ALL' && String(ot.operario_id) !== filterOperario) return false;
      if (filterCategoria !== 'ALL' && ot.categoria !== filterCategoria) return false;
      if (filterFecha && ot.fecha_entrega > filterFecha) return false;
      if (q && !`${ot.numero} ${ot.titulo} ${ot.cliente_nombre}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.ordenes, filterOperario, filterCategoria, filterFecha, globalSearch]);

  const categories = useMemo(
    () => Array.from(new Set(data.ordenes.map((o) => o.categoria))),
    [data.ordenes]
  );

  const handleMoveColumn = async (otId, targetCol) => {
    const ot = data.ordenes.find((o) => o.id === otId);
    if (!ot || ot.estado_kanban === targetCol) return;
    await erpBridge.moveOTKanban({
      otId,
      nuevoEstado: targetCol,
      usuarioNombre: user.nombreCompleto,
      expectedVersion: ot.version_lock,
    });
    await onRefresh();
    setNotice({
      severity: 'success',
      title: `OT #${ot.numero} actualizada`,
      message: `Movida a "${targetCol}" y registrada en historial.`,
    });
  };

  const handleToggleTask = async (table, id, val) => {
    if (!selectedOt) return;
    await erpBridge.toggleOTTask({ otId: selectedOt.id, table, id, value: val });
    await onRefresh();
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedOt || !newComment.trim()) return;
    await erpBridge.addOTComment({
      otId: selectedOt.id,
      usuarioId: user.id,
      autorNombre: user.nombreCompleto,
      mensaje: newComment.trim(),
    });
    setNewComment('');
    await onRefresh();
  };

  const handleOpenFolder = async (folderPath) => {
    const res = await erpBridge.openSharedFolder(folderPath);
    if (res.ok) {
      setNotice({
        severity: 'info',
        title: 'Carpeta de diseño',
        message: `Ruta solicitada al Explorador de Windows: ${folderPath}`,
      });
    } else {
      setNotice({ severity: 'warning', title: 'Aviso de ruta', message: res.error });
    }
  };

  return (
    <div>
      <CommandBar
        title="Producción y Órdenes de Trabajo (Kanban)"
        subtitle="Arrastre las tarjetas entre columnas o haga clic para abrir la ficha técnica completa"
      />

      {notice && (
        <InfoBar
          severity={notice.severity}
          title={notice.title}
          message={notice.message}
          onClose={() => setNotice(null)}
        />
      )}

      {/* Filtros operativos */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5 p-3.5 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08]">
        <FluentField label="Filtrar por Operario" htmlFor="f-op">
          <select id="f-op" value={filterOperario} onChange={(e) => setFilterOperario(e.target.value)} className={fluentFieldClass}>
            <option value="ALL">Todos los operarios</option>
            {data.usuarios.map((u) => (
              <option key={u.id} value={String(u.id)}>{u.nombre_completo}</option>
            ))}
          </select>
        </FluentField>
        <FluentField label="Filtrar por Categoría" htmlFor="f-cat">
          <select id="f-cat" value={filterCategoria} onChange={(e) => setFilterCategoria(e.target.value)} className={fluentFieldClass}>
            <option value="ALL">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </FluentField>
        <FluentField label="Entrega hasta fecha" htmlFor="f-date">
          <input id="f-date" type="date" value={filterFecha} onChange={(e) => setFilterFecha(e.target.value)} className={fluentFieldClass} />
        </FluentField>
      </div>

      {/* Tablero de 4 columnas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const cards = filteredOts.filter((o) => o.estado_kanban === col);
          return (
            <div
              key={col}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (draggedOtId) handleMoveColumn(draggedOtId, col);
                setDraggedOtId(null);
              }}
              className="rounded-lg bg-[#EAEAEA]/60 dark:bg-[#252525] border border-black/[0.08] dark:border-white/[0.08] p-3 min-h-[420px] flex flex-col"
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">{col}</h2>
                <span className="text-xs font-semibold text-[#616161] dark:text-[#A0A0A0] tabular-nums">
                  {cards.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {cards.map((ot) => (
                  <div
                    key={ot.id}
                    draggable
                    onDragStart={() => setDraggedOtId(ot.id)}
                    className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-3 shadow-fluent-card hover:border-[#0067C0]/50 dark:hover:border-[#60CDFF]/50 transition-colors cursor-grab"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#616161] dark:text-[#A0A0A0] tabular-nums mb-1">
                      <span className="font-semibold text-[#0067C0] dark:text-[#60CDFF]">OT #{ot.numero}</span>
                      <span>{ot.prioridad} · {ot.fecha_entrega}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedOtId(ot.id)}
                      className="text-left w-full text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] hover:text-[#0067C0] dark:hover:text-[#60CDFF] mb-1"
                    >
                      {ot.titulo}
                    </button>

                    <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] truncate">
                      {ot.cliente_nombre}
                    </div>
                    <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] mt-1 truncate">
                      {ot.sustrato_resumen} · {ot.cantidad.toLocaleString('es-AR')} u.
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#616161] dark:text-[#A0A0A0] truncate">
                        {ot.operario_nombre || 'Sin asignar'}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedOtId(ot.id)}
                          className="h-6 px-2 rounded text-[11px] font-medium bg-[#F3F3F3] dark:bg-[#353535] hover:bg-black/10"
                        >
                          Ficha
                        </button>
                        {col !== 'Finalizado' && (
                          <button
                            type="button"
                            onClick={() => handleMoveColumn(ot.id, COLUMNS[COLUMNS.indexOf(col) + 1])}
                            title="Avanzar etapa"
                            aria-label={`Avanzar OT #${ot.numero}`}
                            className="h-6 w-6 rounded flex items-center justify-center bg-[#0067C0]/10 text-[#0067C0] dark:bg-[#60CDFF]/15 dark:text-[#60CDFF] hover:bg-[#0067C0]/20"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal / Ficha detallada de OT */}
      <FluentModal
        open={Boolean(selectedOt)}
        onClose={() => setSelectedOtId(null)}
        title={selectedOt ? `Orden de Trabajo #${selectedOt.numero} · ${selectedOt.titulo}` : ''}
        subtitle={selectedOt ? `${selectedOt.cliente_nombre} · Estado actual: ${selectedOt.estado_kanban}` : ''}
        widthClass="max-w-3xl"
      >
        {selectedOt && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded bg-[#F9F9F9] dark:bg-[#252525] border border-black/[0.06] dark:border-white/[0.06] tabular-nums">
              <div>
                <div className="text-[#616161] dark:text-[#A0A0A0]">Sustrato</div>
                <div className="font-semibold mt-0.5">{selectedOt.sustrato_resumen}</div>
              </div>
              <div>
                <div className="text-[#616161] dark:text-[#A0A0A0]">Medidas / Cantidad</div>
                <div className="font-semibold mt-0.5">{selectedOt.medidas_resumen} · {selectedOt.cantidad} u.</div>
              </div>
              <div>
                <div className="text-[#616161] dark:text-[#A0A0A0]">Entrega</div>
                <div className="font-semibold mt-0.5">{selectedOt.fecha_entrega}</div>
              </div>
              <div>
                <div className="text-[#616161] dark:text-[#A0A0A0]">Valor OT</div>
                <div className="font-semibold text-[#0067C0] dark:text-[#60CDFF] mt-0.5">{formatMoney(selectedOt.total_ot)}</div>
              </div>
            </div>

            {/* Carpeta compartida Windows */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded border border-black/[0.08] dark:border-white/[0.08]">
              <div className="min-w-0">
                <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0]">Carpeta de Archivos de Diseño (LAN)</div>
                <div className="font-mono text-xs truncate">{selectedOt.carpeta_diseno}</div>
              </div>
              <button
                type="button"
                onClick={() => handleOpenFolder(selectedOt.carpeta_diseno)}
                className="h-8 px-3 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-1.5"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Abrir en Explorador</span>
              </button>
            </div>

            {/* Fases con máquina + Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF]" /> Fases y Máquinas
                </h3>
                {selectedOt.fases.length === 0 ? (
                  <p className="text-[#616161] dark:text-[#A0A0A0]">Sin fases registradas.</p>
                ) : (
                  selectedOt.fases.map((f) => (
                    <label key={f.id} className="flex items-start gap-2 p-2 rounded bg-[#F9F9F9] dark:bg-[#252525] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={f.completada}
                        onChange={(e) => handleToggleTask('fase', f.id, e.target.checked)}
                        className="mt-0.5 accent-[#0067C0]"
                      />
                      <div>
                        <div className={f.completada ? 'line-through opacity-60 font-medium' : 'font-medium'}>{f.nombre_fase}</div>
                        <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0]">{f.maquina_nombre || 'Manual / Terminación'}</div>
                      </div>
                    </label>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <h3 className="font-semibold flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]" /> Checklist de Control
                </h3>
                {selectedOt.checklist.length === 0 ? (
                  <p className="text-[#616161] dark:text-[#A0A0A0]">Sin tareas pendientes.</p>
                ) : (
                  selectedOt.checklist.map((c) => (
                    <label key={c.id} className="flex items-start gap-2 p-2 rounded bg-[#F9F9F9] dark:bg-[#252525] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.completado}
                        onChange={(e) => handleToggleTask('checklist', c.id, e.target.checked)}
                        className="mt-0.5 accent-[#0067C0]"
                      />
                      <span className={c.completado ? 'line-through opacity-60' : ''}>{c.tarea}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Comentarios e Historial */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <div>
                <h3 className="font-semibold flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-3.5 h-3.5" /> Comentarios Internos
                </h3>
                <div className="space-y-2 max-h-36 overflow-y-auto mb-2">
                  {selectedOt.comentarios.map((cm) => (
                    <div key={cm.id} className="p-2 rounded bg-[#F9F9F9] dark:bg-[#252525]">
                      <div className="font-semibold text-[11px]">{cm.autor_nombre}</div>
                      <div className="mt-0.5">{cm.mensaje}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Escribir nota para taller..."
                    className={fluentFieldClass}
                  />
                  <button type="submit" className="h-8 px-3 rounded bg-[#0067C0] text-white font-medium shrink-0">
                    Enviar
                  </button>
                </form>
              </div>

              <div>
                <h3 className="font-semibold flex items-center gap-1.5 mb-2">
                  <Clock className="w-3.5 h-3.5" /> Historial Automático de Estados
                </h3>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {selectedOt.historial.map((h) => (
                    <div key={h.id} className="p-2 rounded bg-[#F9F9F9] dark:bg-[#252525] text-[11px]">
                      <span className="font-semibold">{h.estado_anterior || 'Inicio'} → {h.estado_nuevo}</span>
                      <div className="text-[#616161] dark:text-[#A0A0A0]">
                        {h.usuario_nombre} · {new Date(h.cambiado_en).toLocaleString('es-AR')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </FluentModal>
    </div>
  );
}
