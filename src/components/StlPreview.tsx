"use client";

import { useEffect, useRef, useState } from "react";
import { Box, RotateCcw } from "lucide-react";
import { safeContentUrl } from "./RichContent";

type Point = [number, number, number];
type Triangle = [Point, Point, Point];

function parseStl(buffer: ArrayBuffer): Triangle[] {
  const view = new DataView(buffer);
  const count = buffer.byteLength >= 84 ? view.getUint32(80, true) : 0;
  const triangles: Triangle[] = [];
  if (count > 0 && count <= 50000 && 84 + count * 50 === buffer.byteLength) {
    for (let i = 0; i < count; i++) {
      const offset = 84 + i * 50 + 12;
      const point = (n: number): Point => [0, 1, 2].map((axis) => view.getFloat32(offset + n * 12 + axis * 4, true)) as Point;
      triangles.push([point(0), point(1), point(2)]);
    }
  } else {
    const text = new TextDecoder().decode(buffer);
    const matches = text.matchAll(/vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g);
    const points: Point[] = [];
    for (const match of matches) {
      points.push([Number(match[1]), Number(match[2]), Number(match[3])]);
      if (points.length === 3) { triangles.push(points as Triangle); points.length = 0; }
      if (triangles.length > 50000) throw new Error("مدل نمایشی بیش از حد سنگین است.");
    }
  }
  if (!triangles.length || triangles.some((tri) => tri.some((p) => p.some((n) => !Number.isFinite(n))))) throw new Error("فایل پیش‌نمایش معتبر نیست.");
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const tri of triangles) for (const p of tri) for (let a = 0; a < 3; a++) {
    min[a] = Math.min(min[a], p[a]); max[a] = Math.max(max[a], p[a]);
  }
  const size = Math.max(...max.map((v, i) => v - min[i]));
  if (!Number.isFinite(size) || size <= 0) throw new Error("ابعاد مدل معتبر نیست.");
  return triangles.map((tri) => tri.map((p) => p.map((v, i) => (v - (min[i] + max[i]) / 2) / size) as Point) as Triangle);
}

export default function StlPreview({ url, wood = false }: { url: string; wood?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [mesh, setMesh] = useState<Triangle[]>([]);
  const [angle, setAngle] = useState(wood ? [1.32, -0.32] : [0.8, -0.5]);
  const [status, setStatus] = useState("در حال بارگذاری پیش‌نمایش");
  useEffect(() => {
    const controller = new AbortController();
    setMesh([]); setStatus("در حال بارگذاری پیش‌نمایش");
    const safe = safeContentUrl(url);
    if (!safe) { setStatus("نشانی پیش‌نمایش معتبر نیست."); return; }
    void (async () => {
      try {
        const res = await fetch(safe, { signal: controller.signal });
        if (!res.ok || Number(res.headers.get("content-length") || 0) > 12000000) throw new Error();
        const buffer = await res.arrayBuffer();
        if (buffer.byteLength > 12000000) throw new Error();
        const parsed = parseStl(buffer);
        if (!controller.signal.aborted) { setMesh(parsed); setStatus(""); }
      } catch { if (!controller.signal.aborted) setStatus("پیش‌نمایش سه‌بعدی بارگذاری نشد."); }
    })();
    return () => controller.abort();
  }, [url]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || !mesh.length) return;
    const draw = () => {
      const rect = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.max(1, Math.round(rect.width * dpr)); el.height = Math.max(1, Math.round(rect.height * dpr));
      const ctx = el.getContext("2d"); if (!ctx) return;
      const w = el.width, h = el.height, scale = Math.min(w, h) * 0.67;
      const [ax, ay] = angle;
      const rotate = ([x, y, z]: Point): Point => {
        const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
        return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
      };
      const faces = mesh.map((tri) => tri.map(rotate) as Triangle).sort((a, b) => a.reduce((s, p) => s + p[2], 0) - b.reduce((s, p) => s + p[2], 0));
      for (const [a, b, c] of faces) {
        const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
        const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
        const light = Math.abs((nx * 0.3 - ny * 0.45 + nz * 0.8) / (Math.hypot(nx, ny, nz) || 1));
        ctx.fillStyle = wood ? "hsl(26 49% " + (21 + light * 43) + "%)" : `hsl(194 56% ${32 + light * 38}%)`;
        ctx.beginPath(); ctx.moveTo(w / 2 + a[0] * scale, h / 2 + a[1] * scale);
        ctx.lineTo(w / 2 + b[0] * scale, h / 2 + b[1] * scale); ctx.lineTo(w / 2 + c[0] * scale, h / 2 + c[1] * scale); ctx.closePath(); ctx.fill();
      }
    };
    const observer = new ResizeObserver(draw); observer.observe(el); draw();
    return () => observer.disconnect();
  }, [mesh, angle, wood]);
  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-cyan-50">
    <div className="flex items-center justify-between px-4 pt-3 text-xs font-bold text-slate-700"><span className="flex items-center gap-2"><Box size={16} /> پیش‌نمایش سه‌بعدی</span>
      <button type="button" onClick={() => setAngle(wood ? [1.32, -0.32] : [0.8, -0.5])} aria-label="بازنشانی زاویه" className="rounded-lg bg-white p-2"><RotateCcw size={15} /></button></div>
    {status && <p role="status" className="p-6 text-center text-sm">{status}</p>}
    <canvas ref={canvas} tabIndex={0} aria-label="مدل سه‌بعدی، با کلیدهای جهت یا کشیدن بچرخانید"
      className={mesh.length ? "h-72 w-full touch-none cursor-grab" : "hidden"}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (!drag.current) return; const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y; drag.current = { x: e.clientX, y: e.clientY }; setAngle(([x, y]) => [x + dy * 0.01, y + dx * 0.01]); }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onKeyDown={(e) => { if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return; e.preventDefault(); setAngle(([x, y]) => [x + (e.key === "ArrowUp" ? -0.1 : e.key === "ArrowDown" ? 0.1 : 0), y + (e.key === "ArrowLeft" ? -0.1 : e.key === "ArrowRight" ? 0.1 : 0)]); }} />
    {mesh.length > 0 && <p className="px-4 pb-3 text-center text-xs text-slate-600">برای چرخاندن، مدل را بکشید.</p>}
  </section>;
}
