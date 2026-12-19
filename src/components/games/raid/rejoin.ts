import type { RaidMultiplayerSession } from './types'

// Keep the same simulation and sequence numbers. Only replace the transport
// after the relay has confirmed the private ticket and the original room.
export function resumeGuest(session: RaidMultiplayerSession, connected: () => void, expired: () => void) {
  let stopped = false
  let attempt: WebSocket | undefined
  let timer = 0
  const cancel = () => {
    stopped = true
    clearTimeout(timer)
    clearTimeout(deadline)
    attempt?.close()
  }
  const deadline = window.setTimeout(() => { cancel(); expired() }, Math.max(0, (session.rejoinUntil ?? 0) - Date.now()))
  function reconnect() {
    if (stopped) return
    let socket: WebSocket
    try { socket = new WebSocket(session.socket.url) }
    catch { timer = window.setTimeout(reconnect, 1000); return }
    attempt = socket
    timer = window.setTimeout(() => socket.close(), 3000)
    socket.onclose = () => {
      clearTimeout(timer)
      if (!stopped) timer = window.setTimeout(reconnect, 750)
    }
    socket.onopen = () => socket.send(JSON.stringify({ type: 'resume-room', roomCode: session.roomCode, token: session.ticket }))
    socket.onmessage = event => {
      if (stopped) return
      let message
      try { message = JSON.parse(event.data) } catch { return }
      if (message?.type === 'error') { socket.close(); return }
      if (message?.type !== 'room-resumed' || message.room?.code !== session.roomCode ||
        !message.room.players?.some((p: { id: string; host: boolean }) => !p.host && p.id === message.peerId)) return
      socket.onopen = socket.onclose = socket.onmessage = null
      attempt = undefined
      cancel()
      session.peerId = message.peerId
      session.ticket = message.ticket
      session.players = message.room.players
      session.socket = socket
      connected()
    }
  }
  timer = window.setTimeout(reconnect, 450)
  return cancel
}
