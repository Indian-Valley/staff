import { createStore } from '@/lib/createStore'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AuthClient } from '@supabase/auth-js'
import { AppState } from 'react-native'

// The anon key is public by design (it's also in the customer app). The server decides what
// a signed-in user may do; staff access needs app_metadata.role = 'staff' on their account.
const SUPABASE_URL = 'https://odpdzsilykpoghnlmdgc.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kcGR6c2lseWtwb2dobmxtZGdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzY4OTAwODgsImV4cCI6MjA1MjQ2NjA4OH0.biu_8eoqtMdC_pFAf4tXggYMonU25aPPh6JteHpF9DM'

const SESSION_KEY = 'sb-odpdzsilykpoghnlmdgc-auth-token' // what supabase-js calls it

// Only Supabase's sign-in part: everything else goes through our own server. The session is kept
// in AsyncStorage, so the till stays signed in.
const auth = new AuthClient({
    url: `${SUPABASE_URL}/auth/v1`,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    storageKey: SESSION_KEY,
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
})

AppState.addEventListener('change', state => {
    if (state === 'active') auth.startAutoRefresh()
    else auth.stopAutoRefresh()
})

const isStaff = user => user?.app_metadata?.role === 'staff'

const NO_MATCH = 'That email and password don\'t match. Check them and try again.'
const NOT_STAFF = 'This account does not have staff access. Ask the manager to enable it.'

// Whether someone is signed in. The root layout shows the sign-in page when nobody is.
const signedIn = createStore(false)
export const useSignedIn = signedIn.use

// Reading the session from storage for every request takes a while on the till, so it's remembered.
let session = null
auth.onAuthStateChange((event, latest) => {
    session = latest
    if (event === 'SIGNED_OUT') signedIn.set(false)
})

/**
 * Carries on with the session from last time. It's read straight from storage, as Supabase would
 * first replace one that's out of date, and the app shouldn't wait for that (or need to be online)
 * to open. If it can't be replaced any more, Supabase signs out.
 */
export async function restoreSession() {
    try {
        const saved = JSON.parse(await AsyncStorage.getItem(SESSION_KEY))
        signedIn.set(isStaff(saved?.user))
    } catch (error) {
        console.log('Failed to read the session', error)
    }
}

/** Throws an error whose message can be shown if they can't be signed in. */
export async function signIn(email, password) {
    const { data, error } = await auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error.code === 'invalid_credentials'? new Error(NO_MATCH) : error
    if (!isStaff(data.user)) {
        await signOut() // the server would refuse them everything
        throw new Error(NOT_STAFF)
    }
    signedIn.set(true)
}

/** Only on this device: other tills may be using the same account. */
export async function signOut() {
    const { error } = await auth.signOut({ scope: 'local' })
    if (error) throw error
}

export async function getStaffEmail() {
    const { data } = await auth.getSession()
    return data.session?.user.email ?? ''
}

const SPARE_SECONDS = 60

/** The current access token, or null when signed out. An expired one is replaced first. */
export async function getAccessToken() {
    if (session?.expires_at > Date.now() / 1000 + SPARE_SECONDS) return session.access_token
    try {
        const { data } = await auth.getSession()
        return data.session?.access_token ?? null
    } catch (error) {
        console.log('Failed to read the session', error)
        return null
    }
}
