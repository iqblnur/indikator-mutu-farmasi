import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCcw, Trash2, X } from 'lucide-react';
import { SignaturePoint, SignatureStroke } from '../types/form';
import { drawStrokesOnContext, renderStrokesToDataUrl } from '../utils/signatureRenderer';

interface SignaturePadProps {
  strokes: SignatureStroke[];
  onChange: (strokes: SignatureStroke[], dataUrl: string) => void;
  canCopyPrevious?: boolean;
  onCopyPrevious?: () => void;
  rowIndex: number;
}

const INK_COLORS = [
  { label: 'Hitam', value: '#0f172a' },
  { label: 'Biru', value: '#1e3a8a' },
];

const STROKE_WIDTHS = [
  { label: 'Tipis', value: 2.2 },
  { label: 'Normal', value: 3.4 },
  { label: 'Tebal', value: 4.8 },
];

interface CanvasSurfaceProps {
  strokes: SignatureStroke[];
  inkColor: string;
  strokeWidth: number;
  onCommitStroke: (stroke: SignatureStroke) => void;
  heightClass: string;
  placeholderText: string;
}

function CanvasSurface({
  strokes,
  inkColor,
  strokeWidth,
  onCommitStroke,
  heightClass,
  placeholderText,
}: CanvasSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const currentStrokeRef = useRef<SignatureStroke | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 400, height: 160 });

  const redraw = useCallback(
    (activeStroke?: SignatureStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const cssWidth = canvasSize.width;
      const cssHeight = canvasSize.height;

      if (canvas.width !== Math.round(cssWidth * dpr) || canvas.height !== Math.round(cssHeight * dpr)) {
        canvas.width = Math.round(cssWidth * dpr);
        canvas.height = Math.round(cssHeight * dpr);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
      drawStrokesOnContext(ctx, allStrokes, cssWidth, cssHeight);
      ctx.restore();
    },
    [strokes, canvasSize.width, canvasSize.height]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    redraw(currentStrokeRef.current);
  }, [redraw]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): SignaturePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    isDrawingRef.current = true;
    const point = getNormalizedPoint(e);
    const newStroke: SignatureStroke = {
      points: [point],
      color: inkColor,
      width: strokeWidth,
    };
    currentStrokeRef.current = newStroke;
    redraw(newStroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;
    e.preventDefault();

    const point = getNormalizedPoint(e);
    const pts = currentStrokeRef.current.points;
    const last = pts[pts.length - 1];
    const dx = point.x - last.x;
    const dy = point.y - last.y;

    // Filter micro-jitter while preserving fine detail
    if (dx * dx + dy * dy < 0.000004) return;

    currentStrokeRef.current = {
      ...currentStrokeRef.current,
      points: [...pts, point],
    };
    redraw(currentStrokeRef.current);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !currentStrokeRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    const finished = currentStrokeRef.current;
    isDrawingRef.current = false;
    currentStrokeRef.current = null;
    onCommitStroke(finished);
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${heightClass} rounded-lg border border-slate-300 bg-white overflow-hidden select-none`}
    >
      {/* Subtle baseline guide for natural signing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-5 border-b border-dashed border-slate-200"
      />
      {strokes.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center">
          <span className="text-xs text-slate-400">{placeholderText}</span>
        </div>
      )}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        style={{ touchAction: 'none' }}
        className="block w-full h-full cursor-crosshair"
        aria-label="Area tanda tangan paraf"
      />
    </div>
  );
}

export function SignaturePad({
  strokes,
  onChange,
  canCopyPrevious = false,
  onCopyPrevious,
  rowIndex,
}: SignaturePadProps) {
  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].value);
  const [strokeWidth, setStrokeWidth] = useState<number>(STROKE_WIDTHS[1].value);
  const [isExpanded, setIsExpanded] = useState(false);

  const commitStroke = useCallback(
    (newStroke: SignatureStroke) => {
      const nextStrokes = [...strokes, newStroke];
      const dataUrl = renderStrokesToDataUrl(nextStrokes);
      onChange(nextStrokes, dataUrl);
    },
    [strokes, onChange]
  );

  const handleUndo = () => {
    if (strokes.length === 0) return;
    const nextStrokes = strokes.slice(0, -1);
    const dataUrl = renderStrokesToDataUrl(nextStrokes);
    onChange(nextStrokes, dataUrl);
  };

  const handleClear = () => {
    if (strokes.length === 0) return;
    onChange([], '');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 tabular-nums">
            {strokes.length === 0
              ? 'Belum ada garis'
              : `${strokes.length} garis tanda tangan`}
          </span>

          {/* Ink color selector */}
          <div className="flex items-center gap-1.5" role="group" aria-label="Warna tinta paraf">
            {INK_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => setInkColor(color.value)}
                title={`Tinta ${color.label}`}
                aria-label={`Tinta ${color.label}`}
                aria-pressed={inkColor === color.value}
                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                  inkColor === color.value
                    ? 'border-slate-900 scale-110 ring-2 ring-emerald-600/30'
                    : 'border-slate-300 hover:scale-105'
                }`}
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>

          {/* Stroke width selector */}
          <div className="hidden sm:flex items-center bg-slate-100 rounded-md p-0.5">
            {STROKE_WIDTHS.map((sw) => (
              <button
                key={sw.label}
                type="button"
                onClick={() => setStrokeWidth(sw.value)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  strokeWidth === sw.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {sw.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {canCopyPrevious && onCopyPrevious && (
            <button
              type="button"
              onClick={onCopyPrevious}
              className="px-2.5 py-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Salin paraf atas
            </button>
          )}
          <button
            type="button"
            onClick={handleUndo}
            disabled={strokes.length === 0}
            title="Urungkan garis terakhir"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Urungkan</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={strokes.length === 0}
            title="Hapus semua tanda tangan"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus</span>
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            title="Perbesar area tanda tangan"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Perbesar</span>
          </button>
        </div>
      </div>

      <CanvasSurface
        strokes={strokes}
        inkColor={inkColor}
        strokeWidth={strokeWidth}
        onCommitStroke={commitStroke}
        heightClass="h-32"
        placeholderText="Goreskan tanda tangan di sini (bisa beberapa garis)"
      />

      {/* Expanded Signing Modal for comfortable multi-stroke signature */}
      {isExpanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Area Tanda Tangan Paraf Baris ${rowIndex + 1}`}
        >
          <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Tanda Tangan Paraf — Baris {String(rowIndex + 1).padStart(2, '0')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tulis paraf dengan satu atau beberapa garis. Hasil langsung tampil pada pratinjau dokumen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Tutup jendela tanda tangan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-600">Tinta:</span>
                  {INK_COLORS.map((color) => (
                    <button
                      key={color.value}
                      type="button"
                      onClick={() => setInkColor(color.value)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        inkColor === color.value
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {color.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 bg-slate-100 rounded-md p-1">
                  {STROKE_WIDTHS.map((sw) => (
                    <button
                      key={sw.label}
                      type="button"
                      onClick={() => setStrokeWidth(sw.value)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        strokeWidth === sw.value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={strokes.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 rounded-md border border-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Urungkan Garis</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={strokes.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40 rounded-md border border-rose-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Semua</span>
                </button>
              </div>
            </div>

            <CanvasSurface
              strokes={strokes}
              inkColor={inkColor}
              strokeWidth={strokeWidth}
              onCommitStroke={commitStroke}
              heightClass="h-64"
              placeholderText="Goreskan paraf tanda tangan Anda di sini (mendukung beberapa garis)"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-500 tabular-nums">
                Total goresan: {strokes.length} garis
              </span>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Selesai & Simpan Paraf
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
