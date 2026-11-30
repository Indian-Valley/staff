import { AppState } from 'react-native'
import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

// The anon key is public by design (it's also in the customer app). The server decides what
// a signed-in user may do; staff access needs app_metadata.role = 'staff' on their account.
const SUPABASE_URL = 'https://odpdzsilykpoghnlmdgc.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kcGR6c2lseWtwb2dobmxtZGdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzY4OTAwODgsImV4cCI6MjA1MjQ2NjA4OH0.biu_8eoqtMdC_pFAf4tXggYMonU25aPPh6JteHpF9DM'

// The session is kept in AsyncStorage, so the till stays signed in across restarts.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
    }
})

AppState.addEventListener('change', (state) => {
    if (state === 'active') {
        supabase.auth.startAutoRefresh()
    } else {
        supabase.auth.stopAutoRefresh()
    }
})

export function isStaff(user) {
    return user?.app_metadata?.role === 'staff'
}

// The current access token, or null when signed out. getSession() refreshes an expired token.
export async function getAccessToken() {
    try {
        const { data } = await supabase.auth.getSession()
        return data?.session?.access_token ?? null
    } catch (err) {
        console.log('Failed to read auth session', err)
        return null
    }
}
