// Observe the Sun's actual WebGL uploads without adding hooks to the application.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.CB_URL || 'http://127.0.0.1:4186/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: process.env.CB_SILENT ? ['--disable-audio-output'] : [],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const shaders = new WeakSet(),
      locations = new WeakMap()
    const original = gl.getUniformLocation
    gl.getUniformLocation = function (program, name) {
      const l = original.call(this, program, name)
      if (l) {
        locations.set(l, [program, name])
        if (name === 'bass') shaders.add(program)
      }
      return l
    }
    window.solar = []
    const matrix = gl.uniformMatrix4fv
    gl.uniformMatrix4fv = function (l, transpose, m, ...rest) {
      const [program, name] = locations.get(l) || []
      if (shaders.has(program) && name === 'modelViewMatrix') {
        const radius = Math.hypot(m[0], m[1], m[2])
        window.solar.push([radius, m[0] / radius])
      }
      return matrix.call(this, l, transpose, m, ...rest)
    }
  })
  await page.goto(url)
  await page.getByText('Stellar Drift', { exact: true }).first().waitFor()
  await page.waitForFunction(() => window.solar.length > 15, null, { timeout: 5000 })
  const sample = () => page.evaluate(() => window.solar.splice(0))
  await sample()
  await page.waitForTimeout(750)
  const before = await sample()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(2500)
  const running = await sample()
  const max = (a) => Math.max(...a.map((v) => v[0]))
  console.log(
    'Samples, idle radius, playing peak',
    before.length,
    running.length,
    max(before),
    max(running),
  )
  assert.ok(Math.abs(before.at(-1)[1] - before[0][1]) > 0.0001)
  assert.ok(max(running) > max(before) * 1.015)
  await page.getByRole('button', { name: 'Audio reactive', exact: true }).click()
  await page.waitForTimeout(500)
  const off = await sample()
  assert.ok(Math.abs(off.at(-1)[0] - max(before)) < 0.001)
  assert.deepEqual(errors, [])
  console.log('Solar spin, audio response and manual disable passed')
} finally {
  await browser.close()
}
