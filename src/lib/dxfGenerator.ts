import { ShapePattern } from "@/types";

/**
 * Generates a valid, clean ASCII DXF (AC1015, millimeters) string for a given
 * pattern so all 6 free sample downloads have distinct Cut-Ready geometry.
 */
export function generateSampleDxfString(pattern: ShapePattern = "geometric"): string {
  const lines: string[] = [
    "0",
    "SECTION",
    "2",
    "HEADER",
    "9",
    "$ACADVER",
    "1",
    "AC1015",
    "9",
    "$INSUNITS",
    "70",
    "4",
    "0",
    "ENDSEC",
    "0",
    "SECTION",
    "2",
    "ENTITIES",
  ];

  const r2 = (n: number) => Number(n.toFixed(2));

  const addCircle = (cx: number, cy: number, r: number, layer = "CUT_INNER") => {
    lines.push(
      "0",
      "CIRCLE",
      "8",
      layer,
      "10",
      String(r2(cx)),
      "20",
      String(r2(cy)),
      "30",
      "0",
      "40",
      String(r2(r))
    );
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number, layer = "CUT_INNER") => {
    lines.push(
      "0",
      "LINE",
      "8",
      layer,
      "10",
      String(r2(x1)),
      "20",
      String(r2(y1)),
      "30",
      "0",
      "11",
      String(r2(x2)),
      "21",
      String(r2(y2)),
      "31",
      "0"
    );
  };

  const addClosedPolyline = (points: Array<[number, number]>, layer = "CUT_INNER") => {
    lines.push(
      "0",
      "LWPOLYLINE",
      "8",
      layer,
      "90",
      String(points.length),
      "70",
      "1"
    );
    for (const [x, y] of points) {
      lines.push("10", String(r2(x)), "20", String(r2(y)));
    }
  };

  // Closed outer frame (500 x 500 mm)
  addClosedPolyline(
    [
      [0, 0],
      [500, 0],
      [500, 500],
      [0, 500],
    ],
    "CUT_OUTER"
  );

  if (pattern === "mandala") {
    // Concentric rings + 12 radial spokes + 8 outer petal circles
    addCircle(250, 250, 55);
    addCircle(250, 250, 115);
    addCircle(250, 250, 170);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      addLine(
        250 + Math.cos(a) * 55,
        250 + Math.sin(a) * 55,
        250 + Math.cos(a) * 170,
        250 + Math.sin(a) * 170
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      addCircle(250 + Math.cos(a) * 135, 250 + Math.sin(a) * 135, 25);
    }
  } else if (pattern === "clock") {
    // Wall clock dial: outer ring, center arbor hole, 12 hour ticks
    addCircle(250, 250, 195);
    addCircle(250, 250, 14);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const innerR = i % 3 === 0 ? 140 : 158;
      addLine(
        250 + Math.cos(a) * innerR,
        250 + Math.sin(a) * innerR,
        250 + Math.cos(a) * 182,
        250 + Math.sin(a) * 182
      );
    }
  } else if (pattern === "islamic") {
    // 8-point Shamsa star (two overlapping squares rotated 45 deg) + inner medallion
    const starA: Array<[number, number]> = [];
    const starB: Array<[number, number]> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rOuter = i % 2 === 0 ? 185 : 95;
      const rInner = i % 2 === 0 ? 95 : 185;
      starA.push([250 + Math.cos(a) * rOuter, 250 + Math.sin(a) * rOuter]);
      starB.push([250 + Math.cos(a) * rInner, 250 + Math.sin(a) * rInner]);
    }
    addClosedPolyline(starA);
    addClosedPolyline(starB);
    addCircle(250, 250, 38);
  } else if (pattern === "gate") {
    // Decorative gate panel with symmetric vertical bars and arched ends
    const offsets = [-160, -106, -53, 0, 53, 106, 160];
    offsets.forEach((dx, idx) => {
      const inset = Math.abs(idx - 3) * 18;
      const x = 250 + dx;
      addClosedPolyline([
        [x - 12, 48 + inset],
        [x + 12, 48 + inset],
        [x + 12, 452 - inset],
        [x - 12, 452 - inset],
      ]);
    });
  } else if (pattern === "mountain") {
    // Minimalist mountain ridge + sun disc + horizon base
    addCircle(355, 365, 42);
    addClosedPolyline([
      [45, 110],
      [155, 320],
      [245, 195],
      [325, 290],
      [455, 110],
    ]);
    addLine(45, 85, 455, 85);
  } else {
    // Geometric nested hexagons with diagonal accents
    const hex = (radius: number): Array<[number, number]> =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        return [250 + Math.cos(a) * radius, 250 + Math.sin(a) * radius];
      });
    addClosedPolyline(hex(180));
    addClosedPolyline(hex(125));
    addClosedPolyline(hex(65));
    const outer = hex(180);
    for (let i = 0; i < 3; i++) {
      addLine(outer[i][0], outer[i][1], outer[i + 3][0], outer[i + 3][1]);
    }
  }

  lines.push("0", "ENDSEC", "0", "EOF");
  return lines.join("\n");
}

/**
 * Generates a valid, clean ASCII DXF file on the client so users can
 * test real instant DXF downloads in the Customer Panel and Free Hub.
 */
export function downloadSampleDxf(filename: string, pattern: ShapePattern = "geometric") {
  const blob = new Blob([generateSampleDxfString(pattern)], { type: "application/dxf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".dxf") ? filename : `${filename}.dxf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
