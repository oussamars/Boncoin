import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * French typography in user-facing text: a no-break space (U+00A0) before ":" and inside « », a narrow no-break space
 * (U+202F) before ; ! ?. A regular space there lets the punctuation wrap onto its own line.
 * Scans string literals and JSX text; regexes and model-facing files are excluded, as is code between < and >.
 */
const EXCLUDED = /src\/generated\/|src\/lib\/search\/|src\/lib\/assistant\/(understand|gemini|tools)\.ts$/;
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));

const BAD = /[A-Za-zÀ-ÿ0-9»%)\]…] [:;!?](?=[\s"'`<{]|$)|« (?=\S)|(?<=\S) »/;

function offenders(path: string): string[] {
  const src = readFileSync(path, "utf8");
  const out: string[] = [];
  const literal = /"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]*[A-Za-zÀ-ÿ][^<>{}\n]*)</g;
  for (const m of src.matchAll(literal)) {
    const body = m[1] ?? m[2] ?? (path.endsWith(".tsx") ? m[3] : undefined);
    if (!body || !/[A-Za-zÀ-ÿ]{3,}/.test(body)) continue;
    if (m[3] !== undefined && /=|&&|\|\|/.test(body)) continue; // code between > and <
    const parts = m[2] !== undefined ? body.split(/\$\{[^}]*\}/) : [body];
    if (m[2] !== undefined && (body.match(/\$\{/g) ?? []).length !== (body.match(/\$\{[^}]*\}/g) ?? []).length) continue; // nested template
    if (m[1] !== undefined && body.includes("${")) continue;
    if (parts.some((p) => BAD.test(p))) out.push(`${path}:${src.slice(0, m.index).split("\n").length}: ${body.trim().slice(0, 80)}`);
  }
  return out;
}

describe("French typography", () => {
  it("no regular space before : ; ! ? or inside « » in user-facing text", () => {
    const found = files("src").filter((f) => !EXCLUDED.test(f)).flatMap(offenders);
    expect(found).toEqual([]);
  });
});
