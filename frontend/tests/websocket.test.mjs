// The connection of the notifications (src/hooks/useWebSocket.js) against a pretend server
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

const { notificationsClient, REFUSED } = await load("export { notificationsClient, REFUSED } from './hooks/useWebSocket.js'")

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))
/** Ends the client whatever state it is in, so a failed test does not keep it reconnecting. */
const stop = (client) => Promise.race([client.deactivate({ force: true }), sleep(200)])

/** Answers each CONNECT as `answer` says: 'accept', or the message of an ERROR frame. */
function pretendServer(answer) {
  const sockets = []
  const socket = () => {
    const ws = { url: 'pretend', binaryType: 'arraybuffer', readyState: 0 }
    ws.close = () => {
      if (ws.readyState === 3) return
      ws.readyState = 3
      ws.onclose?.({ code: 1000, reason: '', wasClean: true })
    }
    ws.send = (data) => {
      const frame = typeof data === 'string' ? data : new TextDecoder().decode(data)
      if (frame.startsWith('DISCONNECT')) { // leaving: the receipt, then the server closes
        const receipt = /receipt:([^\n]*)/.exec(frame)?.[1]
        if (receipt) ws.onmessage?.({ data: `RECEIPT\nreceipt-id:${receipt}\n\n\x00` })
        ws.close()
        return
      }
      if (!frame.startsWith('CONNECT')) return
      if (answer === 'accept') {
        ws.onmessage?.({ data: 'CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\x00' })
      } else {
        ws.onmessage?.({ data: `ERROR\nmessage:${answer}\ncontent-length:0\n\n\x00` })
        ws.close() // the server closes after an ERROR frame
      }
    }
    sockets.push(ws)
    setTimeout(() => { ws.readyState = 1; ws.onopen?.({}) }, 0)
    return ws
  }
  return { sockets, socket }
}

test('a refused login is not tried again: the same token would be refused again', async () => {
  const server = pretendServer(REFUSED)
  const client = notificationsClient({ token: 'expired', socket: server.socket, reconnectDelay: 20 })
  client.activate()
  try {
    await sleep(300)
    assert.equal(server.sockets.length, 1)
    assert.equal(client.active, false)
  } finally {
    await stop(client)
  }
})

test('a connection that drops, or a server error, is tried again', async () => {
  const server = pretendServer('accept')
  const client = notificationsClient({ token: 'valid', socket: server.socket, reconnectDelay: 20 })
  client.activate()
  try {
    await sleep(50)
    assert.equal(client.connected, true)
    server.sockets[0].close() // the server restarted
    await sleep(150)
    assert.ok(server.sockets.length >= 2)
    assert.equal(client.connected, true)
  } finally {
    await stop(client)
  }

  const failing = pretendServer('Failed to send message')
  const other = notificationsClient({ token: 'valid', socket: failing.socket, reconnectDelay: 20 })
  other.activate()
  try {
    await sleep(200)
    assert.ok(failing.sockets.length >= 2)
  } finally {
    await stop(other)
  }
})
