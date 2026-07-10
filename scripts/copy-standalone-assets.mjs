// Cross-platform replacement for `cp -r`, used after `next build` because
// output: "standalone" (next.config.ts) doesn't automatically bundle public/
// or .next/static — Next.js's own docs call out copying both by hand as the
// required extra step for a self-hosted standalone build (see `start` script,
// which runs .next/standalone/server.js and needs those assets alongside it).
// Uses Node's built-in fs.promises.cp so no extra OS shell or dependency is needed.

import { cp } from 'node:fs/promises'

const copies = [
  ['.next/static', '.next/standalone/.next/static'],
  ['public', '.next/standalone/public'],
]

for (const [src, dest] of copies) {
  await cp(src, dest, { recursive: true })
  console.log(`Copied ${src} -> ${dest}`)
}
