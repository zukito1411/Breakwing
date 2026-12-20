import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import ts from 'typescript'

const sourceText = readFileSync(new URL('../src/components/games/raid/GradiusRaidRuntime.tsx', import.meta.url), 'utf8')
const source = ts.createSourceFile('GradiusRaidRuntime.tsx', sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
let raid, quick
function visit(node) {
  if (ts.isJsxOpeningElement(node)) {
    const props = node.attributes.properties
    if (props.some(p => ts.isJsxAttribute(p) && p.name.getText(source)==='ref' && p.initializer?.getText(source)==='{rootRef}')) raid=node
    if (props.some(p => ts.isJsxAttribute(p) && p.name.getText(source)==='className' && p.initializer?.getText(source)==='"raid__nuke-quick"')) quick=node
  }
  ts.forEachChild(node, visit)
}
visit(source)
assert.ok(raid && quick, 'could not find real gameplay and nuke controls')
const handler = (node, name) => {
  const prop=node.attributes.properties.find(p=>ts.isJsxAttribute(p) && p.name.getText(source)===name)
  assert.ok(prop && ts.isJsxAttribute(prop) && prop.initializer && ts.isJsxExpression(prop.initializer) && prop.initializer.expression, 'missing '+name)
  return prop.initializer.expression.getText(source)
}
const names=['onPointerDown','onPointerMove','onPointerUp','onPointerCancel','onLostPointerCapture','onPointerLeave']
const quickHandlers=quick.attributes.properties.find(ts.isJsxSpreadAttribute)
assert.equal(quickHandlers.expression.getText(source),'specialControls(0)')
const specialSource=readFileSync(new URL('../src/components/games/raid/epyon.ts', import.meta.url),'utf8')
const pressSource=specialSource.slice(specialSource.indexOf('export const EXCALIBUR_HOLD_MS'),specialSource.indexOf('export function startExcalibur'))
// Extract just the runtime callbacks being exercised. The fixture owns its
// pointer reset spy, independent of where the real reset hook is declared.
const runtime = source.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'GradiusRaid')
const inputSource = ['specialPilot', 'canPressSpecial', 'beginSpecial', 'pollSpecial'].map(name => {
  const statement = runtime.body.statements.find(node => ts.isVariableStatement(node)
    && node.declarationList.declarations.some(decl => decl.name.getText(source) === name))
  assert.ok(statement, 'missing ' + name)
  return statement.getText(source)
}).join('\n')
const pointerSource=sourceText.slice(sourceText.indexOf('  const specialControls='),sourceText.indexOf('  const transAm ='))
const obj=(node, props)=>props.map(name=>name+':'+handler(node,name)).join(',')
const harness = `
const stageEntryRef={current:0},schoolRef={current:null};
export const phaseRef={current:'playing'},sameScreenCoopRef={current:false},steeringPointerIdRef={current:null},moves=[],captures=[]
export let clears=0, launches=0
const isUiPointerTarget=target=>target==='button'
const updatePointer=(x,y,type)=>moves.push([x,y,type])
const clearPointer=()=>{clears++;steeringPointerIdRef.current=null}
${pressSource}
const useCallback=fn=>fn, foregroundDialog=()=>null
const phase={current:false},document={hidden:false},progressRef={},multiplayerSessionRef={current:null}
const carrierStopRef=phase, stageClearRef=phase,initialLaunchRef=phase,burstIntroRef=phase
export const playerRef={current:{hp:5}},remotePlayerRef={current:{hp:5}},actions=[]
const getPlayerCoreLanderCombatModel=p=>p.model
export const vibrations=[]
const comfort=()=>({pulse:true}), vibratePilot=kind=>vibrations.push(kind), playRaidCue=()=>{}
const specialPress=[new SpecialPress(),new SpecialPress()]
export const icon=(slot,state)=>specialPress[slot].icon(state)
export const progress=[null,null]
specialPress.forEach((press,i)=>press.onProgress=fraction=>progress[i]=fraction)
let now=0
const performance={now:()=>now}
const activateNuke=(who,slash=false)=>{launches++;actions.push([who,slash])}
${inputSource}
${pointerSource}
export const secondPilot=specialControls(1)
export const step=(ms)=>{now+=ms;pollSpecial(0);pollSpecial(1)}
export const raid={${obj(raid,names)}}
export const quick=${quickHandlers.expression.getText(source)}
`
const js=ts.transpileModule(harness,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const h=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const event=(id,target='screen')=>({pointerId:id,pointerType:'touch',button:0,detail:1,clientX:id*10,clientY:5,target,
  currentTarget:{setPointerCapture(id){h.captures.push(id)}},stopPropagation(){this.stopped=true},preventDefault(){this.prevented=true}})
const first=event(11), second=event(12,'button')
h.raid.onPointerDown(first)
assert.equal(h.steeringPointerIdRef.current,11)
assert.deepEqual(h.captures,[11])
h.quick.onPointerDown(second)
assert.equal(second.stopped,true)
assert.equal(second.prevented,true)
assert.equal(h.launches,1,'non-primary touch must activate immediately while steering')
h.raid.onPointerDown(second)
h.raid.onPointerMove(event(12))
h.raid.onPointerUp(second)
h.raid.onPointerCancel(second)
assert.equal(h.steeringPointerIdRef.current,11,'second finger interrupted steering')
assert.equal(h.clears,0)
h.quick.onClick(second)
assert.equal(h.launches,1,'pointer click must not activate twice')
h.quick.onClick({detail:0})
assert.equal(h.launches,2,'keyboard and assistive clicks must activate')
const rightClick=event(14,'button');rightClick.button=2
h.quick.onPointerDown(rightClick)
assert.equal(h.launches,2,'secondary mouse button must not activate')
h.raid.onPointerMove(event(11))
assert.equal(h.moves.length,2,'steering did not continue')
h.raid.onPointerDown(event(13))
assert.equal(h.steeringPointerIdRef.current,11,'second playfield finger stole steering')
h.raid.onPointerUp(first)
assert.equal(h.steeringPointerIdRef.current,null)
assert.equal(h.clears,1)
h.raid.onLostPointerCapture(first)
assert.equal(h.clears,1,'capture loss cleared twice')
h.playerRef.current.model='epyon'
assert.equal(h.icon(0),'dragon')
assert.equal(h.icon(0,{dragon:true}),'suit')
h.quick.onPointerDown(second)
h.step(2999)
assert.equal(h.progress[0],2999/3000)
assert.equal(h.icon(0),'excalibur')
assert.equal(h.icon(0,{dragon:true,excaliburCooldown:5}),'suit')
assert.equal(h.launches,2)
h.quick.onPointerUp(second)
assert.deepEqual(h.actions.at(-1),[h.playerRef.current,false])
h.quick.onPointerDown(second)
h.step(3000)
assert.deepEqual(h.actions.at(-1),[h.playerRef.current,true])
h.step(3000)
h.quick.onPointerUp(second)
h.quick.onClick(second)
assert.equal(h.launches,4,'one hold must not transform on release or repeat')
assert.deepEqual(h.vibrations,['charge'],'only a completed hold pulses, once')
h.quick.onPointerDown(second)
h.quick.onPointerCancel(second)
assert.equal(h.progress[0],null)
assert.equal(h.icon(0),'dragon')
h.step(3100)
assert.equal(h.launches,4)
h.sameScreenCoopRef.current=true
h.remotePlayerRef.current.model='epyon'
h.secondPilot.onPointerDown(second)
assert.equal(h.icon(1,{dragon:true}),'excalibur')
assert.equal(h.icon(0),'dragon')
h.quick.onPointerDown(first)
h.step(250)
assert.deepEqual(h.progress,[250/3000,250/3000])
h.quick.onPointerUp(first)
assert.deepEqual(h.progress,[null,250/3000])
h.step(2750)
assert.deepEqual(h.progress,[null,null])
assert.deepEqual(h.actions.slice(-2),[[h.playerRef.current,false],[h.remotePlayerRef.current,true]])
assert.match(sourceText,/\{nukeReady\s*&&\s*\(/,'quick control must only appear when ready')
assert.match(sourceText,/RAID_OTHER_ASSET_PATHS\.nukeMissile/,'quick control must use the nuke artwork')
const css=readFileSync(new URL('../src/landscape-ui.css',import.meta.url),'utf8')
const rule=css.match(/#root \.raid--landscape \.raid__nuke-quick\s*\{([^}]+)\}/)
assert.ok(rule,'missing landscape quick control rule')
for (const declaration of [/display:\s*inline-flex/,/right:/,/bottom:/,/opacity:\s*\.55/,/pointer-events:\s*auto/,/touch-action:\s*none/,/min-height:\s*60px/,/border-radius:\s*50%/]) assert.match(rule[1],declaration)
console.log('Landscape quick special and independent multitouch steering checks passed')


// Continuous third-person thumbstick movement uses the live control position
// each frame. A stationary finger still moves the pilot after pointermove.
const stickSource=readFileSync(new URL('../src/components/games/raid/chaseTouchStick.ts', import.meta.url),'utf8')
const stickCode=ts.transpileModule(stickSource,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText
const {ChaseTouchStick}=await import('data:text/javascript;base64,'+Buffer.from(stickCode).toString('base64'))
const stick=new ChaseTouchStick()
const ring={offsetWidth:110,dataset:{},style:{setProperty(){},removeProperty(name){delete this[name]}}}
const rect={left:18,top:36,width:844,height:390}
assert.equal(stick.begin(null,rect,100,300),false)
assert.equal(stick.begin(ring,rect,530,300),false)
assert.equal(stick.begin(ring,rect,100,112),false)
assert.equal(stick.begin(ring,rect,100,300),true)
assert.equal(ring.dataset.active,'true')
const center={x:50,y:53}
stick.move(102,298)
assert.deepEqual(stick.targetFor(center,12),center)
stick.move(118,300)
const fine=stick.targetFor(center,12).x-50
assert(fine>0 && fine<6)
stick.move(158,242)
const target={...stick.targetFor(center,12)}
assert(target.x>50 && target.y<53)
assert(Math.abs(Math.hypot(target.x-50,target.y-53)-12)<1e-7)
assert(stick.targetFor(target,12).x>target.x)
assert.deepEqual(stick.targetFor({x:95,y:14},12),{x:96,y:13})
stick.reset()
stick.move(90,310)
assert.deepEqual(stick.targetFor(center,12),center)
assert.equal(stick.active,false)
assert.equal(ring.dataset.active,undefined)
assert.equal(ring.style.left,undefined)
assert.equal(stick.begin(ring,rect,19,425),true)
assert.deepEqual(stick.targetFor(center,12),center)
stick.reset()
assert.equal(stick.begin(ring,rect,100,300,true,130),false)
for (const sensitivity of [70,130]) {
  assert.ok(stick.begin(ring,rect,720,300,true,sensitivity))
  stick.move(738,300)
  const delta=stick.targetFor(center,12).x-50
  assert.ok(sensitivity < 100 ? delta < fine : delta > fine)
  stick.reset()
}
console.log('Chase stick zone, response, held input, cancellation and edge limits passed')

// Exercise the actual browser poller, including a touch while the stick is held.
const bundle=await build({entryPoints:['src/controllers.ts'],bundle:true,write:false,format:'esm',
  banner:{js:`const document={hidden:false,hasFocus:()=>true}
    export const pads=[], sampledPulses=[]
    const navigator={getGamepads:()=>pads,vibrate:ms=>sampledPulses.push(ms)}`}})
const controls=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
assert.ok(await controls.vibrationSupported())
for (const kind of ['shield','charge','hull']) controls.vibratePilot(kind)
assert.deepEqual(controls.sampledPulses,[22,38,62])
const input=new controls.RaidControllerInput()
const pad={connected:true,mapping:'standard',index:0,axes:[.12,0],buttons:[{pressed:false}]}
controls.pads.push(pad)
const usingPad=()=>{input.poll();return controls.isControllerActive()}
assert.equal(usingPad(),false,'connection and drift must not hide controls')
pad.axes[0]=.8
assert.equal(usingPad(),true)
controls.markTouchInput()
assert.equal(usingPad(),false,'steady stick reclaimed touch')
pad.axes[0]=.4
assert.equal(usingPad(),false,'return to center reclaimed touch')
pad.axes[0]=0
pad.buttons[0].pressed=true
assert.equal(usingPad(),true)
controls.markTouchInput()
assert.equal(usingPad(),false,'held button reclaimed touch')
pad.axes[1]=-.8
assert.equal(usingPad(),true)
controls.pads.pop()
assert.equal(usingPad(),false,'disconnect must restore controls')
console.log('Controller activity, touch takeover and disconnect checks passed')

// Native Android may omit navigator.vibrate even on a phone with a motor.
const nativeBundle = await build({
  entryPoints:['src/controllers.ts'],bundle:true,write:false,format:'esm',
  banner:{js:'export const nativeCalls=[]; export const document={hidden:false}; const navigator={}'},
  plugins:[{name:'phone',setup(builder) {
    builder.onResolve({filter:/^@capacitor\/core$/},()=>({path:'phone',namespace:'mock'}))
    builder.onLoad({filter:/^phone$/,namespace:'mock'},()=>({contents:`
      export const Capacitor={getPlatform:()=>'android',isPluginAvailable:name=>name==='GameControllers'}
      export const registerPlugin=()=>({
        vibrationSupport:async()=>({available:true}),
        pulse:async params=>nativeCalls.push(params),
      })
    `}))
  }}],
})
const native = await import('data:text/javascript;base64,'+Buffer.from(nativeBundle.outputFiles[0].contents).toString('base64'))
assert.ok(await native.vibrationSupported())
native.vibratePilot('shield')
native.vibratePilot('hull')
native.document.hidden=true
native.vibratePilot('charge')
assert.equal(native.nativeCalls.length,2)
assert.ok(native.nativeCalls[1].strength > native.nativeCalls[0].strength)
assert.ok(native.nativeCalls[1].duration > native.nativeCalls[0].duration)
