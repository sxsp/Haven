// Dopame platform adaptations for the app page.
//
// - The runtime has no WebRTC: hide every voice/screen-share entry point so
//   nobody can start a call that cannot connect. The scripts stay loaded, so
//   references such as `new VoiceManager(...)` keep working.
// - External links open in the system browser through acde:open instead of
//   navigating the app window (which has no address bar).
// - Hide network/update admin panels that cannot work inside a packaged app
//   (self-update, DDNS, tunnel, FCM, extension updates).
// - Mark the one-time promos as seen so they stop covering the sidebar.

const flags = {
  haven_desktop_promo_dismissed: '1',
  haven_ab_promo_nodisplay: '1',
  haven_recovery_notice_v1: '1',
}
for (const [key, value] of Object.entries(flags)) {
  try { if (localStorage.getItem(key) === null) localStorage.setItem(key, value) } catch { /* storage unavailable */ }
}
// Let the app's one-time legacy-pref migration run again so these flags reach
// the server-side prefs even for browsers that already migrated once.
try { localStorage.removeItem('haven_promo_prefs_migrated') } catch { /* storage unavailable */ }

// Use the bundled Twemoji COLR font for emoji. The runtime's font renderer
// cannot draw the bitmap color format some Linux emoji fonts (Noto Color
// Emoji) use, and logs `Unsupported output_color_type` for every glyph on
// every frame; COLR draws as vector layers instead. Only when the user has
// not picked an emoji style explicitly.
try {
  if (!localStorage.getItem('haven-emoji-style')) {
    localStorage.setItem('haven-emoji-style', 'twemoji')
    document.documentElement.setAttribute('data-emoji-style', 'twemoji')
  }
} catch { /* storage unavailable */ }

const style = document.createElement('style')
style.textContent = `
  /* No WebRTC in the Dopame runtime. */
  #voice-bar, #voice-panel, #voice-settings-panel, #voice-join-btn,
  #voice-join-mobile, #voice-active-indicator, #right-sidebar-voice,
  #voice-mute-btn, #voice-deafen-btn, #voice-mute-btn-header,
  #voice-deafen-btn-header, #voice-btn, #voice-record-bar,
  .voice-controls, .sb-sidebar { display: none !important; }
  label.checkbox-row:has(#new-channel-voice) { display: none !important; }
  #update-banner { display: none !important; }

  /* The runtime's scroller paints children past the card edge while the
     profile editor is scrolled. Force a paint clip on the two profile
     surfaces so nothing can render outside the rounded card. */
  #rename-modal .modal {
    padding: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  #rename-modal .profile-modal-scroll {
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    box-sizing: border-box;
    overflow-x: hidden;
    overflow-y: auto;
    padding: 1.75rem;
    border-radius: 0.75rem;
    contain: paint;
    overscroll-behavior: contain;
    clip-path: inset(0 round 0.75rem);
  }
  .profile-popup { contain: paint; overscroll-behavior: contain; }

  /* The Dark Souls (Embers) theme animates three full-window gradients;
     the runtime repaints them on every frame and drops the sign-in page to
     ~40fps. Keep the static campfire glow, drop the flicker. */
  [data-theme="darksouls"] .fx-ds-fireline,
  [data-theme="darksouls"] .fx-ds-ambient,
  [data-theme="darksouls"] .fx-main-layer,
  [data-theme="darksouls"] .main::before,
  [data-theme="darksouls"] .main::after,
  [data-theme="darksouls"] .sidebar::after { animation: none !important; }
  /* The ember canvas is a fixed full-window layer; the runtime paints it
     over the page (opaque black) instead of behind it. Hide the canvas and
     keep the static glow gradients. */
  #fx-ds-embers { display: none !important; }
  /* The settings header is a sticky opaque band; the runtime paints its
     square corners over the modal's rounded top. Round the band itself (and
     the bottom of the layout) instead of relying on the parent clip. */
  #settings-modal .settings-header { border-radius: 0.75rem 0.75rem 0 0; }
  #settings-modal .settings-layout {
    border-radius: 0 0 0.75rem 0.75rem;
    overflow: hidden;
  }

  /* Packaged app: these admin panels manage the host machine or download
     updates; neither exists here. */
  [data-target="section-update"], [data-target="section-extension-updates"],
  [data-target="section-tunnel"], [data-target="section-push"],
  [data-target="section-large-server"], [data-target="section-call-settings"],
  [data-target="section-desktop-app"], [data-target="section-connectivity"],
  #section-update, #section-extension-updates, #section-tunnel, #section-push,
  #section-large-server, #section-call-settings, #section-desktop-app,
  #section-connectivity { display: none !important; }
`
document.head.appendChild(style)

let openLink = null
import('acde:open')
  .then((module) => { openLink = module.open || module.default || null })
  .catch(() => { /* not running in Dopame (plain browser preview) */ })

document.addEventListener('click', (event) => {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!anchor) return
  let url
  try { url = new URL(anchor.getAttribute('href'), location.href) } catch { return }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return
  if (url.origin === location.origin) return
  event.preventDefault()
  event.stopPropagation()
  if (openLink) openLink({ kind: 'open-link', url: url.href }).catch(() => {})
  else window.open(url.href, '_blank', 'noopener,noreferrer')
}, true)
