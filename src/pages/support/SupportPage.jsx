import { Link } from 'react-router'
import { DISCORD_LOGO } from '../../components/discordLogo.js'
import { useDoc } from '../../data/hooks.js'
import { cleanBoardConfig } from '../../data/schema.js'
import { isDiscordInvite } from '../../lib/discord.js'
import { siteAsset } from '../../lib/siteAssets.js'

/** The Support page: donating to the clan coffer, and boosting the Discord server. */
export default function SupportPage() {
  const config = useDoc('board/config', cleanBoardConfig)
  const invite = isDiscordInvite(config.discord) ? config.discord : ''

  return (
    <div id="v-support">
      <section className="sup">
        <h2>Support the clan</h2>
        <p className="sub">Two easy ways to help keep Dragonkins active and fun.</p>
        <div className="supg">
          <article className="sc">
            <div className="hd">
              <span className="ico" style={{ background: '#0f3158' }}>
                <svg viewBox="36 46 60 54" aria-hidden="true">
                  <g stroke="#1e1208" strokeWidth="3" fill="#f0c846">
                    <ellipse cx="66" cy="86" rx="26" ry="10" />
                    <ellipse cx="66" cy="74" rx="26" ry="10" />
                    <ellipse cx="66" cy="62" rx="26" ry="10" />
                  </g>
                </svg>
              </span>
              <h3>Donate to the clan coffer</h3>
            </div>
            <h4>Why donate?</h4>
            <p>
              Donations go straight to clan events and activities. The GP stays in the clan coffer
              until it&apos;s full, and anything over the cap is moved to a separate account and
              kept for the clan.
            </p>
            <p>
              <span className="cap">Coffer cap: 50m GP</span>
            </p>
            <p>Donations help keep the clan positive and active, and every little bit helps.</p>
            <h4>How to donate</h4>
            <ol className="howto">
              <li>
                <span className="st">
                  Enter the clan hall portal, south-east of the Grand Exchange.
                </span>
                <img
                  className="shot"
                  src={siteAsset('images/sup-portal.jpg')}
                  alt="In-game view of the clan hall portal next to the Grand Exchange, with Enter Clan hall portal highlighted"
                />
              </li>
              <li>
                <span className="st">
                  Go to the second hall of the clan hall and use the clan coffer, opposite the bank.
                </span>
                <img
                  className="shot"
                  src={siteAsset('images/sup-coffer.jpg')}
                  alt="In-game view inside the clan hall, with Use Clan Coffer highlighted on the golden chest"
                />
              </li>
            </ol>
          </article>
          <article className="sc boost">
            <div className="hd">
              <span className="ico" style={{ background: '#5865f2' }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="#fff">
                  <path d={DISCORD_LOGO} />
                </svg>
              </span>
              <h3>Boost our Discord</h3>
            </div>
            <h4>Why boost the server?</h4>
            <p>
              Boosting the Dragonkins Discord unlocks perks for the whole clan, and gives boosters
              perks of their own.
            </p>
            <ul className="perks2">
              <li>
                <b>Unlock perks for the community</b>
                <span>
                  Each boost raises the server&apos;s boost level, unlocking more emoji slots,
                  higher audio quality, larger uploads, and custom server banners and invite links.
                </span>
              </li>
              <li>
                <b>Show your support</b>
                <span>Boosting is a way to show appreciation for a community you enjoy.</span>
              </li>
              <li>
                <b>Boosters get perks</b>
                <span>
                  Booster roles, access to special channels and other extras make boosting
                  rewarding.
                </span>
              </li>
              <li>
                <b>Help the server grow</b>
                <span>More boosts mean higher tiers, more perks and more members joining.</span>
              </li>
            </ul>
            <h4>Boost Dragonkins</h4>
            <img
              className="shot"
              src={siteAsset('images/sup-boost.jpg')}
              alt="Discord boost screen for Dragonkins - OSRS, showing 4 boosts and level 1"
            />
            {invite ? (
              <a className="bbtn" id="boostBtn" href={invite} target="_blank" rel="noopener">
                Open the Dragonkins Discord
              </a>
            ) : (
              <Link className="bbtn" id="boostBtn" to="/discord">
                Open the Dragonkins Discord
              </Link>
            )}
          </article>
        </div>
      </section>
    </div>
  )
}
