// scripts/audit-report.mjs
// Mengubah hasil `npm audit --json` menjadi laporan Markdown untuk bukti Dependency Audit.
//
// Pemakaian:
//   npm audit --json > audit.json
//   node scripts/audit-report.mjs audit.json --out=docs/testing/dependency-audit.md
//   node scripts/audit-report.mjs audit.json --fail-on=high    # exit 1 bila ada High/Critical
//
// Kolom "Tindak lanjut" dan "Status" sengaja dikosongkan: isi manual setelah dianalisis.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--")) ?? "audit.json";
const failOn = (args.find((a) => a.startsWith("--fail-on=")) ?? "").split(
  "=",
)[1];
const outPath = (args.find((a) => a.startsWith("--out=")) ?? "").split("=")[1];
const ORDER = ["critical", "high", "moderate", "low", "info"];

// PowerShell Windows 5.1 menyimpan hasil `>` sebagai UTF-16 (atau UTF-8 ber-BOM); tangani keduanya.
function readJson(path) {
  const buf = readFileSync(path);
  const text =
    buf[0] === 0xff && buf[1] === 0xfe
      ? buf.toString("utf16le")
      : buf.toString("utf8");
  return JSON.parse(text.replace(/^\uFEFF/, ""));
}

let data;
try {
  data = readJson(file);
} catch (e) {
  console.error(`Tidak bisa membaca ${file}: ${e.message}`);
  process.exit(2);
}
if (data.error) {
  console.error(
    `npm audit gagal: ${data.error.summary ?? JSON.stringify(data.error)}`,
  );
  process.exit(2);
}

const vulns = Object.values(data.vulnerabilities ?? {});
const meta = data.metadata?.vulnerabilities ?? {};
const deps = data.metadata?.dependencies ?? {};

const advisories = (v) =>
  v.via
    .filter((x) => typeof x === "object")
    .map((x) => (x.url ? `[${x.title}](${x.url})` : x.title))
    .join("<br>") ||
  "(terbawa dari dependensi lain: " +
    v.via.filter((x) => typeof x === "string").join(", ") +
    ")";

const fix = (v) => {
  const f = v.fixAvailable;
  if (f === true) return "Ya (npm audit fix)";
  if (!f) return "Belum ada";
  return `Ya, ${f.name}@${f.version}${f.isSemVerMajor ? " (MAJOR, uji ulang)" : ""}`;
};

const rows = vulns
  .sort(
    (a, b) =>
      ORDER.indexOf(a.severity) - ORDER.indexOf(b.severity) ||
      a.name.localeCompare(b.name),
  )
  .map(
    (v) =>
      `| ${v.name} | ${v.isDirect ? "Langsung" : "Transitif"} | ${v.severity} | ${advisories(v)} | \`${v.range}\` | ${fix(v)} | | |`,
  );

const out = [];
out.push(`# Laporan Dependency Audit`);
out.push("");
out.push(`Tanggal: ${new Date().toISOString().slice(0, 10)}  `);
out.push(`Alat: npm audit  `);
out.push(`Total dependensi dipindai: ${deps.total ?? "?"}`);
out.push("");
out.push(`## Ringkasan`);
out.push("");
out.push(`| Critical | High | Moderate | Low | Total |`);
out.push(`|---|---|---|---|---|`);
out.push(
  `| ${meta.critical ?? 0} | ${meta.high ?? 0} | ${meta.moderate ?? 0} | ${meta.low ?? 0} | ${meta.total ?? vulns.length} |`,
);
out.push("");
out.push(`## Temuan`);
out.push("");
if (rows.length === 0) {
  out.push("Tidak ada kerentanan yang ditemukan.");
} else {
  out.push(
    `| Paket | Jenis | Severity | Advisory | Rentang rentan | Perbaikan tersedia | Tindak lanjut | Status |`,
  );
  out.push(`|---|---|---|---|---|---|---|---|`);
  out.push(...rows);
}
out.push("");
out.push(
  `Kriteria lulus (SR-DEP01): tidak ada kerentanan High/Critical yang belum ditangani atau belum diterima secara terdokumentasi.`,
);
if (outPath) {
  mkdirSync(dirname(outPath), { recursive: true }); // buat folder bila belum ada
  writeFileSync(outPath, out.join("\n") + "\n", "utf8"); // UTF-8 tanpa BOM
  console.log(`Laporan ditulis ke ${outPath}`);
} else {
  console.log(out.join("\n"));
}

if (failOn) {
  const limit = ORDER.indexOf(failOn);
  const bad = vulns.filter((v) => ORDER.indexOf(v.severity) <= limit);
  if (bad.length) {
    console.error(
      `\nGAGAL: ${bad.length} paket dengan severity >= ${failOn}: ${bad.map((v) => v.name).join(", ")}`,
    );
    process.exit(1);
  }
}
