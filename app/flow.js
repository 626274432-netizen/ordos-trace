// 演示状态只随显式保存写入。早期演示存档首次加载时补齐供需数据。
let demandPick = "",
  supplyFilter = "all"
const chainToday = () => now().slice(0, 10)
function ensureFlow() {
  const offers = {},
    demands = []
  if (!publicOnly) {
    for (const [i, qty, note] of [
      [5, 96, "本周可到场看羊，支持分批装车"],
      [9, 125, "两户共管，同一批次"],
      [10, 18, "已完成本轮称重"],
      [13, 32, "可约上午到场"],
    ]) {
      offers[i] = { qty, price: batches[i].price, date: day(0), note }
    }
    for (const [id, j, k, kg, cut, when, market] of [
      ["D01", 0, 0, 620, "后腿", 4, false],
      ["D02", 5, 2, 850, "牛腩", 7, true],
      ["D03", 3, 1, 360, "肋排", 6, false],
      ["D04", 10, 3, 920, "牛腱", 9, false],
    ]) {
      demands.push({
        id,
        j,
        k,
        kg,
        cut,
        when: day(when),
        market,
        created: day(-1),
      })
    }
  }
  st.flow = {
    offers,
    herds: {},
    deals: {},
    logs: [],
    demands,
    lots: {},
    ...st.flow,
  }
  const f = st.flow
  for (const b of batches) {
    if (!b) continue
    const i = b.i,
      d = f.deals[i],
      o = f.offers[i]
    // derive() rebuilds each lot from its intake. Apply only subsequent removals.
    b.movements = f.logs.filter((e) => e.i === i && ["死亡", "转出"].includes(e.type))
    for (const movement of b.movements) {
      b[movement.type === "死亡" ? "dead" : "transfer"] += movement.count
      b.stock -= movement.count
      b.qty -= movement.count
    }
    if (b.exit && !f.lots[i])
      f.lots[i] = {
        pack: "NM-" + b.code + "-01",
        cut: ["后腿肉", "牛腩", "羊肋排", "牛腱", "羊后腿"][i],
        lab: "草原食品检测中心（虚拟）",
        report: "JC-" + b.code + "-01",
        weight: +b.wt,
        code: b.code,
        date: b.date,
        hold: false,
      }
    b.lot = f.lots[i]
    const w = f.logs
      .filter((e) => e.i === i && e.type === "称重")
      .sort((a, b) => b.date.localeCompare(a.date))[0]
    if (w) b.live = w.live
    b.sold = 0
    b.status =
      d?.stage || (b.exit ? "已出栏" : i === 4 ? "待屠宰" : !b.stock ? "已清栏" : o ? "待售" : "在养")
    if (d) {
      b.plan = d.when
      if (["已出栏", "已入厂", "已赋码"].includes(d.stage)) {
        b.sold = d.qty
        b.stock -= d.qty
        b.end = d.exitDate
        b.price = d.price
        b.live = d.live
        b.check = d.exitDate
      }
    }
    b.processed = !!b.exit || !!(d?.stage === "已赋码" && b.lot)
    if (b.processed && b.sold) {
      b.date = b.lot.date
      b.wt = b.lot.weight
      b.cert = b.lot.cert || ""
      b.live = b.lot.live || b.live
    }
    b.tradeQty = b.sold || b.exit || d?.qty || o?.qty || b.qty
  }
}
const tradeQty = (b) => b.tradeQty,
  issued = (b) => b.sold + b.exit,
  myHerd = (b) => +(b.p >= 6) === buyer,
  tradeBatch = (b) => ["待售", "邀约", "已约定"].includes(b.status),
  // A second catchment may raise the same breed. Show the request there too
  // while they have a matching active offer or an associated order.
  handlesNeed = (r, companyIndex) =>
    +(r.k > 0) === companyIndex ||
    batches.some(
      (b) =>
        +(b.p >= 6) === companyIndex &&
        b.k === r.k &&
        (b.status === "待售" ||
          (r.id && st.flow.deals[b.i]?.demandId === r.id)),
    ),
  needCompanies = (r) =>
    [0, 1]
      .filter((x) => handlesNeed(r, x))
      .map((x) => buy(x * 6))
      .join("、"),
  demandForBuyer = (r) => !r.closed && handlesNeed(r, buyer),
  linkedOrders = (r) =>
    batches.filter((b) => st.flow.deals[b.i]?.demandId === r.id),
  orderState = (r) =>
    r.closed
      ? "已关闭"
      : linkedOrders(r)
          .map((b) => chainStep(b))
          .join(" / ") || "待对接"
