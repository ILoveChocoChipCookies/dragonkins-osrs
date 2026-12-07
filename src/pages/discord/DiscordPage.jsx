import { useState } from 'react'
import { useAdmin } from '../../auth/admin.js'
import { useDoc, useStore } from '../../data/hooks.js'
import { cleanBoardConfig } from '../../data/schema.js'
import {
  chatChannel,
  chatChannelFromLink,
  chatChannelLink,
  isDiscordInvite,
} from '../../lib/discord.js'
import { DISCORD_LOGO } from '../../components/discordLogo.js'

const SAVE_REFUSED = 'Only the board owner or editors can change the board.'

/** The Discord page: the invite link, and admin forms for the invite and the home page chat. */
export default function DiscordPage() {
  const store = useStore()
  const { isAdmin } = useAdmin()
  const config = useDoc('board/config', cleanBoardConfig)
  const invite = isDiscordInvite(config.discord) ? config.discord : ''
  const channel = chatChannel(config.chat)

  /** Saves board/config with some fields changed. Returns false if the database refused. */
  async function saveConfig(changes) {
    try {
      await store.set('board/config', { ...config, ...changes })
      return true
    } catch {
      return false
    }
  }

  return (
    <div id="v-discord">
      <section className="dc">
        <div className="dcbadge" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d={DISCORD_LOGO} />
          </svg>
        </div>
        <h2>Join our Discord</h2>
        <p className="sub">
          The Dragonkins Discord is where we plan boss trips, announce events and chat between
          sessions.
        </p>
        {invite ? (
          <>
            <a className="dcbtn" id="dcBtn" href={invite} target="_blank" rel="noopener">
              Join the Dragonkins Discord
            </a>
            <p className="dclink" id="dcText">
              {invite}
            </p>
          </>
        ) : (
          <span className="dcnone" id="dcNone">
            The invite link is coming soon. Ask a clan admin in game for now.
          </span>
        )}
        <ul className="perks">
          <li>
            <b>Event news</b>
            <span>Bingo updates, start times and prize announcements.</span>
          </li>
          <li>
            <b>Team channels</b>
            <span>Plan with your bingo team and share your drops.</span>
          </li>
          <li>
            <b>Find a group</b>
            <span>Look for bossing, raids and skilling partners.</span>
          </li>
        </ul>
        {isAdmin && (
          <>
            <InviteForm key={config.discord} saved={config.discord} save={saveConfig} />
            <ChatForm key={channel} channel={channel} save={saveConfig} />
          </>
        )}
      </section>
    </div>
  )
}

function InviteForm({ saved, save }) {
  const [value, setValue] = useState(saved)
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    const link = value.trim()
    if (link && !isDiscordInvite(link)) {
      setMessage(
        "That doesn't look like a Discord invite link. It should start with https://discord.gg/",
      )
      return
    }
    const ok = await save({ discord: link })
    // On success the form is redrawn with the new link, so this message is only seen on failure.
    setMessage(ok ? '' : SAVE_REFUSED)
  }

  return (
    <form className="dcadmin" id="dcAdmin" onSubmit={submit}>
      <label htmlFor="dcIn" style={{ marginTop: 0 }}>
        Admin: Discord invite link
      </label>
      <div className="r">
        <input
          type="text"
          id="dcIn"
          placeholder="https://discord.gg/yourcode"
          inputMode="url"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="btn gold">Save link</button>
      </div>
      {message && (
        <p className="dclink" id="dcMsg">
          {message}
        </p>
      )}
    </form>
  )
}

function ChatForm({ channel, save }) {
  const [value, setValue] = useState(chatChannelLink(channel))
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    const next = chatChannelFromLink(value)
    if (next === null) {
      setMessage(
        "That isn't a Discord channel link. Right-click the channel in Discord and choose Copy Link.",
      )
      return
    }
    const ok = await save({ chat: next })
    setMessage(ok ? '' : SAVE_REFUSED)
  }

  return (
    <form className="dcadmin" id="chatAdmin" onSubmit={submit}>
      <label htmlFor="chatIn" style={{ marginTop: 0 }}>
        Admin: Discord channel for the home page chat
      </label>
      <div className="r">
        <input
          type="text"
          id="chatIn"
          placeholder="https://discord.com/channels/123…/456…"
          inputMode="url"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="btn gold">Save channel</button>
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--mute)' }}>
        In Discord, right-click the channel and choose Copy Link, then paste it here. The WidgetBot
        bot must be added to the server first (widgetbot.io). Leave blank and save to hide the chat.
      </p>
      {message && <p className="dclink">{message}</p>}
    </form>
  )
}
