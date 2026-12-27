import ENDPOINTS from '@/apiManager/EndPoints'
import { getAccessToken } from '@/lib/auth'
import EventSource from 'react-native-sse'

const BASE_URL = 'https://indian-valley-server.onrender.com'

// Long enough for the server to start up, if it has been asleep.
const TIMEOUT = 60_000

/**
 * Sends a request as the signed-in member of staff; the server checks that they are one. Gives the
 * server's answer, or throws an error whose message can be shown to staff.
 */
async function request(method, url, body) {
    const token = await getAccessToken()

    const giveUp = new AbortController()
    const timer = setTimeout(() => giveUp.abort(), TIMEOUT)

    let answer
    try {
        const response = await fetch(BASE_URL + url, {
            method,
            signal: giveUp.signal,
            headers: {
                ...(token && { Authorization: `Bearer ${token}` }),
                ...(body && { 'Content-Type': 'application/json' })
            },
            body: body && JSON.stringify(body)
        })
        answer = await response.json()
    } catch (error) {
        console.log(`${method} ${url} failed`, error)
        // The server always answers in JSON, so anything else came from in between.
        throw new Error('Can\'t reach the server. Check the connection.')
    } finally {
        clearTimeout(timer)
    }

    if (answer?.error) throw new Error(answer.error)
    return answer
}

const APIMethods = {
    get: (url) => request('GET', url),
    post: (url, data) => request('POST', url, data),
    patch: (url, data) => request('PATCH', url, data),
    delete: (url) => request('DELETE', url),

    // It can't change its headers once connected, so the caller passes a fresh token each time it
    // (re)connects. See services/live.js.
    events: (token) => new EventSource(BASE_URL + ENDPOINTS.EVENTS(), {
        headers: { Authorization: `Bearer ${token}` },
        timeoutBeforeConnection: 0,
        pollingInterval: 2_000 // when the server closes it, which it does to restart
    })
}

export default APIMethods