function activeNeed() {
  return st.flow.demands.find((r) => r.id === demandPick && demandForBuyer(r))
}
function supplyMatch(b) {
  return (
    myHerd(b) &&
    (!activeNeed() || activeNeed().k === b.k) &&
    (supplyFilter === "all" || b.status === supplyFilter)
  )
}
function saleStatus(a) {
  const b = a.find((x) => x.status === "待售") || a.find(tradeBatch)
  return b?.status || ""
}
function markerSheet(a) {
  return a
    .filter(tradeBatch)
    .map((b) => {
      const o = st.flow.deals[b.i] || st.flow.offers[b.i]
      const can = page === 2 && role === 1 && myHerd(b)
      return `<div class="tradeNote"><div class="between"><b>${b.status} · ${o.qty} ${unit(b)}</b>${b.live} kg / ${unit(b)}</div><small>${b.id} · ${breed(b)}${b.brand ? " · " + esc(b.brand) : ""}</small>
    ${can ? `<small>¥${fmt(o.price)} / ${unit(b)}　·　${esc(o.when || o.date)}</small><p>${esc(o.note || "")}</p>${tradeAction(b)}` : btn("去" + buy(b.p) + "对接", "openBuyer(" + b.i + ")", "link", "arrow")}</div>`
    })
    .join("")
}
function openBuyer(i) {
  const b = batches[i]
  demandPick = ""
  supplyFilter = "all"
  buyerGo(+(b.p >= 6))
  focusSupply(b.p)
}
function focusSupply(p) {
  window.dispatchEvent(new CustomEvent("supply-focus", { detail: p }))
}
function tradeAction(b) {
  const act = b.status === "待售"
  return btn(
    act ? "联系牧户" : b.status === "邀约" ? "查看邀约" : "查看约定",
    "contactFarm(" + b.i + ")",
    act ? "btn" : "light",
    act ? "people" : "doc",
  )
}
function pickDemand(id) {
  supplyFilter = "all"
  demandPick = id
  render()
  window.dispatchEvent(new CustomEvent("supply-reset"))
}
function changeSupply(s) {
  supplyFilter = s
  render()
}
function supplyDesk() {
  let list = batches.filter((b) => myHerd(b) && tradeBatch(b)),
    ds = st.flow.demands.filter(demandForBuyer)
  const r = activeNeed()
  return `<div class="supplyDesk">
    <select aria-label="按补货需求找货" onchange="pickDemand(this.value)"><option value="">全部补货需求 · ${ds.length} 条</option>${ds.map((t) => `<option value="${esc(t.id)}" ${t === r ? "selected" : ""}>${breeds[t.k]} · ${esc(t.cut)} ${t.kg} kg</option>`).join("")}</select>
    ${r ? `<div class="needInfo">${needFrom(r)} · ${esc(r.when)} 前</div>` : ""}
    <div class="supplyTabs">${["all", "待售", "邀约", "已约定"].map((v, i) => btn(["全部", "待售", "邀约", "约定"][i] + " " + list.filter((b) => (!r || b.k === r.k) && (!i || b.status === v)).length, `changeSupply('${v}')`, supplyFilter === v ? "focusTab" : "")).join("")}</div>
    ${
      list
        .filter(supplyMatch)
        .map((b) => {
          const o = st.flow.deals[b.i] || st.flow.offers[b.i]
          return `<div class="supplyLot" style="--flock:url('${tradeImage(b)}')"><button onclick="focusSupply(${b.p})"><span>${ic("pin", 14)} ${b.farm}　${tag(b.status, b.status === "待售" ? "gold" : "")}</span><small>${b.id} · ${breed(b)} · ${o.qty} ${unit(b)}</small>${b.brand ? "<small>登记品牌 · " + esc(b.brand) + "</small>" : ""}<b>${b.live} kg/${unit(b)}　¥${fmt(o.price)}/${unit(b)}</b></button>${tradeAction(b)}</div>`
        })
        .join("") || `<div class="supply-quiet">${ic("farm",23)}<b>${list.length?"当前筛选下暂无货源":"暂无待售或洽谈批次"}</b><span>${list.length?"可切换需求或状态查看其他批次":"牧户发布待售后，货源会在这里显示。"}</span></div>`
    }
    ${ds.length && !r ? `<div class="supplyBrief"><b>${ic("bell", 16)} 新的补货需求</b><p>${needFrom(ds[0])} · ${esc(ds[0].cut)} ${ds[0].kg} kg</p>${btn("按这条需求找货", "pickDemand('" + ds[0].id + "')", "link", "arrow")}</div>` : ""}
    ${btn("查看需求与收购进度", "document.querySelector('.needBoard').scrollIntoView({behavior:'smooth'})", "mapTrade", "down")}
    </div>`
}
const needFrom = (r) =>
  r.market ? cities[r.j >> 1] + " · 二级市场" : shop(r.j)
