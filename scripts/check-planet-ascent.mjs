import assert from 'node:assert/strict'

// Drive the actual clear and entry branches. Inspect both sides of the
// handoff, including the projected fighter, which can leave the frustum
// even when its simulation position stays inside the playfield.
export async function checkPlanetAscent(page,output,view) {
  for (const planet of [5,10]) for (const mode of ['campaign','bossRush','endless']) {
    const route = await page.evaluate(async ({planet,mode})=>{
      const {r,reset,actions,background,ships}=window.campaignReview
      const {JOURNEY_CLEAR_SECONDS,getRaidStageEntrySeconds}=await import('/src/components/games/raid/journey.ts')
      reset(planet,'capture')
      const stage=mode==='endless'?3:planet
      const next=mode==='bossRush'?planet+5:stage+1
      r.stageRef.current=r.waveRef.current=stage
      r.raidModeRef.current=mode
      const pilot=r.playerRef.current
      pilot.x=37;pilot.y=74
      const coop=mode==='bossRush'
      if(coop) {
        r.sameScreenCoopRef.current=r.coOpRunRef.current=true
        r.remotePlayerRef.current={...structuredClone(pilot),x:68,y:87}
      }
      const second=r.remotePlayerRef.current
      // Endless selects its planet from the current encounter.
      if(mode==='endless') {
        actions.draw(46000)
        r.journeyStageAgeRef.current+=4
      }
      const boss=r.enemiesRef.current.find(e=>e.isBoss)
      boss.hp=0;boss.defeatTimer=JOURNEY_CLEAR_SECONDS
      r.pendingNextStageRef.current=next
      r.stageClearRef.current=JOURNEY_CLEAR_SECONDS
      const seconds=getRaidStageEntrySeconds(next,mode)
      const dt=1/60
      let step=0
      const samples=[]
      for(const at of [0,.45*JOURNEY_CLEAR_SECONDS,JOURNEY_CLEAR_SECONDS-dt,JOURNEY_CLEAR_SECONDS+dt,JOURNEY_CLEAR_SECONDS+seconds*.98]){
        while(step<Math.round(at/dt)){actions.update(dt);step++}
        actions.draw(50000+1000*step*dt)
        const camera=ships.chase
        const position=p=>{
          const projected=camera?camera.pilot(p):p
          return [projected.x,projected.y]
        }
        const air=background.landscapeAtmosphere
        samples.push({stage:r.stageRef.current,phase:background.journey.phase,
          altitude:air.surface.parameters.uniforms.uAltitude,alpha:background.journey.worldAlpha,
          ships:second?[position(pilot),position(second)]:[position(pilot)],
          y:pilot.y,wing:second?.y,sun:camera?background.bearing.x:null})
      }
      actions.sync()
      return {stage,next,samples}
    },{planet,mode})
    const [start,rising,exit,entry,end]=route.samples
    assert.equal(start.stage,route.stage)
    assert.equal(rising.phase,'ascent')
    assert.ok(rising.altitude>start.altitude && rising.alpha>0 && rising.alpha<1)
    assert.equal(exit.alpha,0)
    assert.equal(entry.stage,route.next)
    for (const {ships} of route.samples) for(const [x,y] of ships)
      assert.ok(x>0&&x<100&&y>0&&y<100,'Pilot left frame '+JSON.stringify({mode,planet,x,y}))
    for(let i=0;i<exit.ships.length;i++) {
      const [x,y]=exit.ships[i], [u,v]=entry.ships[i]
      assert.ok(Math.hypot(u-x,v-y)<1,'Orbital handoff moved the fighter')
    }
    if(view==='chase')assert.ok(Math.abs(exit.sun-entry.sun)<5,'Stellar bearing jumped')
    assert.ok(Math.abs(end.y-82)<.1)
    if(mode==='bossRush')assert.ok(Math.abs(end.wing-84)<.1)
    console.log('Verified ascent',view,planet,mode)
    if(mode==='campaign')await page.screenshot({path:output+'/orbit-'+view+'-'+planet+'.png'})
  }
}
