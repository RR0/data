import { describe, expect, test } from "vitest"
import { readFileSync } from "fs"
import path from "path"

/** What a web application's bundle cannot hold: Node's own modules, and the packages that use them at load time. */
const NODE_ONLY = [/^node:/, /^fs$/, /^path$/, /^glob$/, /^@javarome\/fileutil$/]

/** Every module `file` imports, its own (relative, as .ts) and the packages, and so on through its own ones. */
function reachable(file: string, seen = new Map<string, string[]>()): Map<string, string[]> {
  if (seen.has(file)) return seen
  const source = readFileSync(file, "utf8")
  // `import type` is erased by the compiler, and so is an import of types only: only what a value is taken from reaches the bundle.
  const imports = [...source.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gm)].map(match => match[1])
  seen.set(file, imports)
  for (const imported of imports) {
    if (imported.startsWith(".")) reachable(path.resolve(path.dirname(file), imported.replace(/\.js$/, ".ts")), seen)
  }
  return seen
}

describe("the browser entry", () => {

  test("reaches nothing a web application's bundle cannot hold", () => {
    const offending: string[] = []
    for (const [file, imports] of reachable(path.resolve(__dirname, "browser.ts"))) {
      for (const imported of imports) {
        if (NODE_ONLY.some(pattern => pattern.test(imported))) offending.push(`${path.relative(__dirname, file)} imports ${imported}`)
      }
    }
    expect(offending).toEqual([])
  })
})
