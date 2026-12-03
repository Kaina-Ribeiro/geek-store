import fs from 'fs'
import path from 'path'

import { describe, expect, test } from 'vitest'

import { hoverParado } from '../../postcss-hover-parado.mjs'

// Scrolling must barely move the GPU. Reads the CSS itself, so it runs in CI without a browser;
// tests/e2e/rolagem-leve.spec.ts checks the same thing on the rendered pages.
const web = path.resolve(__dirname, '../..')
const files = [
  path.resolve(web, '../../packages/ui/src/styles.css'),
  ...fs
    .readdirSync(path.join(web, 'src/app'), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.css'))
    .map((f) => path.join(web, 'src/app', f)),
]
const css = files.map((f) => fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n')
const rules = [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }))

describe('rolagem leve', () => {
  test('lê o CSS da loja e do painel', () => {
    expect(files.length).toBeGreaterThanOrEqual(4)
    expect(rules.length).toBeGreaterThan(300)
  })

  // A blur is redone on every frame in which what is behind it moves. The rule that blurs has to
  // say how it floats (bars), or be a full-screen veil.
  test('só o que flutua tem desfoque', () => {
    const veils = ['.inv-scrim', '.pn-dialog::backdrop']
    const loose = rules
      .filter((r) => /backdrop-filter:\s*(?!none)/.test(r.body))
      .filter((r) => !/position:\s*(fixed|sticky)/.test(r.body) && !veils.includes(r.sel))
    expect(loose.map((r) => r.sel)).toEqual([])
  })

  test('nenhum fundo fixo pintado no elemento', () => {
    expect(rules.filter((r) => /background(-attachment)?:[^;]*\bfixed\b/.test(r.body)).map((r) => r.sel)).toEqual([])
  })

  test('animação sem fim só mexe em transform e opacity', () => {
    const endless = new Set(
      [...css.matchAll(/animation:\s*([^;}]+)/g)]
        .flatMap(([, v]) => v.split(/,(?![^(]*\))/))
        .filter((a) => /\binfinite\b/.test(a))
        .map((a) => a.trim().split(/\s+/)[0]),
    )
    const heavy = [...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)]
      .filter(([, name]) => endless.has(name))
      .filter(([, , steps]) =>
        [...steps.matchAll(/([\w-]+)\s*:/g)].some(([, p]) => !['transform', 'opacity'].includes(p)),
      )
    expect(endless.size).toBeGreaterThan(5)
    expect(heavy.map(([, name]) => name)).toEqual([])
  })

  test('toda regra :hover espera a página parar de rolar', () => {
    const still = ':not(:where(html[data-rolando] *))'
    expect(hoverParado('.card:hover .heart')).toBe(`.card:hover .heart${still}`)
    expect(hoverParado('.a:hover::before')).toBe(`.a:hover${still}::before`)
    expect(hoverParado('.a:not(:hover)')).toBe(`.a:not(:hover${still})`)
    expect(hoverParado('.card')).toBe('.card')
    expect(hoverParado(hoverParado('.card:hover'))).toBe(`.card:hover${still}`)
  })
})
