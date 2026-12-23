import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

const dataServer = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true }, appType: 'custom',
})
let pathIds
try {
  const { DISEASE_PATHS } = await dataServer.ssrLoadModule('/src/data/paths.ts')
  pathIds = DISEASE_PATHS.map((path) => path.id)
} finally {
  await dataServer.close()
}

const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
let browser
try {
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
  })
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true,
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const page = await context.newPage()
  const base = 'http://127.0.0.1:4173/'
  async function checkLayout() {
    const layout = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      small: [...document.querySelectorAll('button')].filter((button) => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)
      }).map((button) => button.textContent?.trim()),
    }))
    assert.equal(layout.width, 360)
    assert.ok(layout.scrollWidth <= 360, `Yatay taşma: ${layout.scrollWidth}`)
    assert.deepEqual(layout.small, [], 'Dokunma hedefi 44 pikselden küçük')
  }
  async function tapCenter(selector) {
    const box = await page.locator(selector).boundingBox()
    assert.ok(box)
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  }

  await page.goto(base)
  await page.locator('.door-button').first().waitFor()
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]')
    const data = await (await fetch(link.href)).json()
    const icons = await Promise.all(data.icons.filter((icon) => icon.type === 'image/png').map(async (icon) => {
      const bitmap = await createImageBitmap(await (await fetch(new URL(icon.src, link.href))).blob())
      const size = `${bitmap.width}x${bitmap.height}`
      bitmap.close()
      return size
    }))
    return { data, icons }
  })
  for (const key of ['name', 'short_name', 'description', 'start_url', 'theme_color', 'background_color']) {
    assert.ok(manifest.data[key])
  }
  assert.equal(manifest.data.display, 'standalone')
  assert.equal(manifest.data.lang, 'tr')
  assert.ok(manifest.icons.includes('192x192') && manifest.icons.includes('512x512'))
  await checkLayout()
  await page.getByRole('button', { name: 'Ses', exact: true }).tap()
  await page.reload()
  assert.equal(await page.getByRole('button', { name: 'Ses', exact: true }).getAttribute('aria-pressed'), 'false')
  await page.getByRole('button', { name: 'Ses', exact: true }).tap()
  await page.locator('.door-button').first().tap()
  await page.locator('.gate-options').waitFor()
  await checkLayout()

  const scene = await page.locator('.scene-wrap').boundingBox()
  assert.ok(scene)
  const cdp = await context.newCDPSession(page)
  const x = scene.x + scene.width / 2 - 30
  const y = scene.y + scene.height / 2
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 65, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('.gate-feedback').waitFor()
  await tapCenter('.gate-feedback')
  await page.locator('.gate-options').waitFor()

  await page.locator('.gate-options button').first().tap()
  await page.locator('.gate-feedback').waitFor()
  const feedbackStarted = Date.now()
  await page.locator('.gate-options').waitFor()
  assert.ok(Date.now() - feedbackStarted >= 1000, 'Geri bildirim süresi beklenenden kısa')

  for (let index = 2; index < 10; index++) {
    await checkLayout()
    await page.locator('.gate-options button').first().tap()
    await page.locator('.gate-feedback').waitFor()
    await tapCenter('.gate-feedback')
    if (index < 9) await page.locator('.gate-options').waitFor()
  }
  await page.locator('.summary-card').waitFor()
  await checkLayout()
  await page.getByRole('button', { name: 'Özeti Kopyala' }).tap()
  await page.getByText('Özet kopyalandı!').waitFor()
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async () => { throw new Error('Kopyalama kullanılamıyor') } },
    })
    document.execCommand = () => false
  })
  await page.getByRole('button', { name: 'Özeti Kopyala' }).tap()
  await page.getByText('Kopyalanamadı, metni seçip paylaşabilirsin.').waitFor()
  assert.ok(await page.getByRole('textbox', { name: 'Kopyalanabilir özet' }).isVisible())
  await page.getByRole('button', { name: 'Patikayı Tekrar Dene' }).tap()
  await page.locator('.gate-options').waitFor()
  await page.getByRole('button', { name: 'Kapılara Dön' }).tap()
  await page.locator('.door-button').first().waitFor()

  for (const id of pathIds) {
    await page.goto(`${base}?path=${id}`)
    await page.locator('.gate-options').waitFor()
    for (let index = 0; index < 10; index++) {
      await checkLayout()
      await page.locator('.gate-options button').nth(index % 2).tap()
      await page.locator('.gate-feedback').waitFor()
      await tapCenter('.gate-feedback')
      if (index < 9) await page.locator('.gate-options').waitFor()
    }
    await page.locator('.summary-card').waitFor()
    await checkLayout()
  }
  await page.goto(base)
  await page.locator('.door-button').first().waitFor()
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('.door-button').first().waitFor()
  await checkLayout()
  await page.goto(`${base}?path=astim-akut-atak`)
  await page.locator('.gate-options').waitFor()
  await checkLayout()
  console.log('360 piksel mobil görünüm, dokunma, ses tercihi, kopyalama ve çevrim dışı açılış doğrulandı.')
  await context.close()
} finally {
  await browser?.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
