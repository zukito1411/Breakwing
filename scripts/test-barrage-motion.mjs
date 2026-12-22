import assert from 'node:assert/strict'
import { build } from 'esbuild'

const {outputFiles:[code]} = await build({
  stdin:{ contents:`
    export { BarrageMotion, castingBarrage } from './src/components/games/raid/barrageMotion'
    export { getInitialPlayer, getShipByKey } from './src/components/games/raid/state'
    export { ChaseView } from './src/components/games/raid/chaseView'
    export { ChaseFlight } from './src/components/games/raid/chaseFlight'
    export { animateStageClearPlayer } from './src/components/games/raid/mechanics'
    export { drawRaidPlayer } from './src/components/games/raid/playerRender'
    export { buildMechHull } from './src/components/games/raid/mechBody'
    export { rigMechHull, poseMechHull } from './src/components/games/raid/mechHullRig'
    export { bindLiveHulls } from './src/components/games/raid/liveHullBridge'
    export { GOD_GUNDAM_BARRAGE_DURATION_SECONDS as duration } from './src/components/games/raid/constants'
  `, resolveDir:process.cwd() },
  bundle:true, write:false, platform:'node', format:'esm',
  define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'},
})
const { BarrageMotion, castingBarrage, ChaseView, ChaseFlight, getInitialPlayer,
  getShipByKey, drawRaidPlayer, bindLiveHulls, animateStageClearPlayer, duration,
  buildMechHull, rigMechHull, poseMechHull } =
  await import('data:text/javascript;base64,'+Buffer.from(code.text).toString('base64'))

// Intercept the real player draw at the renderer boundary. A streak or a
// translucent extra cannot stand in for the registered player hull.
const draws = []
bindLiveHulls({ submitHull(draw) { draws.push(draw); return true } })
const ctx = { canvas:{dataset:{raidDpr:'1'}}, save(){}, restore(){}, globalAlpha:1,
  getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}) }
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6, a+' vs '+b)
const ship = getShipByKey('coreLander')
for (const model of ['godGundam','spiegel']) {
  const rig=rigMechHull(buildMechHull(model==='spiegel',null,false))
  for (const [w,h,landscape,chase] of [[390,844,false,false],[390,844,true,false],
      [1920,1080,false,true],[844,390,false,true]]) {
    const motion = new BarrageMotion()
    const player = getInitialPlayer(ship,model)
    player.x=50; player.y=78
    const flight = new ChaseFlight(), view = chase ? new ChaseView(flight) : undefined
    if(view) {
      flight.begin(player,1,true)
      view.update(100,1,player,false,false,false,0,undefined,undefined,w/h)
    }
    const pilot=view ? view.pilot(player) : player
    const toX=x=>x*w/100, toY=y=>y*h/100
    const homeX=toX(pilot.x), homeY=toY(pilot.y)
    const boss={x:50,y:28,id:5,hp:200,isBoss:true,radius:12,vx:0,vy:0}
    const targets=view ? view.list([boss],'enemy') : [boss]
    const b={model,seed:12,casterIsGuest:model==='spiegel',targetId:5,duration}
    assert.equal(castingBarrage(b,!b.casterIsGuest),null)
    assert.equal(castingBarrage(b,b.casterIsGuest),b)
    const sample=(active,foes=targets,rocks=[],shots=[],reduced=false)=>
      motion.sample(active,pilot,foes,rocks,shots,w,h,landscape,view,reduced)
    const moves=new Set(), sides=new Set()
    const initial=structuredClone(player)
    for(let frame=0;frame<=duration*60;frame++) {
      const age=frame/60
      const pose=sample({...b,age})
      assert.ok(pose.x>0 && pose.x<w && pose.y>0 && pose.y<h)
      assert.ok(pose.depth>=.82 && pose.depth<=1.95 && pose.scale>.4 && pose.scale<=1.23)
      moves.add(pose.strike.move)
      sides.add(pose.strike.side)
      if(age===0 || age===duration) {
        close(pose.x,homeX); close(pose.y,homeY)
        close(pose.scale,1); close(pose.strike.blend,0)
      }
      if(age>=.3 && age<duration-.3) {
        assert.equal(pose.strike.blend,1)
        if(view) assert.ok(pose.depth>1)
      }
      draws.length=0
      drawRaidPlayer(ctx,pilot,'playing',toX,toY,w,age*1000,'pilot',undefined,model,
        null,null,0,0,false,landscape,undefined,false,ctx,view?h:0,false,0,pose)
      assert.equal(draws.length,1)
      const hull=draws[0]
      assert.equal(hull.id,'pilot')
      assert.equal(hull.key,model)
      assert.equal(hull.pilot,true)
      assert.equal(hull.alpha,1)
      assert.equal(hull.strike,pose.strike)
      assert.equal(hull.escortRange,view?pose.depth:undefined)
      close(hull.x,pose.x); close(hull.y,pose.y)
      poseMechHull(rig,hull,chase,0,age)
      for (const {local} of rig.transforms) assert.ok(local.elements.every(Number.isFinite))
      assert.ok(rig.frame.visible && rig.head.visible && rig.chest.visible)
    }
    assert.deepEqual(player,initial)
    assert.ok(moves.has(model==='spiegel'?'spin':'uppercut1') && sides.size===2)

    // Losing a lock or having only a destructible hazard must keep the
    // pilot visible, with a continuous return on early completion.
    const edge={x:99,y:1,hp:1}
    const a=sample({...b,seed:13,age:1},[],[edge])
    const c=sample({...b,seed:13,age:1.01},[{...boss,hp:0}],[],[{...edge,x:1,kind:'squidBubble'}])
    assert.ok(a.x>w*.6 && a.y<h*.5 && c.x>0 && Math.abs(c.x-a.x)<w*.4)
    const last=sample({...b,seed:13,age:1.02},[])
    pilot.barrageRecovery=5
    const returning=sample(null)
    close(last.x,returning.x); close(last.y,returning.y)
    pilot.barrageRecovery=4.88
    const halfway=sample(null)
    close(halfway.x,(last.x+homeX)/2); close(halfway.y,(last.y+homeY)/2)
    animateStageClearPlayer(pilot,.13,50)
    assert.equal(sample(null),undefined)
    assert.equal(sample({...b,age:2},targets,[],[],true),undefined)
  }
}
bindLiveHulls(null)
console.log('Barrage motion passed for both pilots, four viewports, interrupted attacks, and full-opacity live hulls.')
