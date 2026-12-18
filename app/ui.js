const paths = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  map: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  role: "M3 7h18v14H3zM9 7V4h6v3M3 12q9 4 18 0m-9 0v3",
  scan: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20M8 8h8m-8 8h8",
  full: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  down: "M6 9l6 6 6-6",
  right: "M9 6l6 6-6 6",
  back: "M20 12H4m6-6-6 6 6 6",
  close: "M5 5l14 14M5 19 19 5",
  settings: "M3 6h9m4 0h5M3 12h2m4 0h12M3 18h10m4 0h4M12 4h4v4h-4zM5 10h4v4H5zM13 16h4v4h-4z",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  farm: "M2 12 5 6l7-3 7 3 3 6M4 12v9h16v-9M8 21v-8h8v8M8 13l8 8m0-8-8 8M11 8h2",
  box: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l9 5v4",
  truck:
    "M2 17V5h12v12H8M2 17h2M14 9h5l3 4v4h-2m-4 0h-2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  snow: "M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1",
  people: "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a7 7 0 0 1 14 0M16 4q6 3 0 8m2 3q4 1 4 6",
  time: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6",
  check: "M4 12l5 5 11-11",
  plus: "M12 4v16M4 12h16",
  chart: "M4 19V9m8 10V4m8 15v-6",
  play: "M6 4l13 8-13 8Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  doc: "M5 3h10l4 4v14H5zM9 11h6m-6 4h6",
  bell: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0",
  store: "M4 12v9h16v-9M2 10l3-7h14l3 7q-3 5-7 0-3 5-6 0-4 5-7 0M9 21v-6h6v6",
  cow: "M7 7Q2 7 2 3Q1 10 6 10l1 7q5 8 10 0l1-7q5 0 4-7-2 5-5 4Q12 4 7 7M9 12h.1m6 0h.1M8 18q4-4 8 0",
  leaf: "M3 22l13-13M6 18Q0 5 20 3q1 20-14 15",
}
function ic(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
const logo = `<svg width="42" height="42" viewBox="0 0 48 48"><circle cx="24" cy="24" r="23" fill="#047960"/><circle cx="24" cy="15" r="6" fill="#ffce65"/><path d="M5 25Q16 12 28 25Q13 22 8 30M13 36Q23 18 43 21Q27 25 18 40M25 40Q33 29 43 28Q34 31 32 38" fill="#fffeeb"/></svg>`
const btn = (txt, act, cls = "btn", icon = "") =>
    `<button class="${cls}" onclick="${act}">${icon ? ic(icon) : ""}${txt}</button>`,
  tag = (s, c = "") => `<span class="tag ${c}">${s}</span>`,
  more = (act, s = "查看全部") => btn(s + ic("right", 14), act, "link"),
  head = (s, r = "") => `<div class="between head"><h3>${s}</h3>${r}</div>`,
  panel = (s, c, r = "", cls = "") => `<section class="panel ${cls}">${head(s, r)}${c}</section>`,
  seg = (items, active, action) =>
    `<div class="seg">${items.map((s, i) => btn(s, action + "(" + i + ")", i === active ? "on" : "")).join("")}</div>`,
  select = (items, current, handler) =>
    `<select onchange="${handler}(+this.value)">${items.map((s, i) => `<option value="${i}" ${i === current ? "selected" : ""}>${s}</option>`).join("")}</select>`,
  bar = (v, max, c = "var(--green)") =>
    `<div class="bar"><i style="width:${pct(v, max)};background:${c}"></i></div>`,
  dot = (s, c = "var(--green)") => `<span class="dot" style="--tone:${c}">${s}</span>`,
  empty = (s) => `<div class="empty">${s}</div>`,
  kv = (x, y) => `<div class="between kv"><span>${x}</span><b>${y}</b></div>`,
  tones = ["#00856d", "#388ccc", "#df9639", "#148f9a", "#8174c4"],
  roleNames = ["牧民端", "收购企业", "屠宰企业", "销售端"],
  roleIcons = ["farm", "people", "box", "store"]
function nav() {
  return `<header class="mast"><div class="wrap line"><button class="brand" onclick="go(0)">${logo}${title}</button><nav aria-label="主导航">
${btn("数据驾驶舱", "go(0)", page === 0 ? "active" : "", "grid")}${btn("产销地图", "go(1)", page === 1 ? "active" : "", "map")}
<div class="anchor">${btn("角色工作台" + ic("down", 14), "toggleRoles(event)", page === 2 ? "active" : "", "role")}<div id="roles" hidden>${roleNames.map((x, i) => btn(x, "roleGo(" + i + ")", "", roleIcons[i])).join("")}</div></div>
${btn("管理后台", "go(3)", page === 3 ? "active" : "", "settings")}</nav>
<div class="tools line"><button class="finder-trigger" title="查询批次" aria-label="查询批次" onclick="openFinder()">${ic("search", 19)}</button><button title="全屏展示" onclick="fullscreen()">${ic("full", 19)}</button>${btn("扫码体验", "sampleCodes()", "btn", "scan")}</div></div></header>`
}
function smooth(a) {
  return a
    .map(([x, y], i) => {
      if (!i) return "M" + x + "," + y
      let [x0, y0] = a[i - 1],
        d = (x - x0) * 0.43
      return "C" + (x0 + d) + "," + y0 + " " + (x - d) + "," + y + " " + x + "," + y
    })
    .join(" ")
}
function metrics(a, homeStrip = false) {
  if (homeStrip)
    return `<div class="estate-kpis">${a
      .map(
        ([icon, name, num, u, sub, act]) =>
          `<button class="metric estate-cell" onclick="${act}">
      <div class="line">${ic(icon, 18)}${name}${ic("right", 14)}</div>
      <div class="big">${fmt(num)}<small>${u}</small></div>
      <div class="sub">${sub}</div>
      ${InsightDetails.accent(icon)}
    </button>`,
      )
      .join("")}</div>`
  return `<div class="metrics">${a.map(([icon, name, num, u, sub, act], i) => `<${act ? 'button onclick="' + act + '"' : "div"} class="metric" style="--tone:${tones[i]}"><div class="line"><span class="icon">${ic(icon, 21)}</span>${name}</div><div class="big">${fmt(num)}<small>${u}</small></div><div class="sub">${sub}</div></${act ? "button" : "div"}>`).join("")}</div>`
}
function chart(data, labels, names, range = null, hot = false) {
  let w = 530,
    h = 190,
    m = 40,
    top = 16,
    max = range
      ? Math.max(range[1] + 2, 2 * Math.ceil(Math.max(...data[0]) / 2))
      : Math.ceil(Math.max(...data.flat()) / 100) * 100 || 100,
    min = range ? Math.min(0, range[0]) : 0,
    step = range && min === 0 ? max / 2 : range ? 3 : 5,
    Y = (v) => top + (h * (max - v)) / (max - min),
    dx = (w - m - 18) / (labels.length - 1),
    X = (i) => m + i * dx
  return `<svg class="plot" viewBox="0 0 ${w} 248">
${range ? `<rect x="${m}" y="${Y(range[1])}" width="${w - m - 18}" height="${Y(range[0]) - Y(range[1])}" fill="#e7f7ed"/><path d="M${m} ${Y(range[1])}H512" stroke="#71c49b" stroke-dasharray="5 4"/>` : ""}
${times(step + 1, (i) => {
  let v = min + (i * (max - min)) / step
  return `<text x="28" y="${Y(v) + 5}" text-anchor="end">${+v.toFixed(1)}</text><path d="M${m} ${Y(v)}H512" stroke="#dee7e5" stroke-dasharray="4 4"/>`
})}
${data
  .map((a, j) => {
    let c = j ? "#efa733" : hot ? "#dc6b38" : "#00977a",
      pts = a.map((v, i) => [X(i), Y(v)]),
      d = smooth(pts)
    return `<defs><linearGradient id="line${j}${range ? "t" : "s"}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity=".01"/></linearGradient></defs><path d="${d}V206H40Z" fill="url(#line${j}${range ? "t" : "s"})"/><path d="${d}" fill="none" stroke="${c}" stroke-width="3"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="white" stroke="${c}" stroke-width="2.6"/>`).join("")}`
  })
  .join("")}
