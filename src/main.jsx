import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import App from './App.jsx'
import AdminProvider from './auth/AdminProvider.jsx'
import { SourceContext, StoreContext } from './data/hooks.js'
import { openDataSource } from './data/source.js'
import { legacyHashToRoute } from './lib/legacyHash.js'
import { loadSiteStyles } from './lib/siteStyles.js'
import WomProvider from './wom/WomProvider.jsx'

async function start() {
  // The data source first: Supabase must read any sign-in link in the address before it changes.
  const [source] = await Promise.all([openDataSource(), loadSiteStyles()])

  // Old links use #bingo; React Router uses #/bingo.
  const route = legacyHashToRoute(window.location.hash)
  if (route) window.history.replaceState(null, '', `#${route}`)

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <SourceContext.Provider value={source}>
        <StoreContext.Provider value={source.store}>
          <AdminProvider source={source}>
            <WomProvider>
              <HashRouter>
                <App />
              </HashRouter>
            </WomProvider>
          </AdminProvider>
        </StoreContext.Provider>
      </SourceContext.Provider>
    </StrictMode>,
  )
}

start()
