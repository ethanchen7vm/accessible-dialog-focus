import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync, mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
const online = process.argv.includes('--online')
const capture = process.argv.includes('--capture')
const temporary = mkdtempSync(join(tmpdir(), 'vm-check-'))
const shots = []
const name = 'accessible-dialog-focus'
const passed = []
let base = (process.env.PREVIEW_ORIGIN || 'https://ethanchen7vm.github.io') + '/' + name + '/'
const problems = new Set()
let child, browser
const test = (result, message) => {
  assert.ok(result, message)
  passed.push(message)
}
try {
  if (!online) {
    child = spawn(process.execPath, ['serve.mjs'], {
      env: { ...process.env, PORT: '0', DEMO_DB: join(temporary, 'check.sqlite') },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    base = await Promise.race([
      once(child.stdout, 'data').then(([x]) => String(x).trim()),
      once(child, 'exit').then(() => {
        throw Error('Preview unavailable')
      }),
    ])
  }
  const systemBrowser =
    process.env.CHROME_PATH ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      '/usr/bin/chromium',
      '/usr/bin/google-chrome',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find((x) => existsSync(x))
  browser = await chromium.launch({ executablePath: systemBrowser, headless: true })
  const context = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
    acceptDownloads: true,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(online ? 30000 : 6500)
  page.on('pageerror', (error) => problems.add(error.message))
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().endsWith('/api'))
      problems.add(res.status() + ' ' + res.url())
  })
  const $ = (s) => page.locator(s)
  const click = (s) => $(s).click()
  const fill = (s, v) => $(s).fill(v)
  const txt = async (s) => (await $(s).innerText()).trim()
  const wait = async (s, part) =>
    page.waitForFunction(
      ([selector, text]) => document.querySelector(selector)?.textContent.includes(text),
      [s, part],
    )
  const visit = async (path = '') => {
    const response = await page.goto(base + path, { waitUntil: 'load' })
    assert.ok(response.ok(), String(response.status()) + ' ' + response.url())
    await $('h1').first().waitFor()
    await ready()
  }
  async function ready() {
    await page.evaluate(async () => {
      await document.fonts.ready
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    })
  }
  const viewport = async (width, height = width < 600 ? 844 : 900) => {
    await page.setViewportSize({ width, height })
    await ready()
  }
  const fit = async () => {
    const spill = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    assert.equal(
      spill,
      0,
      'Unexpected horizontal overflow at ' + page.viewportSize().width + 'px ' + page.url(),
    )
  }
  const shot = async (label) => {
    await ready()
    if (!capture) return
    mkdirSync('evidence', { recursive: true })
    await page.screenshot({
      path: 'evidence/' + label + '.png',
      fullPage: !(await $('dialog[open]').count()),
      animations: 'disabled',
      caret: 'hide',
    })
    shots.push(label)
  }
  const widths = [320, 360, 390, 430, 768, 1024, 1440]
  async function layout(label) {
    for (const w of widths) {
      await viewport(w)
      await fit()
    }
    test(true, label + ' · no page overflow at ' + widths.join(', ') + ' CSS px')
  }
  const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
  async function audit(label) {
    if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: axePath })
    const { issues, version } = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        },
      })
      return {
        version: window.axe.version,
        issues: violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
      }
    })
    assert.deepEqual(issues, [], label + ': ' + JSON.stringify(issues))
    test(true, label + ' · axe-core ' + version + ' automated WCAG A/AA rule subset')
  }
  const key = (button) => page.keyboard.press(button)
  async function focusIs(id, label) {
    await page.waitForFunction((x) => document.activeElement.id === x, id)
    test(true, label)
  }
  await visit()
  await layout('Default view')
  await audit('Initial view')
  await shot('overview')
  for (const baseline of [true, false]) {
    await visit(baseline ? '?baseline=1' : '')
    await $('#open').focus()
    await key('Enter')
    await focusIs('cadence', 'Focus starts in schedule selector')
    await key('Shift+Tab')
    await focusIs('apply', 'Reverse Tab wraps to Save')
    await key('Tab')
    await focusIs('cadence', 'Forward Tab wraps to schedule')
    if (!baseline) {
      await audit('Open dialog')
      await shot('editor')
    }
    await $('#cadence').selectOption('daily')
    await key('Escape')
    await focusIs(
      baseline ? 'source' : 'open',
      baseline ? 'Baseline loses trigger focus' : 'Escape returns to trigger',
    )
    assert.match(await txt('#summary'), /Weekly/)
    await shot(baseline ? 'before' : 'after')
  }
  await click('#open')
  assert.equal(await $('#cadence').inputValue(), 'weekly')
  await $('#cadence').selectOption('daily')
  await shot('draft')
  await click('#apply')
  await focusIs('open', 'Saving returns focus to trigger')
  test((await txt('#summary')).includes('Daily'), 'New choice is committed')
  await click('#open')
  await key('Tab')
  await focusIs('details', 'Tab advances to activity highlights after reopening')
  await shot('reopen')
  await click('#cancel')
  await focusIs('open', 'Cancel returns to trigger')
  await shot('committed')
  await click('#open')

  await key('Escape')
  test(
    (await txt('#summary')).includes('Daily'),
    'A later dismissal preserves the saved daily schedule',
  )
  await click('#open')
  await viewport(390)
  await fit()
  await audit('Small screen after interaction')
  await shot('mobile')

  const expectedLocale = (await $('html').getAttribute('lang')) === 'ar' ? 'ar/' : ''
  assert.equal(
    await $('[data-study]').getAttribute('href'),
    'https://ethanchen7vm.github.io/ethanchen7vm/' + expectedLocale + name + '/',
  )
  assert.equal(
    await $('[data-repo]').getAttribute('href'),
    'https://github.com/ethanchen7vm/' + name,
  )
  await fit()

  assert.deepEqual([...problems], [])
  const report = {
    project: name,
    mode: online ? 'published preview' : 'local build',
    browser: 'Chromium ' + browser.version(),
    node: process.version,
    checks: passed,
  }
  if (capture && !online)
    writeFileSync(
      'evidence/checks.json',
      JSON.stringify({ ...report, captures: shots }, null, 2) + '\n',
    )
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser?.close()
  if (child && child.exitCode === null) {
    const closed = once(child, 'exit')
    child.kill()
    await closed
  }
  rmSync(temporary, { recursive: true, force: true })
}