${labels.map((l, i) => {
    const tip=l+"　"+data.map((a,j)=>names[j]+" "+a[i]+(range?"℃":" 次")).join("　")
    const bottom=Y(data[0][i])<60
    const x=Math.min(w-162,Math.max(2,X(i)-80)), y=bottom?154:8
    return `<g tabindex="0" onclick="this.focus()" class="cold-point" role="img" aria-label="${esc(tip)}">
      <text x="${X(i)}" y="235" text-anchor="middle">${l}</text>
      <rect x="${X(i)-dx/2}" y="0" width="${dx}" height="246" fill="transparent"/>
      <g class="cold-reading" pointer-events="none">
      <path d="M${X(i)} 16V206" stroke="#277c6e" stroke-dasharray="4 4"/>
      <circle cx="${X(i)}" cy="${Y(data[0][i])}" r="6" fill="#e6b255" stroke="#fff" stroke-width="2"/>
      <rect x="${x}" y="${y}" width="160" height="39" rx="10" fill="#0a463b"/>
      <text x="${x+80}" y="${y+25}" text-anchor="middle" style="fill:white;font-size:17px">${l}　${data[0][i].toFixed(1)}℃</text>
      </g></g>`
  }).join("")}</svg>`
}
function mapData(mode) {
  return (mode ? cities : areas)
    .map((n, i) => {
      let list = mode ? routes.filter((t) => t.j >> 1 === i) : batches.filter((b) => b.area === n)
      const varieties = mode ? [] : [...new Set(list.filter((b) => b.stock).map((b) => breed(b)))]
      return {
        n,
        i,
        signed: mode ? sum(list.filter(t=>t.received), t=>t.qty) : 0,
        sent: mode ? list.length : 0,
        v: sum(list, (b) => (mode ? b.qty : b.stock)),
        portrait: mode
          ? ""
          : estatePortrait(list.slice().sort((a, b) => b.stock - a.stock)[0]?.k ?? i),
        description:
          varieties.length > 1 ? varieties.length + " 个在养品种" : varieties[0] || "暂无存栏",
        num: mode ? 2 : [6, 3, 3, 3][i],
      }
    })
    .sort((a, b) => b.v - a.v)
}
function donut(x, y, l, r, s) {
  return `<div class="donutBox"><div class="donut" style="--p:${pct(x, y)}"><div><strong>${fmt(y)}</strong>${s}</div></div><div>${kv(dot(l), pct(x, y))}${kv(dot(r, "#efb34b"), pct(y - x, y))}</div></div>`
}
function dashboardParts() {
  let stock = sum(batches, (b) => b.stock),
    c = sum(
      batches.filter((b) => b.k > 1),
      (b) => b.stock,
    ),
    all = sum(products, tradeQty),
    issues = pending(),
    off = issues.filter((e) => e.type !== "超温").length
  const landscape = params.get("hero") === "art" ? "art" : "real"
  const hero = `<div class="steppe-horizon" data-hero="${landscape}">
    <img src="/ordos-trace/app/meadow/kang-${landscape}.jpg" fetchpriority="high" alt="康巴什的鄂尔多斯大剧院、博物馆与图书馆，近处是蒙古包、黑牛和白绒山羊">
    <div class="wrap">
      <div class="steppe-place">${ic("pin", 15)}内蒙古 · 鄂尔多斯<span class="steppe-knot"></span></div>
      <h1>草原养出好牛羊<span>暖城</span></h1>
      <p>让每一份来自暖城的好牛羊肉，都有迹可循。</p>
    </div>
  </div>
