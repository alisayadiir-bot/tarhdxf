import React from "react";
import { ShapePattern } from "@/types";

export default function DxfSvgThumb({ pattern }: { pattern: ShapePattern }) {
  return (
    <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#070a10] laser-grid-bg">
      {/* Animated laser scan line */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-cyan-400/10 to-transparent laser-scanline" />

      <svg
        viewBox="0 0 200 200"
        className="h-32 w-32 drop-shadow-[0_0_14px_rgba(245,158,11,0.35)] transition-transform duration-500 group-hover:scale-110"
        fill="none"
        stroke="currentColor"
      >
        {/* Outer plate frame */}
        <rect
          x="18"
          y="18"
          width="164"
          height="164"
          rx="10"
          className="text-amber-400/70"
          strokeWidth="2.5"
        />

        {pattern === "mandala" && (
          <g className="text-amber-300" strokeWidth="1.8">
            <circle cx="100" cy="100" r="22" />
            <circle cx="100" cy="100" r="46" strokeDasharray="6 4" />
            <circle cx="100" cy="100" r="68" />
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i * Math.PI) / 4;
              const x = 100 + Math.cos(a) * 54;
              const y = 100 + Math.sin(a) * 54;
              return <circle key={i} cx={x} cy={y} r="10" className="text-cyan-300" />;
            })}
          </g>
        )}

        {pattern === "islamic" && (
          <g className="text-amber-300" strokeWidth="2">
            <polygon points="100,32 118,82 168,100 118,118 100,168 82,118 32,100 82,82" />
            <polygon
              points="52,52 100,66 148,52 134,100 148,148 100,134 52,148 66,100"
              className="text-cyan-300/80"
            />
            <circle cx="100" cy="100" r="14" />
          </g>
        )}

        {pattern === "gate" && (
          <g className="text-cyan-300" strokeWidth="3">
            {[-48, -32, -16, 0, 16, 32, 48].map((dx, idx) => (
              <line
                key={dx}
                x1={100 + dx}
                y1={36 + Math.abs(idx - 3) * 6}
                x2={100 + dx}
                y2={164 - Math.abs(idx - 3) * 6}
              />
            ))}
          </g>
        )}

        {pattern === "mountain" && (
          <g className="text-amber-300" strokeWidth="2.5">
            <circle cx="136" cy="62" r="16" className="text-amber-400" />
            <polyline points="32,148 76,72 108,118 134,88 168,148" className="text-cyan-300" />
            <line x1="32" y1="148" x2="168" y2="148" />
          </g>
        )}

        {pattern === "clock" && (
          <g className="text-cyan-300" strokeWidth="2">
            <circle cx="100" cy="100" r="64" className="text-amber-400" />
            <circle cx="100" cy="100" r="10" />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i * Math.PI) / 6;
              return (
                <line
                  key={i}
                  x1={100 + Math.cos(a) * 38}
                  y1={100 + Math.sin(a) * 38}
                  x2={100 + Math.cos(a) * 58}
                  y2={100 + Math.sin(a) * 58}
                />
              );
            })}
          </g>
        )}

        {pattern === "geometric" && (
          <g className="text-cyan-300" strokeWidth="2">
            <polygon points="100,36 156,68 156,132 100,164 44,132 44,68" />
            <polygon points="100,56 138,78 138,122 100,144 62,122 62,78" className="text-amber-300" />
            <line x1="44" y1="68" x2="156" y2="132" />
            <line x1="156" y1="68" x2="44" y2="132" />
          </g>
        )}
      </svg>
    </div>
  );
}
