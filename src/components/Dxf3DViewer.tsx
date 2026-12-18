"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MaterialPreset, ShapePattern } from "@/types";
import { RotateCw, RotateCcw, Layers, Sparkles } from "lucide-react";

interface Dxf3DViewerProps {
  pattern: ShapePattern;
  initialMaterial?: MaterialPreset;
  heightClass?: string;
  showControls?: boolean;
}

const MATERIAL_CONFIG: Record<
  MaterialPreset,
  {
    label: string;
    swatch: string;
    color: number;
    metalness: number;
    roughness: number;
    emissive?: number;
    emissiveIntensity?: number;
    edgeColor: number;
  }
> = {
  steel: {
    label: "استیل برس‌خورده",
    swatch: "from-slate-200 to-slate-500",
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.24,
    edgeColor: 0x38bdf8,
  },
  blackIron: {
    label: "آهن مشکی مات",
    swatch: "from-zinc-700 to-zinc-950",
    color: 0x1e222b,
    metalness: 0.65,
    roughness: 0.45,
    edgeColor: 0xf59e0b,
  },
  brass: {
    label: "برنج طلایی",
    swatch: "from-amber-300 to-amber-600",
    color: 0xd99b26,
    metalness: 0.92,
    roughness: 0.22,
    edgeColor: 0xfef08a,
  },
  walnut: {
    label: "چوب گردو",
    swatch: "from-amber-800 to-stone-900",
    color: 0x6b3e26,
    metalness: 0.08,
    roughness: 0.72,
    edgeColor: 0xf59e0b,
  },
  neonAcrylic: {
    label: "پلکسی نئون",
    swatch: "from-cyan-400 to-blue-600",
    color: 0x06b6d4,
    metalness: 0.25,
    roughness: 0.12,
    emissive: 0x0891b2,
    emissiveIntensity: 0.45,
    edgeColor: 0x67e8f9,
  },
};

function createPatternShape(pattern: ShapePattern): THREE.Shape {
  const shape = new THREE.Shape();
  const w = 2.6;
  const h = 2.6;

  // Outer rectangular plate with rounded corners
  const r = 0.14;
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);

  const addCircleHole = (cx: number, cy: number, rad: number) => {
    const hole = new THREE.Path();
    hole.absarc(cx, cy, rad, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  };

  const addPolygonHole = (pts: [number, number][]) => {
    const hole = new THREE.Path();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    });
    hole.closePath();
    shape.holes.push(hole);
  };

  if (pattern === "mandala") {
    addCircleHole(0, 0, 0.42);
    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 8 : 12;
      const dist = ring === 0 ? 1.05 : 1.85;
      const rad = ring === 0 ? 0.24 : 0.22;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        addCircleHole(Math.cos(a) * dist, Math.sin(a) * dist, rad);
      }
    }
  } else if (pattern === "islamic") {
    // 8-point star center + corner rosettes
    const starPts: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rad = i % 2 === 0 ? 1.15 : 0.55;
      starPts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    addPolygonHole(starPts);

    const offsets: [number, number][] = [
      [-1.7, -1.7],
      [1.7, -1.7],
      [1.7, 1.7],
      [-1.7, 1.7],
      [0, 1.85],
      [0, -1.85],
      [1.85, 0],
      [-1.85, 0],
    ];
    offsets.forEach(([ox, oy]) => {
      const d = 0.42;
      addPolygonHole([
        [ox, oy + d],
        [ox + d, oy],
        [ox, oy - d],
        [ox - d, oy],
      ]);
    });
  } else if (pattern === "gate") {
    // Vertical parametric louver slots
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.48;
      const slotH = 1.9 - Math.abs(i) * 0.16;
      const sw = 0.13;
      addPolygonHole([
        [x - sw, -slotH],
        [x + sw, -slotH],
        [x + sw, slotH],
        [x - sw, slotH],
      ]);
    }
  } else if (pattern === "mountain") {
    // Sun circle + two mountain valley cutouts
    addCircleHole(1.15, 1.25, 0.42);
    addPolygonHole([
      [-2.1, -1.6],
      [-0.7, 0.85],
      [0.45, -0.65],
      [1.2, 0.35],
      [2.1, -1.6],
    ]);
    addPolygonHole([
      [-1.8, 1.6],
      [-0.4, 1.6],
      [-1.1, 0.75],
    ]);
  } else if (pattern === "clock") {
    addCircleHole(0, 0, 0.22);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r1 = 0.65;
      const r2 = 1.95;
      const da = 0.08;
      addPolygonHole([
        [Math.cos(a - da) * r1, Math.sin(a - da) * r1],
        [Math.cos(a - da) * r2, Math.sin(a - da) * r2],
        [Math.cos(a + da) * r2, Math.sin(a + da) * r2],
        [Math.cos(a + da) * r1, Math.sin(a + da) * r1],
      ]);
    }
  } else {
    // geometric voronoi-style grid
    const coords = [-1.5, 0, 1.5];
    coords.forEach((cx) => {
      coords.forEach((cy) => {
        const s = 0.48;
        addPolygonHole([
          [cx - s, cy - s * 0.7],
          [cx + s * 0.7, cy - s],
          [cx + s, cy + s * 0.7],
          [cx - s * 0.7, cy + s],
        ]);
      });
    });
  }

  return shape;
}

