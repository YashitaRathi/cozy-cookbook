import { randomInt } from 'node:crypto'
import nodemailer from 'nodemailer'

export function mailer(env) {
  const user = env.SMTP_USER?.trim()
  const pass = env.SMTP_PASS?.replace(/\s/g, '')
  if (!user || !pass) {
    if (env.NODE_ENV === 'production') return null
    return async (email, purpose, code) =>
      console.log('Local development only', email, purpose, code)
  }
  const smtp = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  return async (email, purpose, code) => {
    const reset = purpose === 'reset'
    const action = reset ? 'reset your password' : 'verify your email'
    await smtp.sendMail({
      from: { name: 'Cozy Cookbook', address: user },
      to: { address: email },
      subject: reset ? 'Reset your Cozy Cookbook password' : 'Verify your Cozy Cookbook email',
      text: `Enter this code in Cozy Cookbook to ${action}.\n\n${code}\n\nIt expires in 10 minutes. Never share this code. If you didn't request it, you can ignore this email.`,
    })
  }
}

// One process owns the cookbook. Restarting also expires pending challenges.
const pending = new Map()
let budget = 0,
  renew = 0,
  daily = 0,
  tomorrow = 0
export function challenge(send, email, purpose, code, eligible = true) {
  const now = Date.now()
  const key = purpose + ':' + email
  const item = pending.get(key)
  if (code !== undefined) {
    if (!item?.eligible || now >= item.expires || item.remaining <= 0 || !eligible)
      return { error: 'Request a new code and try again.' }
    item.remaining--
    if (item.code !== code)
      return { error: 'That code is incorrect. Check your latest email or request a new code.' }
    pending.delete(key)
    return null
  }
  if (!send) return { error: 'Email delivery is not configured. Please try again later.' }
  const result = { pending: true }
  if (item && now < item.retry) return result
  if (now >= renew) {
    budget = 0
    renew = now + 60000
  }
  if (now >= tomorrow) {
    daily = 0
    tomorrow = now + 86400000
  }
  if (daily >= 400) return { error: 'Email limit reached. Try again tomorrow.' }
  if (++budget > 20) return { error: 'Too many email requests. Try again in a minute.' }
  for (const [k, v] of pending) if (v.expires <= now) pending.delete(k)
  const entry = {
    eligible,
    code: String(randomInt(100000, 1000000)),
    expires: now + 600000,
    retry: now + 60000,
    remaining: 5,
  }
  pending.set(key, entry)
  if (eligible) {
    daily++
    const delivery = send(email, purpose, entry.code)
      .then(() => result)
      .catch((err) => {
        console.error('Email delivery failed', String(err.code || 'SMTP_ERROR').slice(0, 30))
        if (pending.get(key) === entry) pending.delete(key)
        return { error: 'Could not send your code. Try again later.' }
      })
    // Recovery always returns immediately to avoid exposing account status.
    if (purpose !== 'reset') return delivery
  }
  return result
}