function filterNeeds(button) {
  const board = button.closest(".needBoard")
  const state = button.dataset.needState
  for (const b of board.querySelectorAll("[data-need-state]"))
    b.setAttribute("aria-pressed", String(b === button))
  for (const item of board.querySelectorAll("[data-need-group]"))
    item.hidden = state !== "all" && item.dataset.needGroup !== state
}
function needBoard(salesSide = false) {
  const all = st.flow.demands
    .filter((r) => salesSide ? r.j === store : handlesNeed(r, buyer))
    .map(r => {
      const related = linkedOrders(r)
      return {r, related, group: r.closed ? "closed" : related.length ? "linked" : "waiting"}
    })
  const groups = [["waiting","待对接"],["linked","已关联"],["closed","已关闭"]]
    .map(([key, label]) => [key,label,all.filter(d=>d.group===key).length])
    .filter(([, , size]) => size)
  const filters = groups.length > 1
    ? `<div class="trade-filters" role="group" aria-label="筛选补货需求">${[["all","全部",all.length],...groups].map(([key,label,n])=>`<button type="button" data-need-state="${key}" aria-pressed="${key==="all"}" onclick="filterNeeds(this)">${label} <b>${n}</b></button>`).join("")}</div>`
    : ""
  return panel(
    salesSide ? "我的补货需求" : "销售端补货需求",
    filters + `<div class="needList">${
      all.map(({r, related, group}) => {
          const status = orderState(r)
          return `<article data-need-group="${group}" class="needTile ${r.closed ? "closed" : ""}">
            <div class="need-cover" style="--product:url('${tradeImage(r)}')">
              <div class="between"><small>${ic("store",15)} ${needFrom(r)}</small>${tag(status, status === "待对接" ? "gold" : status.includes("暂停流通") ? "red" : "")}</div>
              <h3>${breeds[r.k]} · ${esc(r.cut)}</h3>
              <div class="need-qty"><strong>${fmt(r.kg)}</strong> kg <small>${ic("time",14)} ${esc(r.when)} 前</small></div>
            </div>
            ${r.note ? `<p>${esc(r.note)}</p>` : ""}
            <div class="need-caption">
              <small>${needCompanies(r)} · ${esc(r.id)}</small>
              ${related.length ? `<span>${related.map((b) => b.id + " · " + b.tradeQty + unit(b)).join(" / ")}</span>` : ""}
            </div>
            ${r.closed ? "" : `<div class="between need-tools">
                ${!salesSide && window.tradeAI ? tradeAI.link(r.id) : ""}
                ${salesSide ? btn(related.length ? "查看进度" : "撤回需求", related.length ? `needDetail('${r.id}')` : `closeNeed('${r.id}')`, "link") : btn("地图找货", `matchDemand('${r.id}')`, "link", "map")}
              </div>`}
          </article>`
        })
        .join("") || empty(salesSide ? "还没有补货需求，报缺后收购企业会在地图旁看到。" : "暂无销售端补货需求")
    }</div>`,
    salesSide
      ? btn("发布补货需求", "newNeed()", "light", "plus")
      : tag("按肉品净重报缺"),
    "needBoard spaced",
  )
}
function matchDemand(id) {
  pickDemand(id)
  document.querySelector(".scene")?.scrollIntoView({ behavior: "smooth" })
}
function needDetail(id) {
  const r = st.flow.demands.find((t) => t.id === id)
  pop(
    "补货跟进",
    kv(breeds[r.k] + " · " + esc(r.cut), r.kg + " kg") +
      kv("对接企业", needCompanies(r)) +
      linkedOrders(r)
        .map((b) =>
          kv(b.id + "　" + b.farm, b.tradeQty + unit(b) + " · " + chainStep(b)),
        )
        .join("") +
      '<p class="muted">对接数量为活畜头数。实际到货以包装出库、签收数量为准。</p>',
  )
}
async function closeNeed(id) {
  const r = st.flow.demands.find((t) => t.id === id)
  if (!r || r.j !== store || linkedOrders(r).length) return
  r.closed = true
  if (await save()) toast("已撤回补货需求")
}
function needFields(draft = false) {
  return `<label>品种<select name="k" required onchange="needCut(this.form)">${draft ? '<option value="">请选择品种</option>' : ""}${breeds.map((n, k) => `<option value="${k}">${n}</option>`)}</select></label>
    <div class="tradePair"><label>部位<select name="cut" required></select></label><label>缺货净重 / kg<input name="kg" type="number" min="0.01" max="900000" step="0.01" required value="${draft ? "" : 500}"></label></div>
    <label>期望到货日期<input name="when" type="date" min="${chainToday()}" value="${draft ? "" : dayOffset(chainToday(), 5)}" required></label>`
}
function newNeed() {
  pop(
    "发布补货需求",
    `<form class="tradeForm" onsubmit="event.preventDefault();sendNeed(this)">
    <div class="tradeIntro">${ic("store", 24)}<div><b>${shop(store)}</b><p>报缺后，对应收购企业可在找货地图按需筛选。</p></div></div>
    <label>需求来自<select name="market"><option value="0">本店</option><option value="1">代二级市场反馈</option></select></label>
    ${needFields()}
    <label>补充说明<input name="note" maxlength="64" placeholder="例如每箱 10 kg"></label>
    <button class="btn" type="submit"></button></form>`,
  )
  needCut(modal.querySelector("form"))
}
function needCut(form) {
  const k = +form.elements.k.value,
    draft = form.hasAttribute("data-need-draft")
  const cuts = form.elements.k.value === "" ? [] : (
    k < 2
      ? ["后腿", "肋排", "肩肉", "整羊"]
      : ["牛腩", "牛腱", "牛里脊", "牛排"]
  )
  form.elements.cut.innerHTML = (draft ? '<option value="">请选择部位</option>' : "") +
    cuts.map((x) => "<option>" + x + "</option>").join("")
  if (form.elements.market)
    form.querySelector("button[type=submit]").textContent =
      cuts.length ? (draft ? "确认并" : "") + "发给" + needCompanies({ k }) : "核对后发布需求"
}
async function sendNeed(form) {
  const d = Object.fromEntries(new FormData(form)),
    f = st.flow
  f.demands.unshift({
    ...d,
    id: "D" + pad(f.demands.length + 1),
    k: +d.k,
    kg: +d.kg,
    market: d.market === "1",
    j: store,
    created: chainToday(),
  })
  if (await save()) {
    toast("需求已送达" + needCompanies(f.demands[0]) + "的工作台")
    document
      .querySelector(".needBoard")
      ?.scrollIntoView({ behavior: "smooth", block: "center" })
  }
}
function contactFarm(i) {
  const b = batches[i],
    o = st.flow.offers[i],
    d = st.flow.deals[i],
    u = unit(b)
  if (!myHerd(b) || (!o && !d)) return
  const list = st.flow.demands.filter((r) => demandForBuyer(r) && r.k === b.k)
  const min = [chainToday(), o?.date || ""].sort().pop()
  const who = `<div class="tradeIntro">${avatar(b.p)}<div><b>${b.name} · ${b.farm}</b><p>${breed(b)}　${b.live} kg/${u}　${b.id}</p>${b.brand ? "<p>登记品牌 · " + esc(b.brand) + "（牧户自报）</p>" : ""}</div></div>`
  if (d)
    return pop(
      "收购进度 · " + b.status,
      who +
        kv("约定收购", d.qty + u + " × ¥" + fmt(d.price)) +
        kv("预约日期", esc(d.when)) +
        kv("留言", esc(d.note)) +
        kv("关联需求", esc(d.demandId || "自主采购")) +
        `<div class="actions">${b.status === "邀约" ? btn("撤回邀约", "cancelInvite(" + i + ")", "light") : ""}${btn("查看牧民端", "ownerGo(" + b.p + ")", "btn", "farm")}</div>`,
    )
  pop(
    "联系牧户 · 收购邀约",
    `<form class="tradeForm" data-rev="${rev}" onsubmit="event.preventDefault();sendInvite(this,${i})">${who}
    <div class="offerInfo">待售 ${o.qty} ${u}　¥${fmt(o.price)}/${u}　${esc(o.date)} 起<p>${esc(o.note || "")}</p></div>
    <label>关联补货需求<select name="demandId">${list.map((r) => `<option value="${r.id}" ${r === activeNeed() ? "selected" : ""}>${needFrom(r)} · ${esc(r.cut)} ${r.kg} kg</option>`).join("")}<option value="">自主采购</option></select></label>
    <div class="tradePair"><label>收购量 / ${u}<input name="qty" type="number" value="${o.qty}" min="1" max="${o.qty}" required oninput="showOffer(this.form,${i})"></label>
    <label>出价 / 元每${u}<input name="price" type="number" min="0.01" step="0.01" max="999999" value="${o.price}" required oninput="showOffer(this.form,${i})"></label></div>
    <div class="offerSum"></div><label>约定看货日期<input type="date" name="when" value="${min}" min="${min}" required></label>
    <label>给牧户留言<input name="note" maxlength="80" value="计划上午到场看货，方便请确认。"></label>
    <button class="btn">发送邀约到牧民端</button></form>`,
  )
  showOffer(modal.querySelector("form"), i)
}
function showOffer(f, i) {
  const q = +f.elements.qty.value
  if (!q) {
    f.querySelector(".offerSum").textContent = "按活畜数量邀约，请先确认实际需求与交付日期。"
    return
  }
  f.querySelector(".offerSum").textContent =
    "预计活重 " +
    fmt(q * batches[i].live) +
    " kg　·　意向总额 ¥" +
    fmt(q * f.elements.price.value)
}
async function sendInvite(form, i) {
  if (+form.dataset.rev !== rev || !st.flow.offers[i] || st.flow.deals[i]) {
    shut()
    toast("供需已变化，请重新选择")
    return
  }
  const d = Object.fromEntries(new FormData(form))
  st.flow.deals[i] = {
    ...d,
    buyer: buy(batches[i].p),
    qty: +d.qty,
    price: +d.price,
    stage: "邀约",
  }
  if (await save()) toast("邀约已送达牧民端 · 等待确认")
}
async function cancelInvite(i) {
  if (st.flow.deals[i]?.stage !== "邀约") return
  delete st.flow.deals[i]
  if (await save()) toast("已撤回邀约")
}

