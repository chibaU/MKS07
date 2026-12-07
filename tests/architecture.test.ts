import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve("src");
const files: string[] = [];
function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.tsx?$/.test(entry.name)) files.push(file);
  }
}
walk(root);
function resolveImport(from: string, specifier: string) {
  for (const suffix of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    const candidate = path.resolve(path.dirname(from), specifier + suffix);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}
function isPure(file: string) {
  const relative = path.relative(root, file).replaceAll(path.sep, "/");
  return (relative.startsWith("shared/") && !path.basename(file).startsWith("use")) ||
    /^features\/[^/]+\/lib\/.*\.ts$/.test(relative) ||
    relative === "data/invoices/numbering.ts" ||
    /^print\/(engine|behavior|types|paginate|weigher|repeatedProductsSummary)\.ts$/.test(relative);
}

function area(file: string) {
  return path.relative(root, file).split(path.sep)[0];
}

test("حدود الاستيراد المعمارية", () => {
  assert.equal(fs.existsSync(path.join(root, "components")), false);
  assert.equal(fs.existsSync(path.join(root, "services")), false);
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    const imports = ts.preProcessFile(source, true, true).importedFiles;
    const from = area(file);
    const ownFeature = from === "features" ? path.relative(path.join(root, "features"), file).split(path.sep)[0] : "";
    for (const imported of imports) {
      if (!imported.fileName.startsWith(".")) continue;
      const target = resolveImport(file, imported.fileName);
      assert.ok(target, `تعذر حل ${imported.fileName} من ${file}`);
      const relative = path.relative(root, target);
      const to = relative.split(path.sep)[0];
      const targetFeature = to === "features" ? relative.split(path.sep)[1] : "";
      const allowed = from === "shared" ? to === "shared"
        : from === "data" ? ["shared", "data"].includes(to)
        : from === "print" ? ["shared", "data", "print"].includes(to)
        : from === "features" ? ["shared", "data", "print"].includes(to) || (to === "features" && ownFeature === targetFeature)
        : from === "app" ? ["app", "features", "data", "print", "shared"].includes(to)
        : path.relative(root, file) === "main.tsx" ? ["app", "print"].includes(to) || relative === "index.css"
        : true;
      assert.ok(allowed, `${path.relative(root, file)} لا يجوز أن يستورد ${relative}`);
    }
    if (!isPure(file)) continue;
    assert.doesNotMatch(source, /from\s+["'](?:react|@tauri-apps\/)/, file);
    assert.doesNotMatch(source, /from\s+["'][^"']+\.tsx["']/, file);
    for (const imported of imports) if (imported.fileName.startsWith(".")) assert.match(imported.fileName, /\.ts$/, `${file}: ${imported.fileName}`);
  }
});
