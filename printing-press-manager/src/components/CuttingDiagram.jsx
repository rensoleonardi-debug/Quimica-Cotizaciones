import React from 'react';
import { RotateCw, Layers } from 'lucide-react';

export default function CuttingDiagram({ nesting }) {
  if (!nesting) return null;

  const sW = nesting.sheetWidthMm || 650;
  const sH = nesting.sheetHeightMm || 950;
  const pad = Math.max(36, Math.round(sW * 0.06));
  const viewW = sW + pad * 2;
  const viewH = sH + pad * 2;

  return (
    <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
          <h3 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
            Esquema de Imposición ({nesting.mode === 'BOBINA' ? 'Bobina / Rollo' : 'Pliego'})
          </h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#616161] dark:text-[#B5B5B5] tabular-nums">
          <span>
            {nesting.posesPerSheet} {nesting.mode === 'BOBINA' ? 'en ancho' : 'poses/pliego'}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#0067C0] dark:text-[#60CDFF]">
            <RotateCw className="w-3 h-3" />
            {nesting.rotated ? 'Rotado 90°' : 'Normal 0°'}
          </span>
        </div>
      </div>

      {nesting.error ? (
        <div className="p-4 rounded bg-[#FDE7E9] dark:bg-[#3A1C1F] text-xs text-[#C42B1C] dark:text-[#FF99A4]">
          {nesting.error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8 bg-[#F9F9F9] dark:bg-[#202020] rounded border border-black/[0.06] dark:border-white/[0.06] p-3 flex items-center justify-center">
            <svg
              viewBox={`0 0 ${viewW} ${viewH}`}
              className="w-full max-h-64"
              role="img"
              aria-label={`Diagrama de corte con ${nesting.posesPerSheet} poses y ${nesting.utilizationPct}% de aprovechamiento`}
            >
              {/* Fondo del pliego o tramo de bobina */}
              <rect
                x={pad}
                y={pad}
                width={sW}
                height={sH}
                fill="#FFFFFF"
                stroke="#9CA3AF"
                strokeWidth={Math.max(2, sW * 0.004)}
              />

              {/* Zona de pinza (solo pliego) */}
              {nesting.pinzaMarginMm > 0 && (
                <rect
                  x={pad}
                  y={pad + sH - nesting.pinzaMarginMm}
                  width={sW}
                  height={nesting.pinzaMarginMm}
                  fill="rgba(196, 43, 28, 0.14)"
                />
              )}

              {/* Área útil */}
              <rect
                x={pad + nesting.lateralMarginMm}
                y={pad + nesting.lateralMarginMm}
                width={nesting.usableWidthMm}
                height={nesting.mode === 'BOBINA' ? sH - nesting.lateralMarginMm * 2 : nesting.usableHeightMm}
                fill="none"
                stroke="#0067C0"
                strokeDasharray={`${Math.max(4, sW * 0.01)} ${Math.max(4, sW * 0.01)}`}
                strokeWidth={Math.max(1.2, sW * 0.0025)}
                opacity="0.55"
              />

              {/* Poses calculadas */}
              {nesting.placements.map((p) => (
                <g key={p.index}>
                  <rect
                    x={pad + p.x}
                    y={pad + p.y}
                    width={p.width}
                    height={p.height}
                    fill="rgba(0, 103, 192, 0.14)"
                    stroke="#0067C0"
                    strokeWidth={Math.max(1.2, sW * 0.0025)}
                  />
                  {p.width > 35 && p.height > 20 && (
                    <text
                      x={pad + p.x + p.width / 2}
                      y={pad + p.y + p.height / 2}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={Math.max(10, Math.min(p.width, p.height) * 0.25)}
                      fill="#005A9E"
                      fontWeight="600"
                    >
                      {p.index}
                    </text>
                  )}
                </g>
              ))}

              {/* Cota de ancho */}
              <text
                x={pad + sW / 2}
                y={pad - Math.max(10, Math.round(sW * 0.018))}
                textAnchor="middle"
                fontSize={Math.max(18, Math.round(sW * 0.036))}
                fill="#4B5563"
                fontWeight="600"
              >
                Ancho: {sW} mm ({nesting.cols} col × {nesting.rows} filas)
              </text>
            </svg>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-2.5 text-xs tabular-nums">
            <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525] border border-black/[0.06] dark:border-white/[0.06]">
              <div className="text-[#616161] dark:text-[#A0A0A0]">Aprovechamiento del material</div>
              <div className="text-lg font-semibold text-[#0F7B0F] dark:text-[#6CCB5F]">
                {nesting.utilizationPct}%
              </div>
              <div className="w-full h-1.5 bg-black/10 dark:bg-white/10 rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-[#0F7B0F] dark:bg-[#6CCB5F]"
                  style={{ width: `${Math.min(100, nesting.utilizationPct)}%` }}
                />
              </div>
            </div>

            <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525] border border-black/[0.06] dark:border-white/[0.06]">
              <div className="text-[#616161] dark:text-[#A0A0A0]">Desperdicio / Refile</div>
              <div className="text-base font-semibold text-[#9D5D00] dark:text-[#FCE100]">
                {nesting.wastePct}%
              </div>
            </div>

            <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525] border border-black/[0.06] dark:border-white/[0.06] space-y-1">
              <div className="flex justify-between">
                <span className="text-[#616161] dark:text-[#A0A0A0]">Normal (0°):</span>
                <span className="font-medium">{nesting.normalCount ?? nesting.posesPerSheet} u.</span>
              </div>
              {nesting.rotatedCount !== undefined && (
                <div className="flex justify-between">
                  <span className="text-[#616161] dark:text-[#A0A0A0]">Rotado (90°):</span>
                  <span className="font-medium">{nesting.rotatedCount} u.</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#616161] dark:text-[#A0A0A0]">Márgenes / Pinza:</span>
                <span className="font-medium">{nesting.lateralMarginMm} / {nesting.pinzaMarginMm} mm</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
