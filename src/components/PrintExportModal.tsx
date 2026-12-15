import React, { useRef, useState } from 'react';
import { Download, Printer, X, Moon, Sun, Type } from 'lucide-react';
import { ConstellationGraph, getConstellationBounds } from '../engine/constellation';
import { ConstellationSvg } from './ConstellationSvg';

interface PrintExportModalProps {
  open: boolean;
  onClose: () => void;
  graph: ConstellationGraph;
  onTriggerBrowserPrint: (mode: 'sky' | 'print', includeCaption: boolean) => void;
}

export const PrintExportModal: React.FC<PrintExportModalProps> = ({
  open,
  onClose,
  graph,
  onTriggerBrowserPrint,
}) => {
  const [exportTheme, setExportTheme] = useState<'print' | 'sky'>('print');
  const [includeCaption, setIncludeCaption] = useState(false);
  const previewSvgRef = useRef<SVGSVGElement | null>(null);

  if (!open) return null;

  const fileSlug =
    graph.words.length > 0
      ? graph.words.join('-').toLowerCase()
      : 'constellation';

  const handleDownloadSvg = () => {
    const svgEl = previewSvgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astraloom-${fileSlug}-${exportTheme}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const svgEl = previewSvgRef.current;
    if (!svgEl) return;
    const bounds = getConstellationBounds(graph);
    const w = Math.max(1200, Math.round(bounds.width * 2.5));
    const h = Math.max(
      700,
      Math.round((bounds.height + (includeCaption ? 44 : 0)) * 2.5)
    );

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgString], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = exportTheme === 'sky' ? '#050816' : '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `astraloom-${fileSlug}-${exportTheme}.png`;
          a.click();
          URL.revokeObjectURL(pngUrl);
        }, 'image/png');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-indigo-400/25 bg-[#0B1021]/95 p-6 text-slate-100 shadow-[0_0_70px_rgba(99,102,241,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-amber-300/80">
              Print & Export Studio
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-wide text-white">
              Print or Save Your Constellation
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close print modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Theme Switch: Constellation Only vs Night Sky */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setExportTheme('print')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                exportTheme === 'print'
                  ? 'bg-white text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Constellation Only (No Background)
            </button>
            <button
              type="button"
              onClick={() => setExportTheme('sky')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                exportTheme === 'sky'
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              With Night-Sky Background
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIncludeCaption((v) => !v)}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              includeCaption
                ? 'border-amber-300/45 bg-amber-300/15 text-amber-200'
                : 'border-white/10 bg-white/[0.04] text-slate-300 hover:text-white'
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            {includeCaption ? 'Name Caption: On' : 'Name Caption: Off'}
          </button>
        </div>

        {/* Live Preview */}
        <div
          className={`mt-4 overflow-hidden rounded-xl border ${
            exportTheme === 'print'
              ? 'border-slate-300/40 bg-white'
              : 'border-indigo-400/25 bg-[#050816]'
          }`}
        >
          <ConstellationSvg
            svgRef={previewSvgRef}
            graph={graph}
            theme={exportTheme}
            interactive={false}
            showWordCaption={includeCaption}
            className="h-72 w-full"
          />
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleDownloadSvg}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
            Download SVG
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => onTriggerBrowserPrint(exportTheme, includeCaption)}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-300 via-amber-200 to-cyan-200 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:brightness-105"
          >
            <Printer className="h-4 w-4" />
            Print Now
          </button>
        </div>
      </div>
    </div>
  );
};
