import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tone, tagged } from './tone.mjs'
const url = process.env.CB_URL || 'http://127.0.0.1:4186'
mkdirSync('test-results', { recursive: true })
const root = mkdtempSync('test-results/library-')
const errors = []
let browser,
  ctx,
  p,
  name = 'Binary Stars'
async function launch() {
  const viewport = { width: 1366, height: 860 }
  if (process.env.CB_EXECUTABLE) {
    browser = await chromium.launch({
      executablePath: process.env.CB_EXECUTABLE,
      headless: true,
      args: process.env.CB_SILENT ? ['--disable-audio-output'] : [],
      timeout: 15000,
    })
    ctx = await browser.newContext({ viewport })
    p = await ctx.newPage()
  } else {
    ctx = await chromium.launchPersistentContext(root + '/profile', {
      channel: 'chrome',
      headless: true,
      args: process.env.CB_SILENT ? ['--disable-audio-output'] : [],
      viewport,
      timeout: 15000,
    })
    p = ctx.pages()[0]
  }
  p.setDefaultTimeout(8000)
  p.on('dialog', (d) => d.accept(name))
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(url)
  await p.locator('footer .track strong').filter({ hasNotText: 'Add music' }).waitFor()
  console.log(
    'Engine',
    await p.evaluate(async () =>
      navigator.brave && (await navigator.brave.isBrave()) ? 'Brave' : navigator.userAgent,
    ),
  )
}
const btn = (n) => p.getByRole('button', { name: n, exact: true }).first()
const click = (n) => btn(n).click()
const wait = (n) => p.getByText(n, { exact: true }).first().waitFor()
const track = (n) => p.locator('.cbentry').filter({ hasText: n })
const act = (song, label) => track(song).getByTitle(label, { exact: true }).click()
const upload = (files) => p.locator('input[accept="audio/*"]').setInputFiles(files)
const song = (name, d = 240) => ({ name: name + '.wav', mimeType: 'audio/wav', buffer: tone(d, 8) })
const section = (v) => p.getByLabel('Library section').selectOption(v)
const seek = async (value) =>
  p.getByLabel('Seek', { exact: true }).evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
const count = () => p.locator('.cbentry').count()
try {
  await launch()
  await upload([song('Aurora'), song('Blue', 80), song('Copy')])
  await p.getByText(/2 saved locally.*1 duplicate/).waitFor()
  await btn('Pause').waitFor()
  await click('Music library')
  await click('Songs')
  assert.equal(await count(), 4)
  await act('Aurora', 'Like')
  await act('Aurora', 'Track actions')
  await click('Edit details')
  await p.locator('input[name=artist]').fill('Test Artist')
  await p.locator('input[name=album]').fill('Test Album')
  await click('Save details')
  await section('Liked Songs')
  assert.equal(await count(), 1)
  await section('Recently Played')
  assert.equal(await count(), 1)
  await click('Create Playlist')
  for (const title of ['Aurora', 'Blue']) {
    const id = await p
      .getByLabel('Add song')
      .locator('option')
      .filter({ hasText: title })
      .getAttribute('value')
    await p.getByLabel('Add song').selectOption(id)
  }
  name = 'Solar'
  await click('Rename')
  await click('Move down')
  assert.match(await p.locator('.cbentry').first().innerText(), /Blue/)
  await click('Shuffle play')
  await click('Play all')
  await p.locator('footer strong').getByText('Blue').waitFor()
  await btn('Pause').waitFor()
  await p.waitForFunction(() => Number(document.querySelector('[aria-label=Seek]').value) > 0.15)
  await seek(7.6)
  await p.locator('footer strong').getByText('Aurora').waitFor()
  await click('Audio analysis')
  await p.waitForFunction(() => document.querySelector('meter')?.value > 0.3)
  await btn('Pause').waitFor()
  await click('Universe Creator')
  await btn('Pause').waitFor()
  await click('Pause')
  await seek(3)
  await click('Music library')
  await click('From Solar')
  const dl = p.waitForEvent('download')
  await click('Export JSON')
  const data = readFileSync(await (await dl).path())
  assert.equal(JSON.parse(data).tracks.length, 2)
  await click('Duplicate')
  assert.equal(await p.locator('.cbcards button').count(), 2)
  await p.locator('.cbcards button').last().click()
  await click('Delete playlist')
  await p
    .locator('input[accept="application/json"]')
    .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: data })
  await p.getByText(/2 matched/).waitFor()
  await click('Delete playlist')
  console.log(
    'Bulk, duplicates, likes, playlist operations, automatic transition and continuity passed',
  )
  if (browser) {
    await p.reload()
    console.log('Same-profile reload')
  } else {
    await ctx.close()
    await launch()
  }
  await wait('0:03')
  await click('Music library')
  await wait('From Solar')
  assert.equal(await count(), 2)
  await click('Songs')
  await section('Most Played')
  await track('Aurora').getByText(/plays/).waitFor()
  await section('Liked Songs')
  await p.getByText('Test Artist · Test Album').waitFor()
  await section('All Songs')
  await p.getByLabel('Search library').fill('Test Album')
  assert.equal(await count(), 1)
  await p.getByLabel('Search library').fill('')
  await act('Lunar Bloom', 'Track actions')
  await click('Play Next')
  await click('Queue')
  assert.equal(await count(), 3)
  await click('Songs')
  await act('Blue', 'Track actions')
  await click('Delete song')
  await track('Blue').waitFor({ state: 'detached' })
  await p.reload()
  await wait('0:03')
  await click('Music library')
  await click('From Solar')
  assert.equal(await count(), 1)
  await click('Songs')
  assert.equal(await count(), 3)
  mkdirSync(root + '/folder')
  writeFileSync(root + '/folder/Orbit.wav', tone(140))
  await p.locator('input[webkitdirectory]').setInputFiles(root + '/folder')
  await track('Orbit').waitFor()
  await upload([
    {
      name: 'tagged.mp3',
      mimeType: 'audio/mpeg',
      buffer: tagged(readFileSync('public/drift.jpg')),
    },
  ])
  await track('Sunrise').waitFor()
  assert.match(await track('Sunrise').innerText(), /Cosmic Artist · First Light/)
  assert.match(await track('Sunrise').locator('img').getAttribute('src'), /^data:image/)
  console.log('ID3 artwork, artist, title and album passed')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('Queue')
  assert.ok(await p.locator('.library').evaluate((e) => e.scrollWidth <= e.clientWidth + 1))
  await click('Songs')
  await p.screenshot({ path: root + '/library.jpg' })
  console.log('Reopen, saved queue, cursor, history, metadata, deletion and folder passed')
  await p.evaluate(() => {
    const original = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === 'songs') throw new DOMException('Simulated quota', 'QuotaExceededError')
      return original.apply(this, args)
    }
  })
  await upload([song('Over', 120)])
  await p.getByText(/storage full/).waitFor()
  assert.equal(await count(), 5)
  assert.deepEqual(errors, [])
  console.log('Quota simulation passed. No console errors.', root)
} catch (e) {
  console.log(await p?.locator('body').innerText(), errors)
  throw e
} finally {
  await ctx?.close()
  await browser?.close()
}
