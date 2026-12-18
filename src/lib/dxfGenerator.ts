import { ShapePattern } from "@/types";

/**
 * Generates a valid, clean ASCII DXF file on the client so users can
 * test real instant DXF downloads in the Customer Panel.
 */
export function downloadSampleDxf(filename: string, pattern: ShapePattern = "geometric") {
  const lines: string[] = [
    "0",
    "SECTION",
    "2",
    "HEADER",
    "9",
    "$ACADVER",
    "1",
    "AC1015",
    "0",
    "ENDSEC",
    "0",
    "SECTION",
    "2",
    "ENTITIES",
  ];

  const addCircle = (cx: number, cy: number, r: number) => {
    lines.push("0", "CIRCLE", "8", "CUT_OUTER", "10", String(cx), "20", String(cy), "30", "0", "40", String(r));
  };

  const addLine = (x1: number, y1: number, x2: number, y2: number) => {
    lines.push(
      "0",
      "LINE",
      "8",
      "CUT_INNER",
      "10",
      String(x1),
      "20",
      String(y1),
      "30",
      "0",
      "11",
      String(x2),
      "21",
      String(y2),
      "31",
      "0"
    );
  };

  // Outer frame
  addLine(0, 0, 500, 0);
  addLine(500, 0, 500, 500);
  addLine(500, 500, 0, 500);
  addLine(0, 500, 0, 0);

  if (pattern === "mandala" || pattern === "clock") {
    for (let r = 40; r <= 200; r += 40) {
      addCircle(250, 250, r);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      addLine(
        250 + Math.cos(a) * 40,
        250 + Math.sin(a) * 40,
        250 + Math.cos(a) * 200,
        250 + Math.sin(a) * 200
      );
    }
  } else {
    // Parametric geometric lattice
    for (let i = 50; i <= 450; i += 100) {
      addLine(i, 50, 450, 500 - i);
      addLine(50, i, i, 450);
    }
    addCircle(250, 250, 120);
  }

  lines.push("0", "ENDSEC", "0", "EOF");

  const blob = new Blob([lines.join("\n")], { type: "application/dxf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".dxf") ? filename : `${filename}.dxf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
