function portrait(b) {
  return `<svg class="beast" viewBox="${b.k < 2 ? "-8 5 154 134" : "-5 6 250 171"}" aria-hidden="true">${beast(b.k >= 2, b.k === 3)}</svg>`
}
function findFarm() {
  query = ""
  pop(
    "养殖档案查询",
    search() + '<div id="result">' + listRows() + "</div>",
    "monitor",
  )
}
function tradeImage(b) {
  return "/ordos-trace/app/meadow/" + ["goat", "ewe", "black", "simmental"][b.k] + ".jpg"
}
function procurement() {
  const own = batches.filter(myHerd)
  return (
    '<div class="procure">' +
    [0, 1]
      .map((v) => {
        const part = own.filter((b) => !!issued(b) === !!v)
        const weighed = part.filter((b) => b.live != null)
        const waiting = part.length - weighed.length
        const kg = sum(weighed, (b) => b.live * b.tradeQty)
        const amount =
          weighed.length || !waiting ? fmt(kg) + "<small>kg</small>" : "待称重"
        const lots = ["羊", "牛"]
          .map((species) => {
            const group = weighed.filter((b) => kind(b) === species)
            const qty = sum(group, (b) => b.tradeQty)
            if (!qty) return ""
            const total = sum(group, (b) => b.live * b.tradeQty)
            const u = unit(group[0])
            return `<span class="trade-species">
              <span>${species} <b>${fmt(qty)}</b> ${u}</span>
              <small>均重 ${(total / qty).toFixed(1)} kg/${u}</small>
              <span class="trade-share" aria-label="${species}活重占比 ${pct(total,kg)}"><i style="width:${pct(total,kg)}"></i></span>
              <span>${fmt(total)} kg</span>
            </span>`
          })
          .join("")
        return `<button class="loadCard" onclick="weightDetails(${v})">
          <span class="between"><strong>${v ? "已收购 · 实称活重" : "待收购 · 预估活重"}</strong><span class="trade-entry">查看明细 ${ic("right", 14)}</span></span>
          <span class="trade-weight">${amount}</span>
          <span class="trade-caption">${ic("doc",15)} 已称重 ${weighed.length} 批${waiting ? "　另有 " + waiting + " 批待称重" : ""}${!v && part.some(b=>b.status==="在养") ? " · 含在养批次" : ""}</span>
          <span class="trade-parts">${lots || (waiting ? "称重后可查看均重" : "暂无相关批次")}</span>
        </button>`
      })
      .join("") +
    "</div>"
  )
}
function tradeBatchLink(b) {
  return btn(
    `<img src="${tradeImage(b)}" alt=""><span><b>${b.farm} · ${b.id}</b>
    <small>${breed(b)} · ${b.status}</small>
    <small>${b.live == null ? "" : b.live + " kg / " + unit(b) + " × "}${b.tradeQty} ${unit(b)}</small></span>
    <strong>${b.live == null ? "待称重" : fmt(b.live * b.tradeQty) + " kg"}</strong>${ic("right", 16)}`,
    "trace(" + b.i + ")",
    "weighRow trade-lot",
  )
}
function tradeFarmLots(p) {
  pop(owners[p] + " · 养殖批次", byOwner(p).map(tradeBatchLink).join(""))
}
function weightDetails(v) {
  const a = batches.filter((b) => myHerd(b) && +!!issued(b) === v)
  pop(
    v ? "收购过磅明细" : "待收购重量预估",
    a.map(tradeBatchLink).join("") || empty("暂无相关批次"),
  )
}
let chosenLot = 0,
  arrival = 0
