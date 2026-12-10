import { randomBytes } from 'node:crypto'
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure'

const url = process.argv[2]
if (!url) {
  console.error('usage: smoke-test.mjs <relay-url>')
  process.exit(2)
}

const secret = generateSecretKey()
const pubkey = getPublicKey(secret)
const content = `quantbit-smoke ${randomBytes(8).toString('hex')}`
const event = finalizeEvent(
  { kind: 1059, created_at: Math.floor(Date.now() / 1000), tags: [['p', pubkey]], content },
  secret,
)

const subscription = `smoke-${randomBytes(4).toString('hex')}`
const socket = new WebSocket(url)
let published = false

const timer = setTimeout(() => finish(`timeout after 15s (${url})`, 1), 15_000)

function finish(message, code) {
  clearTimeout(timer)
  try {
    socket.close()
  } catch {
    // already closed
  }
  if (code === 0) {
    console.log(`PASS ${message}`)
  } else {
    console.error(`FAIL ${message}`)
  }
  process.exit(code)
}

socket.addEventListener('open', () => {
  socket.send(JSON.stringify(['EVENT', event]))
})

socket.addEventListener('error', () => finish(`websocket error (${url})`, 1))

socket.addEventListener('message', (message) => {
  let payload
  try {
    payload = JSON.parse(String(message.data))
  } catch {
    return
  }
  const [verb] = payload
  if (verb === 'OK' && payload[1] === event.id) {
    if (payload[2] !== true) {
      finish(`relay rejected the event: ${payload[3] ?? 'no reason'}`, 1)
      return
    }
    published = true
    socket.send(JSON.stringify(['REQ', subscription, { ids: [event.id] }]))
    return
  }
  if (verb === 'EVENT' && payload[1] === subscription && payload[2]?.id === event.id) {
    finish(`published and read back event ${event.id} on ${url}`, 0)
    return
  }
  if (verb === 'EOSE' && payload[1] === subscription && published) {
    finish(`relay accepted the event but did not return it on ${url}`, 1)
    return
  }
  if (verb === 'NOTICE') {
    finish(`relay notice: ${payload[1]}`, 1)
  }
})

socket.addEventListener('close', () => {
  if (!published) finish(`connection closed before the event was accepted (${url})`, 1)
})