<main class="wrap home">${metrics(
    [
      ["cow", "当前存栏", stock, "头/只", "牛 " + fmt(c) + "　羊 " + fmt(stock - c), "inventory()"],
      ["farm", "合作牧户", 15, "户", "覆盖 4 个旗区", "go(1)"],
      [
        "box",
        "累计屠宰",
        all,
        "头/只",
        "出栏 " + sum(batches, issued) + " · " + products.length + " 批",
        "roleGo(2)",
      ],
      [
        "snow",
        "冷链设备在线",
        12 - off,
        "/ 12 台",
        dot(
          issues.length ? issues.length + " 条待处理告警" : "全部运行正常",
          issues.length ? "#d95333" : "#12ac80",
        ),
        "go(3)",
      ],
      [
        "scan",
        "累计扫码",
        records.length,
        "次",
        "今日 +" + fmt(records.filter((e) => e.time.startsWith(now().slice(0, 10))).length),
        "scanStats()",
      ],
    ],
    true,
  )}
</main>`
  const shares = breeds
    .map((n, k) => {
      const v = sum(
        batches.filter((b) => b.k === k),
        (b) => b.stock,
      )
      return `<button onclick="openFinder(breeds[${k}])" class="estate-breed">
      <img alt="" loading="lazy" src="/ordos-trace/app/meadow/${estatePortrait(k)}.jpg">
      <span><small>${n}</small><b>${fmt(v)} <small>${k < 2 ? "只" : "头"}</small></b></span>
    </button>`
    })
    .join("")
  const types = ["超温", "离线", "断电"]
    .map((t) => `<span>${t} <b>${issues.filter((e) => e.type === t).length}</b></span>`)
    .join("")
  const insights = `<div class="wrap insights" id="overview">
    <div class="estate-heading"><span class="steppe-knot"></span><h2>运营概览</h2><div class="estate-rule"></div>${more("scanStats()", "扫码统计")}</div>
    <div class="estate-insights">
      ${scanPanel()}
      ${panel("存栏结构", estateShare("牛", c, "羊", stock) + `<div class="estate-herd">${shares}</div>`, more("inventory()", "养殖周期"))}
      ${panel("冷链监测", `<div class="estate-status">${dot(issues.length ? "待处理 " + issues.length + " 条" : "运行正常", issues.length ? "#cc5435" : "#10946d")}${types}<span>已处理 <b>${st.events.filter((e) => e.done).length}</b></span></div><div class="estate-devices">${InsightDetails.devices()}</div>`, more("go(3)", "设备管理"), "cold-summary")}
      ${InsightDetails.board()}
    </div>
    <div class="footer">鄂尔多斯 · 草原溯源　 /　虚拟数据　 /　地图数据来自阿里云 DataV</div></div>`
  return { hero, insights }
}

function estatePortrait(k) {
  return ["goat", "ewe", "black", "simmental"][k]
}
function estateShare(a, n, b, total) {
  return `<div class="estate-share"><div>${dot(a)}<b>${pct(n, total)}</b>${dot(b, "#d8a758")}<b>${pct(total - n, total)}</b></div><div class="bar">${bar(n, total)}</div></div>`
}
function openFinder(initial = "") {
  pop(
    "查询批次",
    `<label class="estate-input">${ic("search", 20)}
    <input type="search" placeholder="批次号、品牌、牧户、牧场或旗区" aria-label="查询批次" oninput="findBatches(this.value)" onkeydown="if(event.key==='Enter'&&!event.isComposing){event.preventDefault();document.querySelector('.estate-results button')?.click()}"></label>
    <div class="estate-found" aria-live="polite"></div><div class="estate-results"></div>`,
    "estate-finder",
  )
  $(".estate-input input").value = initial
  findBatches(initial)
  $(".estate-input input").focus()
}
function findBatches(q) {
  const normalize = (x) =>
    String(x || "")
      .toLowerCase()
      .replace(/\s+/g, "")
  const needle = normalize(q)
  const list = batches.filter((b) =>
    [
      b.id,
      b.processed ? b.code : "",
      b.brand,
      breed(b),
      b.farm,
      owners[b.p],
      b.name,
      b.area,
      kind(b) + "肉",
      b.status,
      consumerPage.productName(b),
    ].some((x) => normalize(x).includes(needle)),
  )
  $(".estate-found").textContent = "共 " + list.length + " 个批次"
  $(".estate-results").innerHTML =
    list
      .map(
        (b) => `<button onclick="trace(${b.i})">
    <img src="/ordos-trace/app/meadow/${estatePortrait(b.k)}.jpg" alt="">
    <span><b>${esc(b.brand || breeds[b.k])}</b><small>${esc(b.farm)} · ${esc(b.name || owners[b.p])}　${esc(b.id)}${b.processed ? " / " + esc(b.code) : ""}</small></span>${ic("right", 16)}</button>`,
      )
      .join("") || empty("没有找到批次，请尝试其他名称或编号")
}
document.addEventListener("keydown", (e) => {
  const menu = $("#roles")
  if (menu && !menu.hidden && e.key === "Escape") {
    menu.hidden = true
    menu.previousElementSibling.focus()
  }
})
