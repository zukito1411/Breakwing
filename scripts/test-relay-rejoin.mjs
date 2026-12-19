import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'

const port = 19876
const relay = spawn(process.execPath, ['server/raid-relay.mjs'], { env: {...process.env, PORT: String(port)} })
const sockets = []
async function client() {
  const ws = new WebSocket('ws://127.0.0.1:' + port)
  sockets.push(ws)
  const inbox = []
  ws.onmessage = e => inbox.push(JSON.parse(e.data))
  const next = async type => {
    for (let i = 0; i < 200; i++) {
      const index = inbox.findIndex(m => m.type === type)
      if (index >= 0) return inbox.splice(index,1)[0]
      await wait(20)
    }
    throw new Error('No ' + type + ' received, got ' + inbox.map(m=>m.type))
  }
  const {peerId} = await next('hello')
  return {ws, peerId, next, send: (type, data={})=>ws.send(JSON.stringify({type,...data}))}
}
try {
  await wait(550)
  const host = await client()
  const guest = await client()
  host.send('create-room', {name:'A',shipKey:'rocket'})
  const roomCode = (await host.next('room-created')).room.code
  guest.send('join-room',{roomCode,name:'B',shipKey:'coreLander',visualShipKey:'epyon'})
  await guest.next('room-joined')
  host.send('set-ready',{ready:true})
  guest.send('set-ready',{ready:true})
  while (!(await host.next('room-update')).room.players.every(p=>p.ready)) {}
  await wait(70)
  host.send('start-game')
  assert.equal((await host.next('game-started')).ticket, undefined)
  const {ticket} = await guest.next('game-started')
  assert.ok(ticket)
  guest.ws.close()
  await host.next('peer-reconnecting')
  const returned = await client()
  returned.send('resume-room',{roomCode,token:'wrong'})
  await returned.next('error')
  returned.send('resume-room',{roomCode,token:ticket})
  const restored = await returned.next('room-resumed')
  assert.notEqual(restored.ticket,ticket)
  assert.equal(restored.room.players[1].visualShipKey,'epyon')
  assert.equal(restored.room.players[1].id,returned.peerId)
  assert.equal(restored.room.players[0].id,host.peerId)
  returned.send('game-message',{payload:{type:'input',input:{seq:71}}})
  assert.equal((await host.next('game-message')).from,returned.peerId)
  returned.ws.close()
  await host.next('peer-reconnecting')
  const stale = await client()
  stale.send('resume-room',{roomCode,token:ticket})
  await stale.next('error')
  stale.send('resume-room',{roomCode,token:restored.ticket})
  await stale.next('room-resumed')
  stale.send('leave-room')
  await stale.next('left-room')
  console.log('Guest ticket privacy, reservation, rotation, pilot restoration and resumed input passed')
} finally {
  for (const ws of sockets) ws.close()
  relay.kill()
}
