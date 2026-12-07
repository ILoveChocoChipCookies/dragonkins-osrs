// Clan-wide lists: staff roles, team colours, clan symbols, skills and built-in memories.

/** Staff roles on the home page, highest first. board/config.staff has a list of names for each. */
export const STAFF_ROLES = [
  { id: 'owner', label: 'Owner' },
  { id: 'deputy', label: 'Deputy Owner' },
  { id: 'senior', label: 'Senior Administrator' },
  { id: 'admin', label: 'Administrator' },
]

/** Staff with a picture in the site's staff/ folder (name without spaces or symbols). */
export const STAFF_PICTURES = [
  'nellalove',
  'notamurderer',
  'heidentum',
  'nugget2707',
  'darkrising',
  'dekoet',
  'minferno',
  'catlovesfood',
  'ru5h',
]

/** The staff/ picture for a staff name, or "" when there is none. */
export function staffPictureFor(name) {
  const key = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
  return STAFF_PICTURES.find((pic) => key === pic || key.startsWith(pic)) || ''
}

/** Colours offered for teams and players. */
export const TEAM_COLORS = [
  '#d2483c',
  '#4a7ad6',
  '#4fa548',
  '#d9a52e',
  '#9a5cc6',
  '#d07a2c',
  '#3aa6a0',
  '#c94f86',
  '#7a8c2e',
  '#2e6e8c',
  '#b5651d',
  '#6a4fc9',
  '#e07070',
  '#5fb8d6',
  '#8fd16a',
  '#e8d25a',
  '#a0522d',
  '#708090',
  '#e39ad0',
  '#ffffff',
]

/** OSRS clan symbols a team or player can pick (stored in teamicons/*). */
export const CLAN_SYMBOLS = [
  'Arrows',
  'Axe and pickaxe',
  'Bob',
  'Bones',
  'Cabbage',
  'Comedy',
  'Compass',
  'Defence',
  'Dragon med helm',
  'Fish',
  'Heart',
  'Holy star of Saradomin',
  'Hunter',
  'Icon of Guthix',
  'Iron',
  'Mask',
  'Party hat',
  'Rake and spade',
  'Ring',
  'Robin hat',
  'Rose',
  'Skull',
  'Swords',
  'Tragedy',
  'Ultimate iron',
  'Unholy symbol of Zamorak',
  'Wizard hat',
]

export const clanSymbolUrl = (symbol) =>
  'https://oldschool.runescape.wiki/images/Clan_symbol_-_' + symbol.replace(/ /g, '_') + '.png'

/** OSRS skills, as Skill of the Week titles. */
export const SKILLS = [
  'Attack',
  'Strength',
  'Defence',
  'Ranged',
  'Prayer',
  'Magic',
  'Runecraft',
  'Construction',
  'Hitpoints',
  'Agility',
  'Herblore',
  'Thieving',
  'Crafting',
  'Fletching',
  'Slayer',
  'Hunter',
  'Mining',
  'Smithing',
  'Fishing',
  'Cooking',
  'Firemaking',
  'Woodcutting',
  'Farming',
  'Sailing',
]

/** Photos in the site's memories/ folder, shown before the ones admins upload. */
export const BUILT_IN_MEMORIES = [
  { src: 'memories/m01.jpg', cap: 'Corporeal Beast mass trip' },
  { src: 'memories/m02.jpg', cap: 'Clan group trip, May 2025' },
  { src: 'memories/m03.jpg', cap: 'Out in the ice with the crew' },
  { src: 'memories/m04.jpg', cap: 'Corp cave crew, June 2025' },
  { src: 'memories/m05.jpg', cap: 'Clan outing in the snow' },
  { src: 'memories/m06.jpg', cap: 'Big clan meetup' },
  { src: 'memories/m07.jpg', cap: 'Gathering at the notice board' },
  { src: 'memories/m08.jpg', cap: 'Hanging out with Weety' },
  { src: 'memories/m09.jpg', cap: 'Saurfang and friends' },
  { src: 'memories/m10.jpg', cap: 'Another Corp mass' },
  { src: 'memories/m11.jpg', cap: 'Corp with Nella Love and the team' },
  { src: 'memories/m12.jpg', cap: 'Clan trip in the caves' },
  { src: 'memories/m13.jpg', cap: 'Cave adventures' },
  { src: 'memories/m14.jpg', cap: "BB Divine's Armadyl crossbow drop" },
]
