import { expect, test, type Page } from '@playwright/test'

// Scrolling must barely move the GPU: nothing that scrolls with the page is blurred, endless
// animations only touch transform/opacity, and hover waits for the page to stop.
async function heavy(page: Page) {
  return page.evaluate(() => {
    const floats = (e: Element | null): boolean =>
      !!e &&
      e !== document.body &&
      (['fixed', 'sticky'].includes(getComputedStyle(e).position) || e.matches('dialog,[popover]') || floats(e.parentElement))
    const name = (e: Element | null | undefined) => `${e?.tagName.toLowerCase()}.${e?.getAttribute('class') ?? ''}`
    const all = [document.documentElement, ...document.querySelectorAll('body, body *')].filter((e) => e.getClientRects().length)
    const cheap = ['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity']
    const uniq = (l: string[]) => [...new Set(l)]
    return {
      blur: uniq(all.filter((e) => getComputedStyle(e).backdropFilter !== 'none' && !floats(e)).map(name)),
      fixedBg: uniq(all.filter((e) => getComputedStyle(e).backgroundAttachment.includes('fixed')).map(name)),
      endless: uniq(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
          .map((a) => a.effect as KeyframeEffect)
          .filter((e) => e.getKeyframes().some((k) => Object.keys(k).some((p) => !cheap.includes(p))))
          .map((e) => name(e.target)),
      ),
    }
  })
}

test('nenhuma tela da loja redesenha à toa ao rolar', async ({ page }) => {
  await page.goto('/loja')
  const game = await page.locator('a[href^="/jogo/"]').first().getAttribute('href')
  for (const path of ['/', '/loja', game!, '/drop', '/checkout', '/conta', '/rastreio', '/termos', '/painel/entrar']) {
    await page.goto(path)
    await expect(page.locator('body')).toBeVisible()
    expect(await heavy(page), path).toEqual({ blur: [], fixedBg: [], endless: [] })
  }
})

test('o hover do card some enquanto a página rola e volta quando ela para', async ({ page, isMobile }) => {
  test.skip(isMobile, 'no celular não há mouse')
  await page.goto('/loja')
  const card = page.locator('.card').first()
  await card.hover()
  const lift = () => card.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m42)
  await expect.poll(lift).toBeLessThan(-5)

  const rolling = await page.evaluate(async () => {
    const html = document.documentElement
    window.scrollBy(0, 4)
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return html.hasAttribute('data-rolando')
  })
  expect(rolling, 'a marca liga com a rolagem').toBe(true)
  await page.mouse.wheel(0, 2)
  const end = Date.now() + 900
  for (let i = 0; Date.now() < end; i++) {
    await page.mouse.wheel(0, i % 2 ? 2 : -2)
    await page.waitForTimeout(30)
  }
  expect(Math.abs(await lift()), 'rolando, o card desce').toBeLessThan(1)

  await expect(page.locator('html')).not.toHaveAttribute('data-rolando')
  await expect.poll(lift).toBeLessThan(-5)
})