// Both views use the same two simulated transport segments. The lot view
// only shows the time and temperature ranges, without the destination.
function transferLegs(j) {
  const agent = j == null ? "" : deal((j >> 1) % 5)
  return [
    [company, agent, "05:00", "09:00", 1.5, 3.2],
    [agent, j == null ? "" : shop(j), "10:00", "14:00", 1.2, 3.4],
  ]
}
// 新批次独立记录出库、签收，未执行配送前不造出库链路。
function appendTransfers() {
  for (const b of products) {
    const x = st.flow.transfers?.[b.i]
    if (!x) continue
    const j = x.j,
      a = (j >> 1) % 5
    routes.unshift({
      b,
      i: b.i,
      j,
      a,
      qty: b.tradeQty,
      received: x.received,
      date: x.date,
      legs: transferLegs(j),
    })
  }
}
function transferLink(b) {
  if (b.i < 4 || b.lot.hold) return ""
  const r = st.flow.transfers?.[b.i]
  if (r)
    return btn(
      r.received ? "前往签收门店" : "前往门店验货",
      "showArrival(" + b.i + ")",
      "light",
      "store",
    )
  return btn("模拟配送", "dispatchForm(" + b.i + ")", "btn", "truck")
}
function dispatchForm(i) {
  const b = batches[i],
    r = st.flow.demands.find((x) => x.id === st.flow.deals[i]?.demandId)
  if (!b.processed || b.lot?.hold || st.flow.transfers?.[i]) return
  pop(
    "模拟整批配送",
    `<form class="tradeForm" onsubmit="event.preventDefault();dispatchLot(${i},+this.elements.shopid.value)">
    <div class="tradeIntro">${ic("truck", 28)}<div><b>${b.code} · ${b.farm}</b><p>${breed(b)}　${b.tradeQty} ${unit(b)} · ${fmt(b.wt)} kg</p></div></div>
    ${r ? kv("报缺需求 " + r.id, esc(r.cut) + " · " + r.kg + " kg") : ""}
    <label>配送至<select name="shopid">${Array.from({ length: 12 }, (_, j) => (!r || r.j === j ? `<option value="${j}">${shop(j)} · 经${deal((j >> 1) % 5)}</option>` : "")).join("")}</select></label>
    <p class="muted">确认后将直接进入门店待验货，生成两个模拟班次，不会派车。门店签收后可生成顾客码。整批净重不等于报缺部位重量。</p>
    <button class="btn">确认模拟出库</button></form>`,
  )
}
async function dispatchLot(i, j) {
  if (
    batches[i].lot?.hold ||
    st.flow.transfers?.[i] ||
    !batches[i].processed ||
    i < 4
  )
    return
  st.flow.transfers ??= {}
  st.flow.transfers[i] = { j, received: "", date: chainToday() }
  if (await save()) {
    pop(
      "已送达 · 等待验货",
      kv("到货批次", batches[i].code) +
        kv("目的地", shop(j)) +
        `<div class="actions">${btn("前往门店验货", "showArrival(" + i + ")", "btn", "store")}</div>`,
    )
  }
}
function showArrival(i) {
  const j = st.flow.transfers[i].j
  storeGo(j)
  pickArrival(routes.filter((t) => t.j === j).findIndex((t) => t.i === i))
  document.querySelector(".arrival").scrollIntoView({ block: "center" })
  trace(i, j)
}
function chainStep(b) {
  const t = st.flow.transfers?.[b.i]
  return b.lot?.hold
    ? "暂停流通"
    : t
      ? t.received
        ? "已签收"
        : "待验货"
      : b.status
}