export default function Dxf3DViewer({
  pattern,
  initialMaterial = "brass",
  heightClass = "h-[400px]",
  showControls = true,
}: Dxf3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [material, setMaterial] = useState<MaterialPreset>(initialMaterial);
  const [thicknessMm, setThicknessMm] = useState<number>(4);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);

  const stateRef = useRef({
    autoRotate: true,
    rotX: 0.22,
    rotY: -0.35,
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    setMaterial(initialMaterial);
  }, [initialMaterial]);

  const sceneRefs = useRef<{
    mesh?: THREE.Mesh;
    edgeLines?: THREE.LineSegments;
    meshMat?: THREE.MeshStandardMaterial;
    edgesMat?: THREE.LineBasicMaterial;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 400;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.85;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.9);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x22d3ee, 4.0, 18);
    cyanRim.position.set(-5, 3, 4);
    scene.add(cyanRim);

    const amberRim = new THREE.PointLight(0xf59e0b, 3.6, 18);
    amberRim.position.set(5, -4, 3);
    scene.add(amberRim);

    const matCfg = MATERIAL_CONFIG[material];
    const meshMat = new THREE.MeshStandardMaterial({
      color: matCfg.color,
      metalness: matCfg.metalness,
      roughness: matCfg.roughness,
      emissive: matCfg.emissive ?? 0x000000,
      emissiveIntensity: matCfg.emissiveIntensity ?? 0,
    });

    const edgesMat = new THREE.LineBasicMaterial({
      color: matCfg.edgeColor,
      transparent: true,
      opacity: 0.35,
    });

    const plateMesh = new THREE.Mesh(new THREE.BufferGeometry(), meshMat);
    const edgeLines = new THREE.LineSegments(new THREE.BufferGeometry(), edgesMat);

    const group = new THREE.Group();
    group.add(plateMesh);
    group.add(edgeLines);
    scene.add(group);

    sceneRefs.current = { mesh: plateMesh, edgeLines, meshMat, edgesMat };

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (stateRef.current.autoRotate && !stateRef.current.isDragging) {
        stateRef.current.rotY += 0.0055;
      }
      group.rotation.x += (stateRef.current.rotX - group.rotation.x) * 0.1;
      group.rotation.y += (stateRef.current.rotY - group.rotation.y) * 0.1;
      renderer.render(scene, camera);
    };
    animate();

    const updateSize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      plateMesh.geometry.dispose();
      edgeLines.geometry.dispose();
      meshMat.dispose();
      edgesMat.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const { mesh, edgeLines } = sceneRefs.current;
    if (!mesh || !edgeLines) return;

    const shape = createPatternShape(pattern);
    const depth = Math.max(0.08, thicknessMm * 0.055);
    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 24,
    });
    extrudeGeo.center();
    const edgesGeo = new THREE.EdgesGeometry(extrudeGeo, 25);

    const oldMeshGeo = mesh.geometry;
    const oldEdgesGeo = edgeLines.geometry;
    mesh.geometry = extrudeGeo;
    edgeLines.geometry = edgesGeo;
    oldMeshGeo.dispose();
    oldEdgesGeo.dispose();
  }, [pattern, thicknessMm]);

  useEffect(() => {
    const { meshMat, edgesMat } = sceneRefs.current;
    if (!meshMat || !edgesMat) return;
    const matCfg = MATERIAL_CONFIG[material];
    meshMat.color.setHex(matCfg.color);
    meshMat.metalness = matCfg.metalness;
    meshMat.roughness = matCfg.roughness;
    meshMat.emissive.setHex(matCfg.emissive ?? 0x000000);
    meshMat.emissiveIntensity = matCfg.emissiveIntensity ?? 0;
    meshMat.needsUpdate = true;
    edgesMat.color.setHex(matCfg.edgeColor);
  }, [material]);

  const onPointerDown = (e: React.PointerEvent) => {
    stateRef.current.isDragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!stateRef.current.isDragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.rotY += dx * 0.01;
    stateRef.current.rotX = Math.max(
      -1.1,
      Math.min(1.1, stateRef.current.rotX + dy * 0.01)
    );
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };

  const onPointerUp = () => {
    stateRef.current.isDragging = false;
  };

  return (
    <div className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-[#0d121c] to-[#07090e] overflow-hidden shadow-2xl">
      {/* Subtle laser top glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

      {/* Top HUD badge */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-300 backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>نمای سه‌بعدی زنده</span>
          <span className="hidden sm:inline text-cyan-200/80">(بکشید و بچرخانید)</span>
        </span>
        <div className="flex items-center gap-1.5">
          <span className="font-[family-name:var(--font-mono)] rounded-full border border-white/10 bg-black/50 px-2.5 py-1 text-[11px] text-gray-200 backdrop-blur-md tabular-nums">
            {thicknessMm}mm • {MATERIAL_CONFIG[material].label}
          </span>
          <button
            type="button"
            onClick={() => {
              stateRef.current.rotX = 0.25;
              stateRef.current.rotY = -0.35;
            }}
            aria-label="بازنشانی زاویه"
            title="بازنشانی زاویه"
            className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/50 text-gray-300 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Three.js Canvas */}
      <div
        ref={mountRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className={`w-full ${heightClass} cursor-grab active:cursor-grabbing touch-none laser-grid-bg`}
      />

      {/* Interactive Controls */}
      {showControls && (
        <div className="border-t border-white/10 bg-[#090c12]/90 px-4 py-3 backdrop-blur-md space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">متریال برش:</span>
              <div className="flex items-center gap-1.5">
                {(Object.keys(MATERIAL_CONFIG) as MaterialPreset[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMaterial(key)}
                    title={MATERIAL_CONFIG[key].label}
                    aria-label={`متریال ${MATERIAL_CONFIG[key].label}`}
                    className={`h-7 w-7 rounded-full bg-gradient-to-br ${MATERIAL_CONFIG[key].swatch} transition-transform ${
                      material === key
                        ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-[#090c12] scale-110"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                autoRotate
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                  : "border-white/10 bg-white/5 text-gray-400 hover:text-white"
              }`}
            >
              <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? "animate-spin" : ""}`} style={{ animationDuration: "6s" }} />
              چرخش خودکار
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-xs text-gray-400 whitespace-nowrap">
              <Layers className="h-3.5 w-3.5 text-cyan-400" />
              ضخامت ورق:
            </span>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={thicknessMm}
              onChange={(e) => setThicknessMm(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <span className="font-[family-name:var(--font-mono)] text-xs text-amber-300 w-10 text-left">
              {thicknessMm}mm
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
