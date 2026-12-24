import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

const dataServer = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true }, appType: 'custom',
})
let paths
try {
  const { DISEASE_PATHS } = await dataServer.ssrLoadModule('/src/data/paths.ts')
  paths = DISEASE_PATHS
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
    if (await page.locator('.selector-shell, .runner-interaction').count()) {
      const logo = page.locator('.club-logo img')
      assert.equal(await logo.count(), 1)
      await logo.evaluate((image) => image.decode())
    }
    const layout = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      small: [...document.querySelectorAll('button')].filter((button) => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)
      }).map((button) => button.textContent?.trim()),
      logoOverlap: [...document.querySelectorAll('.club-logo')].some((logo) => {
        const a = logo.getBoundingClientRect()
        return [...document.querySelectorAll('button')].some((button) => {
          const b = button.getBoundingClientRect()
          return b.width > 0 && b.height > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
        })
      }),
    }))
    assert.equal(layout.width, 360)
    assert.ok(layout.scrollWidth <= 360, `Yatay taşma: ${layout.scrollWidth}`)
    assert.deepEqual(layout.small, [], 'Dokunma hedefi 44 pikselden küçük')
    assert.equal(layout.logoOverlap, false, 'Kulüp logosu bir düğmeyle çakışıyor')
    if (await page.locator('.runner-interaction').count()) {
      const overlaps = await page.evaluate(() => {
        const selectors = ['.runner-avatar', '.avatar-caption', '.runner-hud', '.gate-content', '.gate-feedback', '.control-hint']
        const boxes = Object.fromEntries(selectors.map((selector) => {
          const element = document.querySelector(selector)
          if (!element) return [selector, null]
          const rect = element.getBoundingClientRect()
          return [selector, { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }]
        }))
        const intersects = (a, b) => Boolean(a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
        return {
          avatarHud: intersects(boxes['.runner-avatar'], boxes['.runner-hud']),
          badgeHud: intersects(boxes['.avatar-caption'], boxes['.runner-hud']),
          avatarCards: intersects(boxes['.runner-avatar'], boxes['.gate-content'] || boxes['.gate-feedback']),
          badgeCards: intersects(boxes['.avatar-caption'], boxes['.gate-content'] || boxes['.gate-feedback']),
          avatarHint: intersects(boxes['.runner-avatar'], boxes['.control-hint']),
          badgeHint: intersects(boxes['.avatar-caption'], boxes['.control-hint']),
        }
      })
      assert.deepEqual(overlaps, {
        avatarHud: false, badgeHud: false, avatarCards: false, badgeCards: false, avatarHint: false, badgeHint: false,
      }, `Koşucu ve durum rozeti diğer arayüzlerle çakışıyor: ${JSON.stringify(overlaps)}`)
    }
  }
  async function tapCenter(selector) {
    const box = await page.locator(selector).boundingBox()
    assert.ok(box)
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
  }
  function safeSide(id, index) {
    const gate = paths.find((path) => path.id === id).gates[index]
    return gate.left.resistanceChange > 0 ? 0 : 1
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
  const selectorLogo = page.locator('.selector-header .club-logo img')
  assert.equal(await selectorLogo.count(), 1)
  assert.equal(await selectorLogo.getAttribute('alt'), 'Dokuz Eylül Rotaract Kulübü')
  assert.match(await selectorLogo.evaluate((image) => getComputedStyle(image).filter), /brightness\(0\).*invert\(1\)/)
  assert.equal(await page.getByRole('button', { name: 'Kapıları Yeniden Karıştır' }).count(), 0)
  assert.equal(await page.getByText('Ses Açık', { exact: true }).count(), 0)
  assert.equal(await page.getByText('Ses Kapalı', { exact: true }).count(), 0)
  const selectorControls = await page.locator('.orbit-controls > *').evaluateAll((items) => items.map((item) => {
    const rect = item.getBoundingClientRect()
    return { top: rect.top, width: rect.width, height: rect.height }
  }))
  assert.equal(selectorControls.length, 3)
  assert.ok(selectorControls.every((item) => item.height >= 44 && item.width >= 44))
  assert.ok(selectorControls.every((item) => Math.abs(item.top - selectorControls[0].top) < 2), 'Seçici kontrolleri tek satırda olmalı')
  await checkLayout()
  const orbit = await page.locator('.door-orbit').boundingBox()
  assert.ok(orbit)
  const centers = await page.locator('.door-button').evaluateAll((buttons) => buttons.map((button) => {
    const rect = button.getBoundingClientRect()
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
  }))
  assert.equal(centers.length, 10)
  for (const center of centers) {
    const radius = Math.hypot(center.x - orbit.x - orbit.width / 2, center.y - orbit.y - orbit.height / 2)
    assert.ok(Math.abs(radius - orbit.width * .38) < 3, 'Kapılar aynı çemberde olmalı')
  }
  const hub = await page.locator('.orbit-runner').boundingBox()
  assert.ok(hub)
  assert.ok(Math.hypot(hub.x + hub.width / 2 - orbit.x - orbit.width / 2, hub.y + hub.height / 2 - orbit.y - orbit.height / 2) < 2,
    'Karakter kapı çemberinin merkezinde başlamalı')
  const cdp = await context.newCDPSession(page)
  const ringX = orbit.x + orbit.width / 2
  const ringY = orbit.y + orbit.height * .12
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: ringX, y: ringY }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: ringX + 50, y: ringY + 10 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.ok(await page.locator('.door-orbit').evaluate((element) => parseFloat(element.style.getPropertyValue('--orbit-angle')) !== 0))
  const angle = await page.locator('.door-orbit').evaluate((element) => parseFloat(element.style.getPropertyValue('--orbit-angle')))
  await page.getByRole('button', { name: 'Sağa Döndür →' }).click()
  await page.waitForFunction((expected) => {
    const orbitElement = document.querySelector('.door-orbit')
    return orbitElement && parseFloat(orbitElement.style.getPropertyValue('--orbit-angle')) === expected
  }, angle + 36)
  const selectorSound = page.locator('.selector-shell .sound-toggle')
  await selectorSound.click()
  await page.reload()
  assert.equal(await page.locator('.selector-shell .sound-toggle').getAttribute('aria-pressed'), 'false')
  await page.locator('.door-button').first().tap()
  assert.ok(await page.locator('.orbit-runner.is-walking').count(), 'Kapı seçiminde karakter yürümeli')
  assert.match(await page.locator('.orbit-runner').evaluate((el) => getComputedStyle(el).transitionDuration), /0\.46s/)
  assert.equal(await page.getByRole('button', { name: 'Sağa Döndür →' }).isDisabled(), true, 'Döndürme kilitlenmeli')
  await page.locator('.gate-options').waitFor()
  await checkLayout()
  const runnerSound = page.locator('.runner-interaction .sound-toggle')
  assert.equal(await runnerSound.getAttribute('aria-pressed'), 'false', 'Sessiz tercih seçiciden koşu ekranına taşınmalı')
  await runnerSound.click()
  await page.waitForFunction(() => document.querySelector('.runner-interaction .sound-toggle')?.getAttribute('aria-pressed') === 'true')
  await runnerSound.click()
  await page.waitForFunction(() => document.querySelector('.runner-interaction .sound-toggle')?.getAttribute('aria-pressed') === 'false')
  assert.equal(await page.evaluate(() => localStorage.getItem('sifa-yolu-muted')), 'true')

  const scene = await page.locator('.scene-wrap').boundingBox()
  assert.ok(scene)
  assert.equal(await page.locator('.roadside-scenery').count(), 1)
  assert.equal(await page.locator('.scenery-motion').evaluate((el) => getComputedStyle(el).animationDuration), '3.2s')
  const x = scene.x + scene.width / 2 - 30
  const y = scene.y + scene.height / 2
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 65, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('.gate-feedback').waitFor()
  await tapCenter('.gate-feedback')
  await page.locator('.gate-options').waitFor()

  const selectedId = new URL(page.url()).searchParams.get('path')
  await page.locator('.gate-options button').nth(safeSide(selectedId, 1)).tap()
  await page.locator('.gate-feedback').waitFor()
  const feedbackStarted = Date.now()
  await page.locator('.gate-options').waitFor()
  assert.ok(Date.now() - feedbackStarted >= 1000, 'Geri bildirim süresi beklenenden kısa')

  for (let index = 2; index < 10; index++) {
    await checkLayout()
    await page.locator('.gate-options button').nth(safeSide(selectedId, index)).tap()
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
  assert.equal(await page.locator('.selector-shell .sound-toggle').getAttribute('aria-pressed'), 'false', 'Ses tercihi koşu ekranından seçiciye taşınmalı')

  await page.goto(`${base}?path=${paths[0].id}`)
  await page.locator('.gate-options').waitFor()
  let sawCritical = false
  for (let index = 0; index < 10; index++) {
    await page.locator('.gate-options button').nth(1 - safeSide(paths[0].id, index)).tap()
    await page.locator('.gate-feedback').waitFor()
    if (await page.locator('.runner-defeated').count()) break
    if (await page.locator('.runner-critical').count()) {
      sawCritical = true
      assert.ok(await page.locator('.danger-edges').isVisible())
      assert.equal(await page.locator('.runner-critical').evaluate((el) => getComputedStyle(el).getPropertyValue('--travel-time').trim()), '7s')
      assert.equal(await page.locator('.road-motion').evaluate((el) => getComputedStyle(el).animationDuration), '7s')
      assert.equal(await page.locator('.scenery-motion').evaluate((el) => getComputedStyle(el).animationDuration), '7s')
      assert.equal(await page.locator('.avatar-bob').evaluate((el) => getComputedStyle(el).animationDuration), '0.9s')
    }
    await tapCenter('.gate-feedback')
    await page.locator('.gate-options').waitFor()
  }
  assert.ok(sawCritical)
  await page.getByRole('heading', { name: 'Direnç Tükendi' }).waitFor()
  await checkLayout()

  for (const path of paths) {
    const id = path.id
    await page.goto(`${base}?path=${id}`)
    await page.locator('.gate-options').waitFor()
    for (let index = 0; index < 10; index++) {
      await checkLayout()
      await page.locator('.gate-options button').nth(safeSide(id, index)).tap()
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
  await context.setOffline(false)
  await page.evaluate(() => localStorage.setItem('sifa-yolu-muted', 'false'))
  await page.addInitScript(() => {
    const NativeAudioContext = window.AudioContext
    if (NativeAudioContext) {
      class BlockedAudioContext extends NativeAudioContext {
        resume() { return new Promise(() => {}) }
      }
      Object.defineProperty(window, 'AudioContext', { configurable: true, value: BlockedAudioContext })
    }
  })
  await page.goto(base)
  await page.locator('.door-button').first().tap()
  await page.locator('.entry-panel').waitFor()
  assert.equal(await page.locator('.selector-shell').count(), 0, 'Ses kilidi kapı girişini engellememeli')
  console.log('360 piksel görünüm, mute kalıcılığı, ses kilidi zaman aşımı ve çevrim dışı açılış doğrulandı.')
  await context.close()
} finally {
  await browser?.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
