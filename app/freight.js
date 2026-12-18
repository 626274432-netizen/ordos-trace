// A symbolic delivery lane. No coordinates or travel time are inferred.
const freightLane = (() => {
  const wheel = (x) => `<g transform="translate(${x} 41)">
    <circle r="7.1" fill="#143a35"/><circle r="4.4" fill="#fffaea"/>
    <path d="M-3 0h6M0-3v6" stroke="#8aa49a" stroke-width="1.6" class="reefer-rim"/>
    <circle r="1.8" fill="#123e36"/></g>`
  const truck = `<svg class="reefer" viewBox="0 0 107 49" fill="none" aria-hidden="true">
    <ellipse cx="57" cy="45" rx="48" ry="3.3" fill="#123e36" opacity=".15"/>
    <g class="reefer-air" stroke="#579987" stroke-width="2.3" stroke-linecap="round"><path d="M5 21h7M1 29h11M8 37h4"/></g>
    <path fill="#183f38" d="M16 33h85v9H16z"/>
    <rect x="16.5" y="2" width="57.5" height="34" rx="3" fill="#fffeef" stroke="#135748" stroke-width="2.2"/>
    <path fill="#e4f1e8" d="M18 33Q42 20 73 20v15H18z"/>
    <path fill="#008468" d="M18 27q16 6 34 0l21-6v6q-39 12-55 6z"/>
    <path fill="#e9af48" d="M18 31q24 6 55-2v5H18z"/>
    <path d="M45 7v16m-7-12 14 8m0-8-14 8m4-11 3 3 3-3m-6 14 3-3 3 3m-10-8 4-1-1-4m12 7-4 1 1 4m-1-12-1 4 4 1m-14 2 4 1-1 4" stroke="#00795d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path fill="#006b57" stroke="#0b4a40" stroke-width="2.2" d="M76 12h12q4 0 6 4l6 11 3 2v11H75z"/>
    <path fill="#bde7db" d="M81 15h8l6 11H81z"/><path fill="#f2f8f1" d="M81 15h5l-5 8z"/>
    <path fill="#dfab45" d="M78 7h9l2 4H78zM96 31h6v4h-6z"/>
    <path stroke="#fff1cd" stroke-width="1.7" d="M81 30h5"/>
    <rect x="98" y="37" width="7" height="5" rx="1.5" fill="#163c33"/>
    <path stroke="#cb5537" stroke-width="3.5" d="M17 37v5"/>
    ${wheel(30)}${wheel(64)}${wheel(89)}
  </svg>`
  // Layered steppes stretch with the track. Village and sun keep their proportions.
  const hills = `<svg class="freight-hills" viewBox="0 0 900 73" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#d5e7e1" d="M0 54Q125 20 271 54T609 47 900 29V73H0Z"/>
    <path fill="#c8dcd1" d="M0 66Q94 47 225 58T459 50 670 43 900 51V73H0Z"/>
    <path fill="#efe2ba" d="M0 56Q103 70 240 51T536 56 779 49 900 44V73H0Z"/>
    <path fill="#9dc1a6" d="M0 43Q99 65 222 57T428 62 648 64 900 51V73H0Z"/>
    <path fill="#579883" d="M0 60Q95 53 216 64T470 65 670 66 900 59V73H0Z"/>
    <path d="M0 67Q104 61 222 68 T380 69M608 70Q749 59 900 64" stroke="#e8f0d5" fill="none" stroke-width="1.4"/>
  </svg>`
  const scenery = `<svg class="freight-hamlet" viewBox="0 0 176 65" aria-hidden="true">
    <g fill="none" stroke-linecap="round" stroke="#7a9e90" stroke-width="1.6"><path d="M82 22q7-1 11 4 3-6 10-6M113 12q7 0 10 4 3-5 10-5M143 26q5 0 8 3 3-4 7-4"/></g>
    <g fill="#fff9e7" stroke="#7b9d84" stroke-width="1.3" stroke-linejoin="round">
      <path d="M84 52v-9q18-16 37 0v9z"/><path d="M44 51V38q25-20 49 0v13z"/>
      <path d="M61 29l8-3 8 3-2 2H62z"/>
    </g>
    <path d="M44 38h49m0 5h28" stroke="#c29459" stroke-width="2.2"/>
    <path fill="#628675" d="M64 41h10v10H64zm37 5h6v6h-6zM24 53l14-31 3 31z"/>
    <path d="M36 53l4-37 1 37" fill="#88ab8a"/><path d="M39 19l14 4-15 2z" fill="#d1a155"/>
    <path d="M10 57q34-8 66-5t66 3" fill="#508975"/>
  </svg>`
  return function lane(status) {
    return `<div class="freight-view" data-freight="${status}" aria-hidden="true">
      <div class="freight-sun"></div>${hills}${scenery}
      <div class="freight-road"><div class="freight-trail"><div class="freight-marker">${truck}</div></div></div>
    </div>`
  }
})()

function toggleFreight(button) {
  const stopped = button.closest(".pl-route").classList.toggle("stop-drive")
  button.setAttribute("aria-label", stopped ? "播放配送示意动画" : "暂停配送示意动画")
}
