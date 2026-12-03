// Hover only while the page is still. With the mouse parked and the page scrolling, every card that
// passes under the pointer gains and loses its hover, and each change redraws part of the screen.
// This build step adds "the page is not scrolling" to every `:hover` rule we write: the mark is
// `data-rolando` on <html>, set by src/lib/rolando.ts. New rules are covered on their own.
// `:where()` keeps the specificity, and click, focus and drag are untouched.
// Guarded by tests/unit/rolagem-leve.test.ts and tests/e2e/rolagem-leve.spec.ts.
const PARADO = ':not(:where(html[data-rolando] *))'
const HOVER = /(?<!\\):hover(?![\w-])/
// Trailing pseudo-element: the condition has to come before it.
const PSEUDO_FINAL = /(?:::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter))+$/

/** One selector (no top-level comma). `:not(:hover)` means "no mouse", which is how it stays while scrolling. */
export function hoverParado(/** @type {string} */ seletor) {
  if (!HOVER.test(seletor) || seletor.includes(PARADO)) return seletor
  if (seletor.includes(':not(:hover)')) return seletor.replaceAll(':not(:hover)', `:not(:hover${PARADO})`)
  const fim = PSEUDO_FINAL.exec(seletor)?.[0] ?? ''
  return seletor.slice(0, seletor.length - fim.length) + PARADO + fim
}

const plugin = () => ({
  postcssPlugin: 'hover-parado',
  OnceExit(/** @type {import('postcss').Root} */ raiz) {
    // Payload's own admin CSS stays as it ships.
    if (/[\\/]node_modules[\\/](?!@checkpoint)/.test(raiz.source?.input.file ?? '')) return
    raiz.walkRules(HOVER, (regra) => {
      regra.selectors = regra.selectors.map(hoverParado)
    })
  },
})
plugin.postcss = true
export default plugin
