const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("")
function beast(cow, red = false) {
  return cow
    ? `<g fill="${red ? "#934928" : "#1b3238"}">
<path class="tailWave" d="M191 48Q225 44 220 92Q218 112 233 117L229 112L239 117Q238 110 230 104Q221 103 224 72Q225 40 194 37"/>
<path fill="#11292b" d="M80 84L94 110L91 130L102 159H88L77 130L65 97M173 82L172 114L163 153L158 159H173L184 119L199 91"/>
<path d="M32 52Q44 22 72 21L90 25Q126 33 166 23Q190 20 205 31Q220 39 211 74L207 93L213 116L206 135L205 154L208 163H192L196 156L199 120L180 105Q168 97 165 88Q141 104 93 95L78 105L68 123L69 147L73 163H56L60 152L56 115L50 93L41 98L35 89L29 91L20 72Z"/>
<path fill="${red ? "#bb6636" : "#3e5153"}" d="M51 37Q66 20 88 27Q125 36 167 25Q193 22 205 34L182 30Q160 35 154 59L150 41Q122 48 107 44L95 40L100 49Q74 32 62 50L51 67Z"/>
<path fill="#071f24" opacity=".63" d="M50 88L65 66L61 85Q86 77 91 54L90 76Q135 104 170 66Q165 82 189 90L197 111L176 96L165 88Q135 105 93 95L78 105L67 120L60 115Z"/>
${red ? '<path fill="#fff4de" d="M98 29L122 31Q114 57 128 74L121 99L96 95Q110 66 92 52ZM183 24Q218 23 214 63L196 67Z"/>' : ""}
<path d="M39 40Q14 35 9 58L12 71L1 87Q-1 99 18 100L39 84L53 57L67 54L74 43L45 49Z"/>
<path fill="#536364" d="M11 58L18 49L35 47L18 57L14 79L6 86L14 67ZM42 54L69 46L60 52L45 57Z"/>
<path fill="#dca86a" d="M17 46Q0 41 6 24Q9 40 27 39ZM33 43Q51 37 48 19Q62 35 40 49Z"/>
<path fill="#fff0c9" d="M35 43Q50 38 48 19Q55 39 35 43ZM6 24Q8 38 23 39L18 41Q4 38 6 24"/>
<path d="M-1 42Q10 41 14 51L5 51Z"/><path fill="#9f8270" d="M2 86Q16 83 19 96Q9 103 1 96Z"/>
<circle cx="6" cy="91" r="2"/><path stroke="#d09e59" stroke-width="2" d="M24 63l7 -2"/><circle cx="29" cy="63" r="1.1" fill="white"/>
<path d="M42 90Q69 60 54 36" fill="none" stroke="#cd5926" stroke-width="4"/><path fill="#ffbd55" d="M44 87l-6 9 10 3Z"/></g>`
    : `<g fill="#fff9df"><path fill="#b69c76" d="M55 76L50 123H43L41 68M99 66L117 95L111 123H104L106 98L84 80"/>
<path d="M16 40Q19 27 43 38L69 50Q78 45 90 49T116 50L135 38L130 54L121 60L129 76L123 72L119 85L121 97L110 110L107 126H100L102 107L108 95L90 83L80 92L78 88L69 94L70 89L51 88L43 92L38 123L29 124L33 88L24 74L22 61L17 56L8 60L1 55L11 43Z"/>
<path fill="#ddcba8" d="M28 46L55 41L42 50L38 64L52 54L44 76L57 63Q80 87 108 67L105 78L117 87L110 94L91 83L80 92L78 88L69 94L70 89L51 88L43 92L38 123L33 125L35 86L29 72Z"/>
<path fill="#e8d9b9" d="M11 56L10 73L16 65L18 72L22 55L30 45Z"/>
<path fill="#896141" d="M17 33Q37 -4 68 27Q44 15 24 39ZM24 36Q54 4 71 44Q52 21 31 42Z"/>
<path fill="#d3a96b" d="M17 33Q37 -4 68 27Q39 6 20 34ZM24 36Q54 4 71 44Q54 12 27 37Z"/>
<path d="M25 42L49 38Q45 50 25 42"/><path fill="#684733" d="M0 53L7 54L3 58ZM17 43l5 1 -5 2ZM28 125l3 -6h7v6ZM98 127l3 -6h7v6Z"/><path stroke="#c76632" fill="none" stroke-width="3" d="M23 67Q37 61 41 41"/><circle cx="26" cy="70" r="3" fill="#eda532"/></g>`
}
function tent(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="1" rx="65" ry="6" fill="#204f3a" opacity=".35"/><path fill="#fff7db" d="M-58 0V-32Q-38 -56 0 -57Q39 -56 58 -32V0Z"/><path fill="#c9c8ae" d="M0 -57Q39 -56 58 -32V0H25V-31Z"/><path d="M-58 -32H58M-58 -26H58M-58 -5H58M-12 -55H12" stroke="#ad5f33" stroke-width="3"/><path stroke="#325968" d="M-39 0V-32L-9 -55M37 0V-32L9 -55M0 -56V-81"/><path fill="#d85829" d="M0 -81l22 6 -22 4ZM-14 -53Q0 -67 14 -53Z"/><path stroke="#dc973b" stroke-width="3" fill="#463637" d="M-8 0v-23H7V0"/></g>`
}
function panorama(mobile = false) {
  let n = 9234,
    r = () => (n = (n * 16807) % 2147483647) / 2147483647,
    pick = (a) => a[Math.floor(r() * a.length)]
  return `<svg class="scape" viewBox="${mobile ? "700 0 800 310" : "0 0 1600 320"}" preserveAspectRatio="none" aria-hidden="true">
<defs>
<linearGradient id="sky" x2="0.2" y2="1"><stop stop-color="#9bcec8"/><stop offset=".56" stop-color="#ffefbf"/></linearGradient>
<linearGradient id="mist"><stop stop-color="#f9f6e8"/><stop offset=".21" stop-color="#f9f6e8" stop-opacity=".95"/><stop offset=".38" stop-color="#fff9e8" stop-opacity="0"/></linearGradient>
<linearGradient id="land" x2="0" y2="1"><stop stop-color="#609c49"/><stop offset=".78" stop-color="#0a664e"/></linearGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>
<path fill="url(#sky)" d="M0 0h1600v320H0Z"/><circle fill="#fff8ca" cx="1018" cy="98" r="72"/><circle fill="#ffda75" cx="1018" cy="98" r="61"/>
${times(15, (i) => `<path transform="translate(${r() * 1700 - 100} ${r() * 99 + 7}) scale(${r() + 0.25})" fill="#fffdf0" opacity="${r() * 0.45 + 0.45}" d="M-60 0L4 -4Q17 -12 37 -10Q62 -30 84 -14Q106 -16 116 -7L202 0Z"/>`)}
<path fill="#8db8b5" d="M0 127L389 141L491 96L520 106L629 70L697 92L725 86L841 128L917 108L966 120L1054 95L1107 99L1215 53L1270 71L1331 44L1409 85L1504 49L1600 89V210H0Z"/>
<path fill="#639698" d="M451 163L609 95L561 126L721 95L800 127L918 130L1067 107L1223 71L1190 96L1331 44L1280 89L1390 79L1433 93L1538 63L1600 79V182Z"/>
<path fill="#487e7b" d="M665 161L830 113L903 136L1114 104L1290 123L1410 81L1497 100L1600 65V180Z"/>
${ordosHorizon()}
<path fill="#e2b568" d="M0 165Q482 90 658 145Q734 109 876 150Q1042 106 1217 144Q1310 149 1400 118T1600 109V199H0Z"/>
<path fill="#ffdd91" d="M376 145Q537 101 658 145Q734 109 876 150Q730 119 723 147ZM1270 151Q1370 129 1400 118T1600 109Q1470 99 1401 143Z"/>
<path fill="#679849" d="M0 124Q223 183 419 153T820 160Q1012 131 1110 143Q1308 167 1600 117V320H0Z"/>
<path fill="#bed267" d="M0 151Q250 128 432 171Q588 114 887 167Q1021 158 1077 169Q797 183 765 240L0 250ZM1218 160Q1378 153 1600 128V198Z"/>
<path fill="#7eb8b1" stroke="#fff1bb" stroke-width="3" d="M897 156Q583 164 805 180T411 237L390 212Q874 201 770 185T897 156"/>
<path fill="#46834b" d="M0 127Q389 150 701 226Q820 172 1035 177Q1435 138 1600 188V320H0Z"/>
<path fill="#90af49" d="M0 149Q350 122 628 238Q895 147 1188 181L1600 150V275H0Z"/>
${times(85, (i) => `<path d="M${(r() * 1600) | 0} ${(180 + r() * 52) | 0}l${(r() * 57 + 3) | 0} -2 -12 3Z" fill="${pick(["#f8da73", "#528744", "#bdd358"])}" opacity=".55"/>`)}
${tent(867, 181, 0.4) + tent(795, 187, 0.67) + tent(1532, 167, 0.5)}
<path d="M689 179v-80l20 5 -19 5" stroke="#5d6554" stroke-width="2" fill="#e97438"/><path d="M689 116Q740 166 789 132M690 115Q651 162 613 147" stroke-dasharray="6 4" stroke="#ce6b36" stroke-width="5" fill="none"/>
<path d="M674 182L680 174L683 164L689 155L696 166L701 178L706 182" fill="#7e7158"/><path d="M678 178L697 174M683 167L694 166M685 162H691" stroke="#c8b485" stroke-width="3"/><path d="M688 123Q667 136 633 121Q655 139 688 127L695 167L699 158L695 135L713 146Z" fill="#3e90bb"/>
${times(22, (i) => `<g transform="translate(${i < 11 ? 499 + r() * 170 : 1360 + r() * 138},${176 + r() * 28}) scale(${0.09 + r() * 0.08})">${beast(false)}</g>`)}
<path fill="url(#land)" d="M0 169Q240 127 491 232Q620 260 753 222T1097 198Q1320 183 1600 211V320H0Z"/>
<path fill="#0c634a" d="M0 178Q441 162 657 268Q1214 263 1600 174V320H0Z"/>
${times(430, (i) => {
  let x = r() * 1600,
    y = 216 + r() * 70
  return `<path transform="translate(${x | 0} ${y | 0}) scale(${r() + 0.25})" fill="${pick(["#a0b74a", "#266f46", "#e2c850", "#064f43"])}" d="M0 0l-9 -11 10 7 -2 -16 6 15 10 -10 -9 15Z"/>`
})}
${[
  [1112, 60, 1.08, 1],
  [1327, 133, 0.78, 0],
  [937, 108, 1.01, 0],
  [1026, 153, 0.72, 0],
  [857, 166, 0.5, 0],
]
  .map(
    ([x, y, s, c]) =>
      `<g transform="translate(${x} ${y}) scale(${s})"><g class="heroHerd"><ellipse fill="#103e33" opacity=".55" cx="117" cy="${c ? 162 : 125}" rx="${c ? 108 : 75}" ry="5"/>${beast(c)}</g></g>`,
  )
  .join("")}
${times(150, (i) => {
  let x = r() * 1600,
    y = 248 + r() * 38,
    h = r() * 31 + 3
  return `<path stroke="#bad072" d="M${x | 0} ${y | 0}l-5 -${h | 0}"/><circle cx="${(x - 5) | 0}" cy="${(y - h) | 0}" r="${r() * 2.6}" fill="${pick(["#ffd051", "#fff5c7", "#ff9945"])}"/>`
})}
<g class="flock">${times(9, (i) => `<path d="M-12 -3Q-6 -4 0 1Q6 -6 11 -5L0 4Z" fill="#204e4b" transform="translate(${713 + r() * 200} ${21 + r() * 52}) scale(${0.35 + r() * 0.62}) rotate(-8)"/>`)}
</g><path fill="url(#mist)" d="M0 0h1600v320H0Z"/><path filter="url(#grain)" opacity=".125" d="M0 0h1600v320H0Z"/></svg>`
}
// 康巴什天际线，铜色曲面、扇形剧场与草原地平线。
function ordosHorizon() {
  return `<g class="skyline" transform="translate(579 26) scale(.81 .95)" opacity=".98">
   <defs>
    <linearGradient id="bronze" x1="0" y1="0" x2=".83" y2=".66"><stop stop-color="#f4c46c"/><stop offset=".44" stop-color="#d59249"/><stop offset=".8" stop-color="#ac5f33"/><stop offset="1" stop-color="#874b2f"/></linearGradient>
    <clipPath id="bronzeMask"><path d="M112 101C92 60 113 33 179 26C231 20 261 42 266 71C275 104 238 114 198 119L139 117Z"/></clipPath>
   </defs>
   <g fill="#56898a">${times(21, (i) => `<path d="M${i * 18} 121v-${((i * 191) % 43) + 12}h${((i * 86) % 7) + 9}V121Z"/>`)}</g>
   <path d="M0 118Q111 90 225 105T406 108V147H0Z" fill="#508179"/>
   <g transform="translate(-11 50)">
   <path fill="#426a69" d="M24 55V25H117V64H24Z"/>
   ${times(7, (i) => `<path d="M${7 + i * 12} 32Q${i * 12 + 13} ${12 - Math.sin(i * 0.5) * 22} ${i * 12 + 24} ${6 - Math.sin(i * 0.5) * 19}Q${i * 12 + 32} 11 ${i * 12 + 29} 26L${i * 12 + 27} 57L${i * 12 + 21} 59Z" fill="#ffebbd" stroke="#c59965" stroke-width="1.7"/>`)}
   <path d="M15 31Q62 17 111 27L112 33Q63 23 15 37Z" fill="#567879"/>
   <path d="M10 55H115V63H10Z" fill="#f6d899"/></g>
   <g clip-path="url(#bronzeMask)">
    <rect x="94" y="9" width="196" height="118" fill="url(#bronze)"/>
    ${times(24, (i) => `<path d="M94 ${17 + 4.3 * i}C137 ${40 + 4.5 * i} 210 ${-40 + 6.4 * i} 282 ${34 + 2.65 * i}" fill="none" stroke="#623e34" stroke-width="1.9" opacity=".7"/>`)}
    <path d="M113 105C169 82 189 100 203 129L112 123Z" fill="#284c48"/>
    <path d="M108 103Q185 65 209 124" fill="none" stroke="#f7cd7f" stroke-width="3"/>
    ${times(8, (i) => `<path d="M${122 + i * 10} 93v30" stroke="#ffc772"/>`)}
   </g>
   <g transform="translate(276 40)">
    <path fill="#41615b" d="M0 78V32L54 42L65 29L108 43V76Z"/>
    <path fill="#fbcb80" d="M0 29L53 38L65 25L106 36V50L65 40L54 53L0 43Z"/>
    <path fill="#ffeabb" d="M2 20L52 31L65 18L109 32L106 40L65 27L54 41L0 31Z"/>
    ${times(8, (i) => `<path d="M${i * 5 + 6} 44v30" stroke="#f9e4af" stroke-width="2"/>`)}
   </g>
   <path d="M0 113C107 95 137 119 246 109Q314 101 408 112L405 135H0Z" fill="#eacc85"/>
   <path d="M0 117C123 103 171 132 284 112L403 114V133H0Z" fill="#658777"/>
  </g>`
}
