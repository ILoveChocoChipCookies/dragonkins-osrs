// Discord links: the clan's invite, and the channel shown as a chat on the home page (WidgetBot).
import { DISCORD_CHAT } from '../config.js'

/** An invite link: https://discord.gg/code or https://discord.com/invite/code. */
export const DISCORD_INVITE =
  /^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/[A-Za-z0-9-]{2,40}\/?$/

export const isDiscordInvite = (link) => DISCORD_INVITE.test(link || '')

const CHANNEL = /^\d{5,25}\/\d{5,25}$/

/** The chat channel to show: board/config.chat, else the site setting. "" for none. */
export function chatChannel(configChat, siteChat = DISCORD_CHAT) {
  const channel = configChat || siteChat
  return CHANNEL.test(channel) ? channel : ''
}

/** The channel ("serverId/channelId") in a pasted channel link; "" for blank; null if it isn't one. */
export function chatChannelFromLink(text) {
  const value = String(text || '').trim()
  if (!value) return ''
  const match =
    /discord(?:app)?\.com\/channels\/(\d{5,25})\/(\d{5,25})/.exec(value) ||
    /^(\d{5,25})\/(\d{5,25})$/.exec(value)
  return match ? `${match[1]}/${match[2]}` : null
}

/** The link admins see for a channel. */
export const chatChannelLink = (channel) =>
  channel ? `https://discord.com/channels/${channel}` : ''
