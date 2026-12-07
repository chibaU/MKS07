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
    for (const imported of imports) {
      if (!imported.fileName.startsWith(".")) continue;
      const target = path.resolve(path.dirname(file), imported.fileName);
      const relative = path.relative(root, target);
      const to = relative.split(path.sep)[0];
      if (from === "shared") assert.notEqual(to, "data", file);
      if (from === "data") assert.ok(to === "shared" || to === "data" || relative.startsWith(".."), file);
      if (from === "print") assert.ok(["shared", "data", "print"].includes(to) || relative.startsWith(".."), file);
      if (from === "features" && to === "features") {
        const own = path.relative(path.join(root, "features"), file).split(path.sep)[0];
        const other = relative.split(path.sep)[1];
        assert.equal(other, own, file);
      }
    }
  }
});
