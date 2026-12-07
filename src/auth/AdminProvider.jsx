import { useEffect, useMemo, useRef, useState } from 'react'
import { AdminContext } from './admin.js'
import { adminEmailFor, adminNameOf } from './adminNames.js'

/**
 * Keeps track of the signed-in admin. `source` comes from openDataSource(): on the local copy
 * (no Supabase client) everyone is an admin, so every tool can be tried.
 */
export default function AdminProvider({ source, children }) {
  const { client, store, signInLink } = source
  const [user, setUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(!client)
  const [staff, setStaff] = useState(null)
  const [dialog, setDialog] = useState(null)
  const lastUserId = useRef(undefined)

  useEffect(() => {
    if (!client) return undefined
    let active = true
    // Sign-in changes can come close together; only the newest check may set the state.
    let latest = 0

    async function refresh(session) {
      const nextUser = session?.user ?? null
      if (nextUser?.id === lastUserId.current) return
      lastUserId.current = nextUser?.id
      const run = ++latest
      setUser(nextUser)
      setStaff(null)
      const admin = await store.isAdmin()
      if (!active || run !== latest) return
      setIsAdmin(admin)
      if (!nextUser) return
      try {
        const reply = await client
          .from('admins')
          .select('name,role')
          .eq('email', nextUser.email)
          .maybeSingle()
        if (active && run === latest && reply.data?.name) setStaff(reply.data)
      } catch {
        // The name is only for show; the email-based name is used instead.
      }
    }

    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setDialog('set')
      // Supabase asks not to call it again from inside this callback, so wait a moment.
      setTimeout(() => refresh(session), 0)
    })
    // Arrived from an invite or reset email: Supabase has signed them in, now they choose a password.
    if (signInLink) {
      client.auth.getSession().then(({ data: { session } }) => {
        if (active && session) setDialog('set')
      })
    }
    return () => {
      active = false
      lastUserId.current = undefined
      data.subscription.unsubscribe()
    }
  }, [client, store, signInLink])

  const value = useMemo(() => {
    const name = staff?.name || adminNameOf(user)
    return {
      canSignIn: !!client,
      signedIn: !!user,
      isAdmin,
      label: user
        ? staff?.name
          ? staff.name + (staff.role === 'owner' ? ' · Owner' : '')
          : name
        : 'Admin',
      title: user ? `Signed in as ${name}. Click to sign out.` : 'Admin sign in',
      dialog,
      openDialog: setDialog,
      closeDialog: () => setDialog(null),
      async signIn(username, password) {
        const { error } = await client.auth.signInWithPassword({
          email: adminEmailFor(username),
          password,
        })
        if (error) throw error
      },
      async setPassword(password) {
        const { error } = await client.auth.updateUser({ password })
        if (error) throw error
      },
      async signOut() {
        await client.auth.signOut()
      },
    }
  }, [client, user, staff, isAdmin, dialog])

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}
