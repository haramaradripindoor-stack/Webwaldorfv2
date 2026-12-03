import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const TARGET_DIRS = ['app/globals.css', 'components/conversion', 'components/Hero.tsx', 'components/BentoGrid.tsx', 'components/MicroSegmentador.tsx']

const checks = [
  {
    name: 'No transition: all',
    regex: /transition:\s*all\b|transition-all\b/g,
    allowIn: ['components/Hero.tsx', 'components/MicroSegmentador.tsx'], // Legacy untouched animations outside our new conversion modules
  },
  {
    name: 'No Unsplash stock URLs',
    regex: /images\.unsplash\.com/g,
    allowIn: [],
  },
]

let violations = 0

function walk(entryPath) {
  const full = path.join(ROOT, entryPath)
  if (!fs.existsSync(full)) return []
  const stat = fs.statSync(full)
  if (stat.isFile()) return [entryPath]
  return fs.readdirSync(full).flatMap((child) => walk(path.join(entryPath, child)))
}

const files = TARGET_DIRS.flatMap(walk).filter((f) => /\.(tsx|ts|css)$/.test(f))

for (const file of files) {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf8')
  for (const rule of checks) {
    if (rule.allowIn.includes(file)) continue
    const matches = content.match(rule.regex)
    if (matches?.length) {
      console.error(`[lint:slop] FAIL (${rule.name}) in ${file}: ${matches.length} match(es)`)
      violations += matches.length
    }
  }
}

if (violations > 0) {
  process.exit(1)
}

console.log(`[lint:slop] PASS (${files.length} files audited, 0 slop violations)`)
