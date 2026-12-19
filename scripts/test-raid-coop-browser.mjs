import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const base = process.env.RAID_TEST_URL ?? 'http://127.0.0.1:5200'
const relay = process.env.RAID_RELAY_TEST_URL ?? 'ws://127.0.0.1:8787'
const lanRelay = process.env.RAID_LAN_TEST_URL ?? relay
const source = await readFile('src/components/games/raid/GradiusRaidRuntime.tsx','utf8')
const names = [...source.matchAll(/const (\w+Ref) = useRef/g)].map(match=>match[1])
const noGpu=process.env.RAID_TEST_NO_GPU==='1'
const skipPrep=noGpu || process.env.RAID_TEST_SKIP_PREP==='1'
const only=process.env.RAID_TEST_CASE
const run=(name)=>!only || only===name
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding',
    ...(noGpu?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader'])]})
const errors = []
async function open(view,query) {
  const page = await browser.newPage({viewport:view==='vertical'?{width:393,height:852}:{width:844,height:480}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if (m.type()==='error' && /Air Raid frame failed/.test(m.text())) errors.push(m.text())})
  await page.addInitScript(view=>{
    localStorage.setItem('raid-flight-view',view)
    localStorage.setItem('gameSoundEnabled','0')
    localStorage.setItem('raidGraphicsQuality','low')
  },view)
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort())
  if(noGpu) {
    await page.route(/\.(?:png|webp|jpg|jpeg|woff2|ogg|wav|mp3|glb)(?:\?|$)/i,route=>route.abort())
    await page.route('**/raid/preload.ts*',route=>route.fulfill({contentType:'text/javascript',body:`
      export const getRaidAssetPreloadInitialState=()=>({status:'ready',loaded:1,total:1})
      export const preloadGradiusRaidAssets=async (progress)=>progress?.(1,1)
      export const preloadRaidCanvasAssets=async ()=>{}
      export const prepareSectorBosses=()=>{}
      export const warmRaidGeneratedEffectSprites=()=>{}
    `}))
  }
  if(skipPrep) await page.route('**/GradiusRaidRuntime.tsx*' ,async route=>{
    const response=await route.fetch()
    let js=await response.text()
    // Optional fixture for builders without reliable asset/renderer initialization. Keep all input handlers,
    // launches, gameplay ticks and WebSocket listeners. Skip waits that
    // require a graphics device or sprite/audio asset downloads.
    const start=js.indexOf('const prepareSortie = async')
    const check=js.indexOf('if (!rootRef.current?.isConnected) return;',start)
    const prep=js.indexOf('try {',start)
    assert.ok(start>=0 && prep>start && check>prep,'Fixture could not isolate launch asset preparation')
    js=js.slice(0,prep)+js.slice(check)
    if(noGpu) {
      const draw=/const drawFxCanvas = useCallback\(\(time = performance\.now\(\)\) => \{/
      assert.match(js,draw,'Fixture could not isolate draw loop')
      js=js.replace(draw, text=>text+`
        const view=flightViewRef.current;
        landscapeRef.current=view==='landscape';
        if(rootRef.current) rootRef.current.dataset.camera=view==='landscape'?'side':view;
        return;
      `)
    }
    await route.fulfill({response,body:js})
  })
  console.log('Opening',view,query)
  await page.goto(base+'/scripts/presentation-fixture.html?'+query,{waitUntil:'domcontentloaded',timeout:120000})
  return page
}
async function start(page,view) {
  await page.locator('.raid').waitFor({timeout:120000,state:'attached'})
  const expected=view==='landscape'?'side':view
  await page.waitForFunction(view=>document.querySelector('.raid')?.dataset.camera===view,expected,{timeout:120000})
  await page.evaluate(names=>{
    const root=document.querySelector('.raid')
    let fiber=root[Object.keys(root).find(k=>k.startsWith('__reactFiber$'))]
    while(fiber&&fiber.type?.name!=='GradiusRaid')fiber=fiber.return
    if(!fiber)throw Error('Runtime hooks not found')
    const refs=[]
    for(let hook=fiber.memoizedState;hook;hook=hook.next){
      const v=hook.memoizedState
      if(v&&typeof v==='object'&&Object.keys(v).length===1&&Object.hasOwn(v,'current')) refs.push(v)
    }
    const offset=refs.findIndex(ref=>typeof ref.current?.getShipStats==='function')-names.indexOf('shipsRef')
    window.coopRefs=Object.fromEntries(names.map((name,i)=>[name,refs[i+offset]]))
  },names)
}
async function begin(host, network=false){
  const start = host.locator('.raid__launch-primary').first()
  if(!network){
    if(skipPrep) await start.evaluate(node=>node.click(),undefined,{timeout:120000})
    else await start.click({timeout:120000})
  }
  console.log('Waiting for carrier briefing')
  const skip=host.locator('.raid__carrier-skip')
  if(skipPrep) await skip.evaluate(node=>node.click(),undefined,{timeout:120000})
  else await skip.click({timeout:120000})
  await host.waitForFunction(()=>window.coopRefs.phaseRef.current==='playing' &&
    !window.coopRefs.stageEntryRef.current && window.coopRefs.remotePlayerRef.current?.hp>0,
    undefined,{timeout:120000})
}
const coords = page => page.evaluate(()=>{
  const r=window.coopRefs
  const p = u => u && ({x:u.x,y:u.y,climb:u.chaseY})
  return [p(r.playerRef.current),p(r.remotePlayerRef.current)]
})
const isChase = async (page,index) => page.waitForFunction(i=>{
  const r=window.coopRefs
  return (i===0?r.playerRef:r.remotePlayerRef).current?.chaseY !== undefined
},index,{timeout:30000})
async function key(page,key,down){
  await page.evaluate(({key,down})=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,bubbles:true})),{key,down})
}
function axis(view){return view==='chase'?'climb':view==='landscape'?'x':'y'}
async function movement(authority,keyboard,index,view,keyName,stillOther) {
  const before=await coords(authority)
  const coord=axis(view)
  await key(keyboard,keyName,true)
  try{
    await authority.waitForFunction(({index,coord,before})=>{
      const r=window.coopRefs, p=(index===0?r.playerRef:r.remotePlayerRef).current
      const value=coord==='climb'?p?.chaseY:p?.[coord]
      return value < before-3
    },{index,coord,before:before[index][coord]},{timeout:20000})
    const after=await coords(authority)
    if (view==='chase') {
      assert.ok(Math.abs(after[index].y-before[index].y)<5,'Climb moved along the course')
      if (stillOther) assert.ok(Math.abs(after[1-index].climb-before[1-index].climb)<2,'Input moved the other pilot')
    }
  } finally {await key(keyboard,keyName,false)}
}
async function connect(host,guest,mode,hostView,guestView){
  async function socket(page) {
    await page.evaluate(relay=>{
      const ws=window.coopSocket=new WebSocket(relay)
      window.coopMessages=[]
      ws.addEventListener('message',e=>window.coopMessages.push(JSON.parse(e.data)))
    },mode==='local'?lanRelay:relay)
    await page.waitForFunction(()=>window.coopMessages.some(m=>m.type==='hello'),undefined,{timeout:20000})
  }
  const send=(page,msg)=>page.evaluate(msg=>window.coopSocket.send(JSON.stringify(msg)),msg)
  async function get(page,type){
    await page.waitForFunction(type=>window.coopMessages.some(m=>m.type===type),type,{timeout:20000})
    return page.evaluate(type=>window.coopMessages.find(m=>m.type===type),type)
  }
  await Promise.all([socket(host),socket(guest)])
  await send(host,{type:'create-room',name:'Host QA',shipKey:'rocket'})
  const created = await get(host,'room-created')
  await send(guest,{type:'join-room',roomCode:created.room.code,name:'Guest QA',shipKey:'coreLander',visualShipKey:'godGundam'})
  await get(guest,'room-joined')
  await send(host,{type:'set-ready',ready:true})
  await send(guest,{type:'set-ready',ready:true})
  await host.waitForFunction(()=>window.coopMessages.some(m=>m.type==='room-update'&&m.room?.players.length===2&&m.room.players.every(p=>p.ready)))
  await send(host,{type:'start-game'})
  for (const [page,isHost,view] of [[host,true,hostView],[guest,false,guestView]]) {
    const {room,ticket}=await get(page,'game-started')
    await page.evaluate(({room,isHost,mode,ticket})=>window.mountRaidCoop({ticket,roomCode:room.code,players:room.players,connectionMode:mode,
      isHost,peerId:window.coopMessages.find(m=>m.type==='hello').peerId,socket:window.coopSocket}),{room,isHost,mode,ticket})
    await start(page,view)
  }
}
try{
  for(const view of ['chase','vertical','landscape']){
    if(!run('shared-'+view))continue
    const page=await open(view,'shared=coreLander&model=godGundam')
    await start(page,view)
    await begin(page)
    if(view==='chase') await isChase(page,1)
    await movement(page,page,0,view,'w',true)
    await movement(page,page,1,view,'ArrowUp',false)
    await page.close()
    console.log('shared screen',view,'passed')
  }
  for(const [mode,hostView,guestView] of [['local','chase','chase'],['online','landscape','chase'],['online','chase','vertical']]){
    if(!run([mode,hostView,guestView].join('-')))continue
    const host=await open(hostView,'network&model=godGundam')
    const guest=await open(guestView,'network&model=godGundam')
    await connect(host,guest,mode,hostView,guestView)
    await begin(host,true)
    await guest.waitForFunction(()=>window.coopRefs.phaseRef.current==='playing' && !window.coopRefs.stageEntryRef.current,undefined,{timeout:120000})
    if(guestView==='chase') {await isChase(host,1);await isChase(guest,1)}
    await movement(host,host,0,hostView,'w',guestView==='chase')
    if (mode === 'online' && guestView === 'chase') {
      const guestId = await guest.evaluate(() => window.coopRefs.multiplayerSessionRef.current.peerId)
      await guest.evaluate(() => window.coopSocket.close())
      await guest.waitForFunction(id => {
        const session = window.coopRefs.multiplayerSessionRef.current
        return session && session.peerId !== id && !session.rejoinUntil
      },guestId,{timeout:25000})
      await host.waitForFunction(id => {
        const session = window.coopRefs.multiplayerSessionRef.current
        return session && !session.rejoinUntil && session.players.length === 2 && session.players.every(p => p.id !== id)
      },guestId)
      console.log('Resumed guest and host in the same sortie')
    }
    await movement(host,guest,1,guestView,'w',false)
    if(guestView==='chase') {
      const [h,g]=await Promise.all([coords(host),coords(guest)])
      assert.ok(Math.abs(h[1].climb-g[1].climb)<18,'Guest prediction diverged from host altitude')
    }
    await guest.close()
    await host.close()
    console.log(mode,hostView,guestView,'passed')
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
}
