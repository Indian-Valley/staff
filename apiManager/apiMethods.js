import EventSource from 'react-native-sse'

import ENDPOINTS from './EndPoints'
import { getAccessToken } from '@/lib/supabase'

const BASE_URL = 'https://indian-valley-server.onrender.com'
// const BASE_URL = 'http://192.168.1.33:3000'


class APIMethods {
    // Every request carries the signed-in staff member's token; the server checks the staff role.
    static async apiRequest(method, url, body = {}) {
        const token = await getAccessToken()
        const headers = {}
        if (token) headers.Authorization = `Bearer ${token}`

        const hasBody = Object.keys(body).length > 0
        if (hasBody) headers['Content-Type'] = 'application/json'

        const res = await fetch(BASE_URL + url, {
            method,
            headers,
            ...(hasBody ? { body: JSON.stringify(body) } : {})
        })
        return res.json()
    }

    static get(url) {
        return this.apiRequest('GET', url)
    }

    static post(url, data) {
        return this.apiRequest('POST', url, data)
    }

    static put(url, data) {
        return this.apiRequest('PUT', url, data)
    }

    static patch(url, data) {
        return this.apiRequest('PATCH', url, data)
    }

    static delete(url) {
        return this.apiRequest('DELETE', url)
    }

    // SSE can't change its headers once connected, so the caller passes a fresh token each
    // time it (re)connects. See app/(tabs)/_layout.jsx.
    static events(token) {
        return new EventSource(BASE_URL + ENDPOINTS.EVENTS(), {
            headers: {
                'Content-Type': 'text/event-stream',
                Authorization: `Bearer ${token}`
            },
            method: 'GET',
            pollingInterval: 25000
        })
    }
}


export default APIMethods
