import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const scratch = mkdtempSync(path.join(tmpdir(), "vecinos-verify-"));
const results = [];
const labels = [
  "Tipos estrictos, lint y reglas",
  "Build y descarga inicial",
  "Regresiones del prototipo",
  "Ocho jugadores y revancha",
  "Latencia y reconexión",
  "Balance de 200 partidas",
  "Sabotajes y contramedidas",
  "Voz y boca remota",
  "Editor y galería",
  "Render y memoria",
  "Contenido alcanzable",
];

function runNode(args) {
  const proc = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (proc.error) throw proc.error;
  if (proc.status !== 0) throw Error(`Falló ${args.slice(1).join(" ")} (salida ${proc.status ?? proc.signal})`);
}

function script(name) {
  const npm = process.env.npm_execpath;
  if (!npm) throw Error("Ejecutá npm run verify desde la raíz.");
  runNode([npm, "run", name]);
}

function* files(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* files(target);
    else if (entry.isFile()) yield target;
  }
}

function suite(number, target) {
  const report = path.join(scratch, `G${number}.json`);
  runNode(["node_modules/vitest/vitest.mjs", "run", target, "--reporter=default",
    "--reporter=json", `--outputFile.json=${report}`]);
  const data = JSON.parse(readFileSync(report, "utf8"));
  if (!data.success || !data.numTotalTests || data.numPassedTests !== data.numTotalTests) {
    throw Error(`${data.numPassedTests}/${data.numTotalTests} pruebas aprobadas; hay pruebas ausentes o sin aprobar.`);
  }
  return `${data.numPassedTests} pruebas aprobadas`;
}

function checkStrict(configPath) {
  const parsed = ts.getParsedCommandLineOfConfigFile(configPath, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(diag) {
      throw Error(ts.flattenDiagnosticMessageText(diag.messageText, " "));
    },
  });
  if (!parsed?.options.strict) throw Error(`${configPath} requiere strict: true`);
  for (const option of ["strictNullChecks", "strictFunctionTypes", "noImplicitAny",
    "strictBindCallApply", "strictPropertyInitialization", "noImplicitThis",
    "useUnknownInCatchVariables", "alwaysStrict"]) {
    if (parsed.options[option] === false) throw Error(`${configPath} desactiva ${option}`);
  }
}

function gate(number) {
  if (number === 1) {
    checkStrict("tsconfig.json");
    script("typecheck");
    script("lint");
    return suite(number, "tests/rules");
  }
  if (number === 2) {
    for (const target of ["apps/client/dist", "apps/server/dist", "packages/shared/dist"]) {
      rmSync(path.join(root, target), { recursive: true, force: true });
    }
    script("build");
    const dist = path.join(root, "apps/client/dist");
    if (!statSync(path.join(dist, "index.html")).size) throw Error("Falta el HTML de producción.");
    const assets = [...files(dist)].filter(file => !file.endsWith(".map"));
    const sizes = assets.map(file => gzipSync(readFileSync(file)).length);
    const bytes = sizes.reduce((total, size) => total + size, 0);
    if (bytes >= 15_000_000) throw Error(`${bytes} B comprimidos exceden el presupuesto (< 15 MB).`);
    const menu=suite(number,"tests/m7/menu.test.ts");
    return `${bytes} B gzip en ${assets.length} archivos de producción, menú: ${menu}`;
  }
  const target = `tests/gates/G${number}.test.ts`;
  if (!ts.sys.fileExists(target)) throw Error(`Falta ${target}`);
  return suite(number, target);
}

try {
  for (const [index, label] of labels.entries()) {
    const number = index + 1;
    console.log(`\n[G${number}] ${label}`);
    try {
      results.push({ number, status: "PASS", measurement: gate(number) });
    } catch (error) {
      const measurement = error instanceof Error ? error.message : String(error);
      console.error(measurement);
      results.push({ number, status: "FAIL", measurement });
    }
  }
} finally {
  rmSync(scratch, { force: true, recursive: true });
}
console.log("\nGate | Estado | Medición");
for (const { number, status, measurement } of results) {
  console.log(`G${number}: ${status} | ${measurement}`);
}
process.exitCode = results.some(result => result.status === "FAIL") ? 1 : 0;

