// Who is signed in, for any component: const { isAdmin } = useAdmin()
import { createContext, useContext } from 'react'

/**
 * - canSignIn: false on the local copy, where everyone is an admin and the sign-in button is hidden
 * - signedIn, isAdmin: signed in, and listed in the admins table
 * - label, title: text and tooltip for the nav button
 * - dialog: "in" (sign in), "set" (choose a password) or null; openDialog(mode), closeDialog()
 * - signIn(name, password), setPassword(password), signOut(): throw if Supabase refuses
 */
export const AdminContext = createContext({
  canSignIn: false,
  signedIn: false,
  isAdmin: false,
  label: 'Admin',
  title: 'Admin sign in',
  dialog: null,
  openDialog() {},
  closeDialog() {},
  async signIn() {},
  async setPassword() {},
  async signOut() {},
})

export const useAdmin = () => useContext(AdminContext)
