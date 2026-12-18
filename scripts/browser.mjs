import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const url = process.env.CB_URL || 'http://127.0.0.1:4186'
const browser = await chromium.launch({
  channel: process.env.CB_BROWSER || 'chrome',
  headless: true,
  ...(process.env.CB_EXECUTABLE ? { executablePath: process.env.CB_EXECUTABLE } : {}),
})
const errors = []
console.log('Browser', browser.version())
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  acceptDownloads: true,
})
page.setDefaultTimeout(5500)
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'Renamed' : undefined))
const btn = (name) => page.getByRole('button', { name, exact: true }).first()
const click = (name) => btn(name).click()
const wait = (ms) => page.waitForTimeout(ms)
const show = (t) => page.getByText(t, { exact: true }).first().waitFor()
const key = (k) => page.keyboard.press(k)
const range = async (name, value) =>
  page.getByLabel(name, { exact: true }).evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
async function capture(name) {
  if (process.env.CB_CAPTURE === '1')
    await page.screenshot({ path: 'docs/' + name + '.jpg', quality: 93 })
}
function tone() {
  const data = Buffer.alloc(44 + 48000 * 2 * 4)
  data.write('RIFF')
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEfmt ', 8)
  for (const [idx, val] of [
    [16, 16],
    [20, 65537],
    [24, 48000],
    [28, 96000],
    [32, 1048578],
    [40, data.length - 44],
  ])
    data.writeUInt32LE(val, idx)
  data.write('data', 36)
  for (let i = 0; i < 48000 * 4; i++)
    data.writeInt16LE(16000 * Math.sin((i * Math.PI) / 240), 44 + i * 2)
  return data
}
try {
  await page.goto(url)
  await show('Stellar Drift')
  await show('1:00')
  await page.locator('#universe canvas').waitFor()
  await wait(1350)
  await capture('explore')
  const earth = btn('Visit Earth'),
    initial = await earth.boundingBox()
  await wait(500)
  assert.notDeepEqual(initial, await earth.boundingBox())
  await click('Play')
  await btn('Pause').waitFor()
  await click('Audio analysis')
  await page.waitForFunction(() =>
    [...document.querySelectorAll('meter')].some((m) => m.value > 0.15),
  )
  await wait(5600)
  console.log('Analysis', await page.locator('aside').innerText())
  assert.match(await page.locator('aside').innerText(), /Uncertain match|Distinct match/)
  await capture('analysis')
  await click('Close panel')
  await click('Pause')
  await range('Seek', 15)
  await show('0:15')
  await range('Volume', 0.4)
  await click('Mute')
  await click('Unmute')
  assert.equal(await page.getByLabel('Volume').inputValue(), '0.4')
  await click('Next track')
  await show('Lunar Bloom')
  await click('Previous track')
  await show('Stellar Drift')
  await click('Shuffle')
  await click('Shuffle')
  await click('Repeat: off')
  await click('Repeat: all')
  await range('Seek', 59.7)
  await wait(1050)
  assert.ok(Number(await page.getByLabel('Seek').inputValue()) < 3)
  await click('Repeat: one')
  await page.locator('body').evaluate(() => document.activeElement.blur())
  await key('Space')
  await btn('Play').waitFor()
  await key('ArrowRight')
  assert.ok(+(await page.getByLabel('Seek').inputValue()) >= 5)
  await key('m')
  await btn('Unmute').waitFor()
  await key('m')
  console.log('Demo, motion, measured audio, seek, volume, repeat, skip and shortcuts passed')
  await click('Music library')
  await click('Move down')
  assert.match(await page.locator('.item').first().innerText(), /Lunar/)
  await click('Remove track')
  await click('Close panel')
  const upload = page.locator('input[accept="audio/*"]')
  await upload.setInputFiles({
    name: 'bad.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('bad'),
  })
  await page.getByText(/Skipped unsupported/).waitFor()
  await upload.setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: tone() })
  await show('tone')
  await show('0:04')
  await btn('Pause').waitFor()
  await click('Audio analysis')
  await page.waitForFunction(() => {
    const [bass, mid, high] = document.querySelectorAll('meter')
    return bass.value > 0.5 && mid.value < 0.04 && high.value < 0.04
  })
  console.log(
    '100 Hz band levels',
    await page.locator('meter').evaluateAll((ms) => ms.map((m) => m.value)),
  )
  await click('Pause')
  await page.waitForFunction(() =>
    [...document.querySelectorAll('meter')].every((m) => m.value < 0.01),
  )
  await click('Close panel')
  await page.evaluate(() => {
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File(['bad'], 'bad.wav', { type: 'audio/wav' }))
    window.dispatchEvent(new DragEvent('drop', { dataTransfer }))
  })
  await page.getByText(/cannot be decoded|Playback failed/).waitFor()
  console.log('Queue, audio upload, bass response, silence, invalid file and drop passed')
  await page.reload()
  await show('Stellar Drift')
  await page.waitForTimeout(1100)
  const box = await btn('Visit Earth').boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + 78)
  await show('Return to system')
  await wait(1200)
  await capture('earth')
  await click('Return to system')
  await click('Journey')
  await wait(700)
  if (process.env.CB_CAPTURE === '1') {
    await click('Hide interface')
    await wait(4500)
    await capture('journey')
    await key('h')
  }
  await click('Pause journey')
  await click('Resume journey')
  await page.mouse.move(365, 410)
  await page.mouse.down()
  await page.mouse.move(485, 456, { steps: 6 })
  await page.mouse.up()
  assert.equal(await btn('Pause journey').count(), 0)
  await page.mouse.wheel(0, -75)
  await click('Classic')
  await wait(850)
  await page.locator('[aria-label="Visit Saturn"]').evaluate((b) => b.click())
  await page.getByText(/The dancer/).waitFor()
  await click('Return to system')
  await click('Explore')
  await click('Mood theme')
  await click('Dark')
  await click('Universe Creator')
  await page.getByLabel('Graphics quality').selectOption('Low')
  await page.getByLabel('Preset name').fill('Test universe')
  await click('Save')
  await click('Duplicate')
  await click('Rename')
  await show('Renamed')
  const file = page.waitForEvent('download')
  await click('Export')
  const json = readFileSync(await (await file).path())
  assert.equal(JSON.parse(json).config.mood, 'Dark')
  await click('Delete')
  await page
    .locator('input[accept=".json"]')
    .setInputFiles({ name: 'preset.json', mimeType: 'application/json', buffer: json })
  await show('Renamed')
  await click('Reset to defaults')
  await click('Renamed')
  await page.reload()
  await click('Universe Creator')
  assert.equal(await page.getByLabel('Graphics quality').inputValue(), 'Low')
  await show('Renamed')
  await click('Reset to defaults')
  await click('Settings')
  await page.getByLabel('Reduced motion').check()
  await click('Journey')
  await page.getByText(/Enable motion/).waitFor()
  await page.getByLabel('Reduced motion').uncheck()
  await page.locator('aside small').filter({ hasText: 'FPS' }).waitFor()
  console.log('Renderer sample', await page.locator('aside small').innerText())
  await click('Close panel')
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await click('Fullscreen')
    await page.waitForFunction(() => !!document.fullscreenElement)
    await click('Fullscreen')
    await page.waitForFunction(() => !document.fullscreenElement)
    console.log('Fullscreen entry and exit passed')
  }
  await key('h')
  await btn('Show interface').waitFor()
  await click('Show interface')
  console.log('Camera, journey, Classic, quality, mood and presets passed')
  for (const [width, height] of [
    [820, 1180],
    [390, 844],
    [667, 375],
  ]) {
    await page.setViewportSize({ width, height })
    await page.reload()
    await show('Stellar Drift')
    await wait(1300)
    for (const selector of ['footer', 'nav', '.dock', '.brand', '.actions']) {
      const b = await page.locator(selector).boundingBox()
      assert.ok(
        b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1,
        selector + ' viewport ' + width,
      )
    }
    if (width === 390) await capture('mobile')
  }
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : get.call(this, type, ...args)
    }
  })
  await page.reload()
  await show('Audio view')
  await click('Play')
  await btn('Pause').waitFor()
  console.log('Responsive bounds and fallback passed')
  assert.deepEqual(errors, [])
  console.log('No uncaught or console errors')
} catch (e) {
  console.log('Page at failure:', await page.locator('body').innerText(), errors)
  await page.screenshot({ path: 'test-results/failure.jpg' })
  throw e
} finally {
  await browser.close()
}
