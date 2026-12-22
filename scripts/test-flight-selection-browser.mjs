import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

// Exercise the production fleet, asset requests, real WebGL renderers and menu transitions.
const port = 5196
const origin = 'http://127.0.0.1:' + port
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview',
  '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' })
let browser
try {
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(origin)).ok) break } catch { /* starting */ }
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const errors = []
  const open = async progress => {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 },
      isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' })
    page.setDefaultTimeout(120000)
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
    if (progress) await page.addInitScript(save => localStorage.setItem('space-impact-release-progress', JSON.stringify(save)), progress)
    await page.addInitScript(() => {
      document.addEventListener('click', event => {
        if (!event.target.closest?.('.trial-button, .raid__launch-primary')) return
        const started = performance.now()
        const target = event.target.closest('.trial-button') ? '.raid[data-training]' : '.raid__carrier-briefing'
        window.launchMs = undefined
        const observer = new MutationObserver(() => {
          if (!document.querySelector(target)) return
          window.launchMs = Math.round(performance.now() - started)
          observer.disconnect()
        })
        observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-training'] })
      }, true)
    })
    await page.goto(origin)
    await page.locator('#startup-splash').waitFor({state:'detached'})
    return page
  }
  const click = (page, name) => page.getByRole('button', {name}).first().click()
  const save = page => page.evaluate(() => localStorage.getItem('space-impact-release-progress'))
  async function test(page, key, visual, name) {
    const before = await save(page)
    const trial = page.locator('.trial-button').first()
    const label = await trial.getAttribute('aria-label') || await trial.innerText()
    assert.ok(label.toLowerCase().includes(name.toLowerCase()), label)
    const start = Date.now()
    await trial.click()
    const game = page.locator('.raid[data-training]')
    await game.waitFor()
    console.log('Loaded', key, visual, Date.now() - start, 'ms including button readiness,',
      await page.evaluate(() => window.launchMs), 'ms from click to training state')
    assert.ok(await game.evaluate(root => {
      const pair = ['.raid__ship-canvas', '.raid__pixi-background-canvas'].map(selector => root.querySelector(selector))
      window.flightCanvases ??= pair
      return pair.every((canvas, i) => canvas && canvas === window.flightCanvases[i])
    }), 'Expected the same Three and Pixi canvases across launches')
    assert.equal(await game.getAttribute('data-trial-ship'), key)
    assert.equal(await game.getAttribute('data-trial-artwork'), visual)
    assert.equal(await game.getAttribute('data-ship-renderer'), 'three')
    assert.equal(await game.getAttribute('data-renderer'), 'pixi')
    assert.equal(await page.locator('.gundam-picker').count(), 0)
    await page.locator('.space-door--idle').waitFor({state: 'attached'})
    await page.keyboard.press('Escape')
    const controls = page.locator('.raid__pause-actions')
    await controls.waitFor()
    assert.equal(await controls.locator(':scope > :not(button)').count(), 0)
    const centers = await controls.locator('button').evaluateAll(buttons => buttons.map(b => {
      const box = b.getBoundingClientRect()
      return box.x + box.width / 2
    }))
    assert.equal(centers.length, 3)
    assert.ok(centers.every(x => Math.abs(x - 422) <= 1), JSON.stringify(centers))
    const exit = Date.now()
    await controls.getByRole('button', {name:/exit/i}).click()
    await game.waitFor({state:'detached'})
    console.log('Exit to menu', Date.now() - exit, 'ms')
    assert.equal(await save(page), before)
    console.log(name, 'matched the selection, paused and exited without a save change')
  }
  const hangar = await open()
  const campaignAssets = []
  const frames = new Set()
  hangar.on('request', req => {
    if (/\.bin$/.test(req.url())) frames.add(req.url())
    if (/ships\/scenery\/|terrain-water-|terrain-basalt-|planet-weather-atlas|flight-clouds|(?:mesiahBlack|dreadnought|gatling)-[\w-]+\.bin|carrier-bay-|abyss-squid|serpent-guardian|mirage-mothership|clamp-atlas|octi_island|snake_volcano/.test(req.url())) campaignAssets.push(req.url())
  })
  await click(hangar, /hangar/i)
  await test(hangar, 'rocket', 'rocket', 'Black Comet')
  await test(hangar, 'rocket', 'rocket', 'Black Comet')
  assert.ok([...frames].some(url => /\/rocket-[\w-]+\.bin$/.test(url)) ||
    await hangar.evaluate(() => performance.getEntriesByType('resource').some(r => /\/rocket-[\w-]+\.bin$/.test(r.name))))
  await hangar.locator('.raid-hangar__ship-button').last().click()
  await hangar.locator('.gundam-switch__open').click()
  await hangar.locator('[data-model="ooRaiser"]').click()
  assert.ok(await hangar.locator('.raid-hangar__launch').isDisabled())
  await test(hangar, 'coreLander', 'ooRaiser', 'Ion Strider')
  await hangar.locator('.raid-hangar__launch').waitFor()
  assert.ok(await hangar.locator('.raid-hangar__launch').isDisabled())
  assert.deepEqual(campaignAssets, [])
  await hangar.close()

  const page = await open({version:1, raidTutorial:'skipped', gradiusRaidEndlessUnlocked:true,
    gradiusEndlessTotalScore:5000010, coreLanderModel:'epyon', bestStageByMode:{gradius_solo:15},
    shipMastery:{coreLander:{xp:30500,level:11,runs:12,bestScore:4500000,totalScore:6300000,victories:1}}})
  await click(page, /single player/i)
  await click(page, /story mode/i)
  await click(page, /skip to launch/i)
  const deck = page.locator('.launch-deck')
  await deck.waitFor()
  assert.match(await deck.locator('.trial-button').innerText(), /black comet/i)
  await deck.locator('.raid__launch-actions [aria-haspopup="dialog"]').click()
  const setup = page.locator('.raid__launch-panel--setup')
  assert.doesNotMatch(await setup.innerText(), /quick course|weekly challenge|restart stage 1/i)
  assert.equal(await setup.getByRole('button',{name:/tutorial/i}).count(), 1)
  assert.equal(await setup.locator('.boss-drill option').count(), 15)
  assert.ok(await setup.evaluate(panel => [panel,panel.lastElementChild].every(el => el.scrollHeight <= el.clientHeight + 1)))
  await setup.locator('select').selectOption('8')
  await click(setup, /select stage/i)
  await page.locator('.raid__stage-modal').waitFor()
  assert.equal(await page.locator('.raid__stage-button').first().innerText(), '1')
  await page.locator('.raid__stage-modal [data-dialog-dismiss]').click()
  assert.equal(await setup.locator('select').inputValue(), '8')
  await setup.locator('[data-dialog-dismiss]').click()
  await deck.locator('.raid__launch-ship').click()
  await click(page, /^Red Wraith$/i)
  await test(page, 'fast', 'fast', 'Red Wraith')
  await deck.waitFor()
  assert.match(await deck.locator('.raid__launch-ship').innerText(), /red wraith/i)
  await deck.locator('.raid__launch-ship').click()
  await click(page, /^Rift Hound$/i)
  await page.locator('[data-model="epyon"]').click()
  assert.equal(await deck.locator('.raid__model-button').count(), 0)
  await test(page, 'coreLander', 'epyon', 'Rift Hound')
  const start = Date.now()
  await deck.locator('.raid__launch-primary').click()
  await page.locator('.raid__carrier-briefing').waitFor()
  assert.equal(await page.locator('.raid__model-button').count(), 0)
  console.log('Campaign briefing', Date.now() - start, 'ms including button readiness,',
    await page.evaluate(() => window.launchMs), 'ms from click')
  assert.match(await page.locator('.raid__carrier-speaker').innerText(), /rift hound/i)
  assert.deepEqual(errors, [])
  console.log('The initial carrier briefing kept the selected model without another switch.')
} finally {
  await browser?.close()
  server.kill()
}