function pickLot(i) {
  chosenLot = i
  document.querySelector(".plantHistory").outerHTML = plantHistory()
}
function slaughter() {
  let b = products.find((x) => x.i === chosenLot) || products[0],
    a = routes.filter((t) => t.b === b),
    out = sum(a, (t) => t.qty),
    signed = sum(
      a.filter((t) => t.received),
      (t) => t.qty,
    )
  // The lane depicts the two simulated cold-chain legs. Pending signifies a
  // missing store acceptance, not a GPS fix.
  const state = b.lot.hold ? "paused" : !out ? "waiting" : signed === out ? "complete" : "pending"
  const label = {paused:"暂停流通", waiting:"等待出库", complete:"签收完成", pending:signed ? "部分签收" : "待门店验收"}[state]
  const pending = a.filter(t => !t.received)
  const address = a.length === 1 ? deal(a[0].a) + "　→　" + shop(a[0].j)
    : out ? a.length + " 家门店" + (pending.length ? " · " + pending.length + " 家待签收" : " · 全部签收") : b.area + " · " + b.farm
  return `<section class="plant"><div class="lotRail"><h3>产品批次</h3>${products.map((t) => btn("<div>" + t.code + "<small>" + meat(t) + "</small></div>" + ic("right", 15), "pickLot(" + t.i + ")", b === t ? "currentLot" : "")).join("")}</div>
<div class="process"><div class="between"><div><p class="lb-date">${b.code} <span>${b.date}</span></p><h2>${breed(b)}</h2></div>${btn(b.lot.hold ? "查看暂停状态" : "下载批次码", "codes(" + b.i + ")", "btn", "scan")}</div>
<div class="pl-route" data-stage="${state}">
<div class="pl-route-summary">
  <strong>${label}</strong><span>${esc(address)}</span>
  ${state === "pending" ? '<button type="button" class="pl-travel-toggle" aria-label="暂停配送示意动画" onclick="toggleFreight(this)"><i></i>配送示意</button>' : ""}
</div>
${freightLane(state)}
<div class="journey">${[
    ["farm", "养殖来源", b.farm, "trace(" + b.i + ")"],
    ["doc", "检疫凭证", "已合格", "proof(" + b.i + ")"],
    ["box", "屠宰登记", fmt(+b.wt) + " kg", "trace(" + b.i + ")"],
    [
      "truck",
      "出库配送",
      out ? out + unit(b) : "尚未出库",
      "logistics(" + b.i + ")",
    ],
    [
      "store",
      "门店签收",
      out ? signed + " / " + out + unit(b) : "待配送",
      "logistics(" + b.i + ")",
    ],
  ]
    .map(([icon, t, v, action]) =>
      btn(
        "<i>" + ic(icon, 22) + "</i><span>" + t + "</span><b>" + v + "</b>",
        action,
        "step",
      ),
    )
    .join("")}</div></div>
<div class="lotBottom"><div>收购活重　<b>${fmt(b.live * b.tradeQty)} kg</b></div><div>屠宰数量　<b>${b.tradeQty}${unit(b)}</b></div><div>产品重量　<b>${fmt(+b.wt)} kg</b></div>${more("logistics(" + b.i + ")", "流向明细")}</div></div></section>`
}
function logistics(i) {
  let list = routes.filter((t) => t.i === i)
  pop(
    "出库与签收 · " + batches[i].code,
    list.length
      ? list
          .map((t) =>
            btn(
              "<div><b>" +
                shop(t.j) +
                "</b><p>" +
                deal(t.a) +
                " · " +
                t.qty +
                unit(t.b) +
                "</p></div>" +
                tag(t.received ? "已签收" : "待签收", t.received ? "" : "gold"),
              "trace(" + i + "," + t.j + ")",
              "weighRow",
            ),
          )
          .join("")
      : empty("该批次尚未出库"),
  )
}
function pickArrival(i) {
  const a = routes.filter((r) => r.j === store)
  if (!a[i]) return
  // Keep the chosen batch even if a new delivery is inserted at the front.
  arrival = a[i].i + 1
  document.querySelector(".arrival").outerHTML = arrivalCard(a)
}
function arrivalCard(a) {
  if (!a.length)
    return panel("到货验收", empty("门店暂无到货批次"), "", "arrival")
  let t = a.find((r) => r.i + 1 === arrival) || a[0],
    b = t.b
  queueMicrotask(() => {
    const chip = document.querySelector(".arrival .chosenChip")
    if (!chip) return
    const strip = chip.parentElement
    const gap =
      chip.getBoundingClientRect().left - strip.getBoundingClientRect().left
    if (gap < 0 || gap + chip.offsetWidth > strip.clientWidth)
      strip.scrollLeft += gap - (strip.clientWidth - chip.offsetWidth) / 2
  })
  const hold = !!b.lot?.hold
  const status = hold
    ? tag("暂停流通", "gold")
    : tag(t.received ? "已签收" : "待验货", t.received ? "" : "gold")
  return `<section class="arrival panel">
    <div class="between"><h3>到货验收</h3>${status}</div>
    <div class="chips" aria-label="到货批次">${a.map((r, k) => `<button class="${r === t ? "chosenChip" : ""}" data-intake="${r.b.lot?.hold ? "held" : r.received ? "done" : "pending"}" aria-pressed="${r === t}" onclick="pickArrival(${k})">${r.b.code}</button>`).join("")}</div>
    <div class="trade-origin" style="--origin:url('${tradeImage(b)}')">
      <span>${ic("pin", 15)} ${b.area} · ${b.farm}</span>
      <h3>${breed(b)}</h3>
      <p>${meat(b)}${b.lot?.cut ? " · " + esc(b.lot.cut) : ""}　<b>${t.qty}</b> ${unit(b)}</p>
    </div>
    <div class="delivery">
      <div class="trade-legs"><b>${ic("truck",17)} 冷链运输</b><span>运输温区 0～4℃</span></div>
      ${t.legs.map(([s, e, start, end, lo, hi], k) => {
        const ok = lo >= 0 && hi <= 4
        const clamp = (n) => Math.min(100, Math.max(0,n*25))
        return `<button class="${ok ? "" : "trade-excess"}" onclick="trace(${t.i},${store})"><i>${k+1}</i>
          <span class="trade-time"><b>${k ? s + " → 门店" + (store + 1) : "屠宰企业 → " + e}</b><small>${t.i >= 4 ? "模拟班次 " : ""}${start} – ${end}</small></span>
          <span class="trade-band">${lo.toFixed(1)}～${hi.toFixed(1)}℃<span aria-hidden="true"><span style="left:${clamp(lo)}%;right:${100-clamp(hi)}%"></span></span></span>${tag(ok ? "合格" : "异常", ok ? "" : "red")}${ic("right", 16)}</button>`
      }).join("")}
    </div>
    <div class="trade-receipt"><span>${ic("box",16)} 包装批号 <b>${esc(b.lot?.pack || "未登记")}</b></span>
      <span>${ic("time",16)} ${t.received ? "签收 " + esc(t.received.slice(0,16)) : "屠宰 " + esc(b.date)}</span></div>
    <div class="actions">${btn(t.received ? "查看溯源凭证" : "验货溯源", "trace(" + t.i + "," + store + ")", "btn", "search")}${t.received ? btn(hold ? "查看顾客码" : "下载顾客码", "codes(" + t.i + "," + store + ")", "light", "scan") : ""}</div>
    ${
      !hold
        ? `<div class="lb-store"><span>${ic("box", 17)} 到货核对</span>
      ${btn("核验屠宰批次", "inspectShipment(" + t.i + ")", "link", "box")}
      ${t.received ? btn("打印零售标签", "codes(" + t.i + "," + store + ",true)", "link", "print") : "<small>签收后可生成顾客码</small>"}</div>`
        : ""
    }
  </section>`
}
function shopScanBreakdown() {
  const list = routes.filter(r => r.j === store)
    .map(r => ({r, scans: countScan(r.i, store)}))
    .sort((a,b)=>b.scans-a.scans)
  const total = countScan(-1, store)
  pop("门店扫码明细",
    `<div class="summary">${shop(store)}　·　累计 ${fmt(total)} 次</div>` +
    (list.map(({r, scans}) => `<button class="trade-lot weighRow trade-shop-row" onclick="trace(${r.i},${store})">
      <img alt="" src="${tradeImage(r.b)}">
      <div><b>${r.b.code} · ${breeds[r.b.k]}</b>
        <small>${r.b.lot?.hold ? "暂停流通" : r.received ? "已签收" : "待验货"}${total ? "　·　占比 " + pct(scans,total) : ""}</small>
        ${bar(scans,total)}
      </div>
      <strong>${fmt(scans)} 次</strong>${ic("right",16)}
    </button>`).join("") || empty("门店暂无批次")))
}
function sales(a) {
  const j = store,
    active = alarm(j),
    [lo, hi] = lim(j)
  const live = temp(j),
    value = parseFloat(live),
    online = Number.isFinite(value)
  const position = online
    ? Math.max(0, Math.min(100, 20 + (60 * (value - lo)) / (hi - lo)))
    : 0
  const pending = a.filter((t) => !t.received && !t.b.lot?.hold)
  const pendingIndex = a.indexOf(pending[0])
  const signed = a.filter(t=>t.received).length
  const pick = pending.length
      ? btn(
          `<span>${ic("truck",15)} 待验货</span> <b>${pending.length} 批 ${ic("right", 13)}</b>`,
          "pickArrival(" +
            pendingIndex +
            ");document.querySelector('.arrival').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})",
          "trade-pick",
        )
      : `<div><span>${ic("check",15)} 已签收</span><b>${signed} 批</b></div>`
  const state = active?.type === "超温"
    ? `高出上限 ${(value - hi).toFixed(1)}℃`
    : active ? active.type + " · 上报中断" : "温度正常"
  return `<div class="salesGrid">${arrivalCard(a)}
    <section class="station ${active ? "issue" : ""}">
      <div class="between"><h3>${ic("snow", 20)} 冷链监测 <small>BX${pad(j + 1)}</small></h3>${btn("设备设置", "device(" + j + ")", "link", "settings")}</div>
      <div class="trade-thermal">
        <div><b>${online ? value.toFixed(1) + "<small>℃</small>" : "—"}</b><span>${ic(active?"bell":"check",14)} ${state}</span></div>
        <div class="trade-scale"><span>设置区间</span>
          <div>${online ? `<i style="left:${position}%"></i>` : ""}</div>
          <small>${lo}℃</small><small>${hi}℃</small>
        </div>
      </div>
      <div class="trade-readings">
        <div><span>${ic("box",15)} 到货批次</span><b>${a.length} 批</b></div>
        ${pick}
        <button onclick="monitor(${j})" class="${active?"trade-bell":""}"><span>${ic("bell",15)} 待处理告警</span><b>${active ? 1 : 0} 条 ${ic("right",13)}</b></button>
        <button onclick="shopScanBreakdown()"><span>${ic("scan",15)} 门店扫码</span><b>${fmt(countScan(-1, j))} 次 ${ic("right",13)}</b></button>
      </div>
      ${coldPanel(j)}
    </section>
  </div>`
}
function saleHistory() {
  let a = byOwner(owner).filter((b) => b.exit)
  pop(
    "收购记录",
    a.length
      ? a
          .map(
            (b) =>
              '<div class="summary">' +
              b.id +
              "　·　" +
              b.farm +
              "</div>" +
              info([
                ["收购日期", b.end],
                ["收购企业", buy(b.p)],
                ["收购数量", b.qty + unit(b)],
                ["整批活重", fmt(b.qty * b.live) + " kg"],
                ["单价", "¥" + fmt(b.price) + " / " + unit(b)],
                ["金额", "¥" + fmt(b.qty * b.price)],
              ]) +
              detail(b.i, "查看去向"),
          )
          .join("")
      : empty("当前没有已出栏的批次"),
  )
}
