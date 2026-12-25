import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/visualBuilder.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { getVisualBuilder, getWidgetStyle, getChrome, hasPreviousBuilder, safeBuilderUrl } =
  await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));
const widget = { id: "one", type: "heading", slot: "home-top", enabled: true,
  styles: { desktop: { fontSize: 999, padding: -5 }, mobile: { fontSize: 16, align: "center" } } };
const config = getVisualBuilder({ visualBuilder: { version: 1, widgets: [widget],
  chrome: { mobile: { showPromo: false, headerBackground: "#123456" } } } });
assert.equal(getWidgetStyle(config.widgets[0], "desktop").fontSize, 64);
assert.equal(getWidgetStyle(config.widgets[0], "desktop").padding, 0);
assert.equal(getWidgetStyle(config.widgets[0], "mobile").fontSize, 16);
assert.equal(getChrome(config, "mobile").showPromo, false);
assert.equal(getChrome(config, "desktop").showPromo, true);
assert.equal(getChrome(config, "mobile").headerBackground, "#123456");
assert.equal(hasPreviousBuilder({ visualBuilderPrevious: config }), true);
assert.deepEqual(getVisualBuilder({ visualBuilderPrevious: config }, "visualBuilderPrevious"), config);
assert.equal(safeBuilderUrl("javascript:alert(1)"), "");
assert.equal(safeBuilderUrl("//example.com"), "");
assert.equal(safeBuilderUrl("/contact/"), "/contact/");
assert.equal(getVisualBuilder({ visualBuilder: { version: 1, widgets: [{ ...widget, type: "bad" }] } }).widgets.length, 0);
console.log("Visual builder checks passed.");
