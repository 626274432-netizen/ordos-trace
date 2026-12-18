// Keep one set of controls for the full table and the compact mobile layout.
function toggleRecord(button) {
  const expanded = button.closest("tr").classList.toggle("expanded")
  button.setAttribute("aria-expanded", String(expanded))
  button.querySelector("span").textContent = expanded ? "收起" : "明细"
}
function rosterMore(count,unit) {
  return `<button type="button" class="roster-more" aria-expanded="false" onclick="toggleRoster(this)"><span>展开其余 ${count} ${unit}</span><span>收起列表</span>${ic("down",16)}</button>`
}
function toggleRoster(button) {
  const open = button.previousElementSibling.classList.toggle("roster-open")
  button.setAttribute("aria-expanded",String(open))
  if(!open) button.previousElementSibling.scrollIntoView({block:"start",behavior:"instant"})
}
const table = (cols, rows, compact = false) => {
    if (!rows.length) return empty("没有匹配记录，请更换关键词或切换主体")
    const toggle = compact
      ? `<button class="recordMore" type="button" aria-expanded="false" onclick="toggleRecord(this)"><span>明细</span>${ic("down", 15)}</button>`
      : ""
    return `<div class="scroll${compact ? " batchRecords" : ""}"><table>
      <thead><tr>${cols.map((t) => `<th scope="col">${t}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((value, n) => `<td data-field="${cols[n]}">${n === cols.length - 1 ? toggle : ""}${value}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`
  },
  sectionTitle = (t, s, r = "") =>
    `<div class="between sectionTitle"><div><h2>${t}</h2><p class="muted">${s}</p></div><div class="line">${r}</div></div>`,
  search = () =>
    `<label class="search">${ic("search", 16)}<input type="search" aria-label="搜索批次" placeholder="批次、品牌、牧场、门店或经销商" value="${esc(query)}" oninput="query=this.value;updateTable()"></label>`,
  detail = (i, name = "溯源查询", j = -1) =>
    btn(name, "trace(" + i + "," + j + ")", "link"),
  info = (a) => a.map((t) => kv(...t)).join(""),
  timeline = (a) =>
    `<div class="timeline">${a.map(([d, t, s]) => `<div><small>${d}</small><b>${t}</b><p>${s || ""}</p></div>`).join("")}</div>`
function avatar(i) {
  return `<span class="person-seal seal-${i%3}" aria-hidden="true">${esc(owners[i].slice(0,1))}</span>`
}
function roles() {
  let a = byOwner(owner),
    s = routes.filter((t) => t.j === store),
    varietyCount = new Set(a.map((b) => b.k)).size,
    left =
      role === 0
        ? owners[owner] + " · " + a[0].farm
        : role === 1
          ? buy(buyer ? 6 : 0)
          : role === 2
            ? company
            : shop(store),
    intro = [
      a[0].area +
        "　/　" +
        breeds[a[0].k] +
        (varietyCount > 1 ? "等 " + varietyCount + " 个品种" : "") +
        (owner === 7 || owner === 8 ? "　·　两户共管" : ""),
      buyer ? "杭锦旗、乌审旗、鄂托克前旗　·　9 户" : "鄂托克旗　·　6 户",
      "一批一码　·　关联养殖来源与出库去向",
      sid(store) + "　/　冰箱 BX" + pad(store + 1),
    ][role]
  return `<main class="wrap workspace r${role}"><div class="roleNav" role="group" aria-label="切换工作台">${roleNames.map((x, i) => btn(x, "roleGo(" + i + ")", role === i ? "selected" : "", roleIcons[i])).join("")}</div>
${sectionTitle(
  (role === 0 ? avatar(owner) : "") + left,
  intro,
  [
    select(owners, owner, "ownerGo"),
    (window.tradeAI?.entry(true) || "") + select(
      [0, 1].map(
        (n) =>
          buy(n * 6) +
          " · " +
          batches.filter((b) => +(b.p >= 6) === n && b.status === "待售")
            .length +
          " 批待售",
      ),
      buyer,
      "buyerGo",
    ),
    makeBtn(),
    (window.tradeAI?.entry(false) || "") +
      btn("报缺补货", "newNeed()", "light", "plus") +
      btn(
        "验货与冷链",
        "document.querySelector('.salesGrid').scrollIntoView({behavior:'smooth'})",
        "light jumpStore",
        "down",
      ) +
      select(
        Array.from({ length: 12 }, (_, j) => shop(j)),
        store,
        "storeGo",
      ),
  ][role],
)}
${role === 3 || role === 1 ? '</main><!--distribution--><main class="wrap workspace r' + role + ' saleDetail">' : ""}
${role === 0 ? herderDesk(a) : role === 1 ? needBoard() + procurement() + buyerList() : role === 3 ? sales(s) + needBoard(true) : plantDesk()}
${role === 0 ? "" : panel(["养殖档案 · 溯源查询", "收购与出栏计划 · 溯源查询", "屠宰批次 · 双向溯源", "到货批次 · 验货溯源"][role], '<div id="result">' + listRows() + "</div>", search(), "spaced work-ledger")}
</main>`
}
function updateTable() {
  $("#result").innerHTML = listRows()
}
let ledgerMode = 0
function changeLedger(index) {
  ledgerMode = index
  updateTable()
  document.querySelector('.ledger-filters [aria-pressed=true]')?.focus({preventScroll:true})
}
function ledgerView(matches) {
  if (role === 0) return { tabs:"", filtered:matches }
  // Sales counts deliveries to the selected store, not the plant-wide lot.
  const groups = role === 1 ? [
    ["全部", ()=>true], ["待收购", b=>!issued(b)], ["已收购", b=>issued(b)],
    ["待售", b=>b.status === "待售"]
  ] : role === 2 ? [
    ["全部", ()=>true], ["尚未出库", b=>!b.lot?.hold && !routes.some(t=>t.i===b.i)],
    ["已出库", b=>!b.lot?.hold && routes.some(t=>t.i===b.i)], ["暂停流通", b=>b.lot?.hold]
  ] : [
    ["全部", ()=>true], ["待签收", t=>!t.received], ["已签收", t=>t.received]
  ]
  const current=groups[ledgerMode] ? ledgerMode : 0
  const tabs=`<div class="ledger-filters" role="group" aria-label="按批次状态筛选">${groups.map(([name,accept],i)=>`<button type="button" aria-pressed="${i===current}" onclick="changeLedger(${i})">${name}<b>${matches.filter(accept).length}</b></button>`).join("")}</div>`
  return {tabs,filtered:matches.filter(groups[current][1])}
}
function ledgerName(b, value) {
  return `<span class="ledger-identity"><img loading="lazy" alt="" src="${tradeImage(b)}" />${value}</span>`
}
function listRows() {
  let rows =
    role === 0
      ? byOwner(owner)
      : role === 1
        ? batches.filter((b) => +(b.p >= 6) === buyer)
        : role === 2
          ? products.slice().reverse()
          : routes.filter((t) => t.j === store)
  const matches = rows
      .filter((t) => {
        if (role !== 3) return has(t, query)
        // A product can supply several stores. Search only this delivery's route.
        const b = t.b,
          q = query.trim().toUpperCase()
        return [
          b.id,
          b.code,
          b.farm,
          b.name,
          breed(b),
          meat(b),
          b.area,
          b.brand || "",
          shop(t.j),
          deal(t.a),
          sid(t.j),
        ].some((x) => x.toUpperCase().includes(q))
      })
  const {tabs,filtered}=ledgerView(matches)
  return tabs + table(
    [
      [
        "养殖批次",
        "品种 / 登记品牌",
        "入场日期",
        "入场数量",
        "存栏",
        "状态",
        "档案",
      ],
      [
        "牧户",
        "批次",
        "品种 / 登记品牌",
        "收购 / 计划量",
        "平均活重",
        "批次总活重",
        "出栏 / 计划",
        "收购单价",
        "去向",
      ],
      [
        "产品批次",
        "品种",
        "来源批次",
        "屠宰日期",
        "数量 / 重量",
        "流向",
        "操作",
      ],
      [
        "产品批次",
        "来自",
        "经销商",
        "到货数量",
        "上游冷链",
        "签收状态",
        "操作",
      ],
    ][role],
    filtered
      .map((t) => {
        let b = t.b || t,
          u = unit(b),
          i = b.i
        if (role === 0)
          return [
            b.id,
            breed(b) + (b.brand ? "<br>" + esc(b.brand) : ""),
            b.start,
            b.entry + u,
            b.stock + u,
            tag(b.status, b.exit ? "blue" : ""),
            detail(i),
          ]
        if (role === 1)
          return [
            ledgerName(b,esc(b.name)),
            "<b class='trade-id'>" + b.id + "</b>",
            breed(b) + (b.brand ? "<br>" + esc(b.brand) : ""),
            b.tradeQty + u,
            b.live ? "<b>" + b.live + "</b> kg / " + u : "待称重",
            b.live
              ? "<b class='trade-total'>" +
                fmt(b.live * b.tradeQty) +
                " kg</b>" +
                (issued(b) ? "" : " · 估")
              : "—",
            issued(b)
              ? b.end
              : tag(
                  b.status +
                    " · " +
                    (st.flow.offers[i]?.date || b.plan || "计划待定"),
                  "gold",
                ),
            issued(b) || tradeBatch(b)
              ? "¥" +
                fmt(
                  st.flow.deals[i]?.price ||
                    st.flow.offers[i]?.price ||
                    b.price,
                ) +
                " / " +
                u
              : "待收购",
            tradeBatch(b)
              ? tradeAction(b) + detail(i, "追去向")
              : detail(i, "追去向"),
          ]
        if (role === 2)
          return [
            ledgerName(b,b.code),
            breed(b),
            b.id,
            b.date,
            b.tradeQty + u + " / " + fmt(+b.wt) + " kg",
            tag(
              b.lot?.hold
                ? "暂停流通"
                : !routes.some((t) => t.i === i)
                  ? "尚未出库"
                  : "已出库",
              !routes.some((t) => t.i === i) ? "gold" : "",
            ),
            detail(i, "双向溯源") +
              "　" +
              btn(
                b.lot?.hold ? "查看暂停状态" : "屠宰批次码",
                "codes(" + i + ")",
                "link",
                "scan",
              ),
          ]
        return [
          ledgerName(b,b.code),
          b.farm + " · " + meat(b),
          deal(t.a),
          t.qty + u,
          b.lot?.hold
            ? tag("暂停流通", "gold")
            : t.legs.every(([, , , , lo, hi]) => lo >= 0 && hi <= 4)
              ? tag("两段合格")
              : tag("温度异常", "red"),
          t.received ? tag("已签收", "blue") : tag("待签收", "gold"),
          detail(
            i,
            t.received ? "查看凭证" : b.lot?.hold ? "查看暂停状态" : "验货签收",
            store,
          ) +
            (t.received
              ? "　" +
                btn(
                  b.lot?.hold ? "查看暂停状态" : "顾客码下载",
                  "codes(" + i + "," + store + ")",
                  "link",
                  "scan",
                )
              : ""),
        ]
      }),
    role !== 0,
  ) + (role!==0 && !query.trim() && filtered.length>4 ? rosterMore(filtered.length-4,"批") : "")
}
function buyerList() {
  const homes = owners
    .map((name, p) => {
      if (+(p >= 6) !== buyer) return ""
      const a = byOwner(p),
        batch = a.find((b) => b.status === "待售") || a.find(tradeBatch),
        farm = a[0]
      const action = batch
        ? tradeAction(batch)
        : a.length === 1
          ? detail(farm.i, "查看档案")
          : btn("选择批次", "tradeFarmLots(" + p + ")", "link")
      const main = batch || a.slice().sort((x,y)=>y.stock-x.stock)[0]
      const stock = ["羊","牛"].map(name=>{
        const animals=a.filter(x=>kind(x)===name)
        return animals.length ? name+" "+fmt(sum(animals,x=>x.stock))+unit(animals[0]) : ""
      }).filter(Boolean).join(" · ")
      return `<article class="trade-house${batch ? " trading" : ""}">
        <button class="trade-owner" style="--flock:url('${tradeImage(main)}')" onclick="ownerGo(${p})" title="进入${name}的牧民端">
          ${avatar(p)}
          <span><b>${name}</b>${p === 7 || p === 8 ? "<small>共管</small>" : ""}
          <span>${farm.area} · ${farm.farm}</span></span>
          <span class="herd-count">${stock}<small>当前存栏</small></span>${ic("right", 16)}
        </button>
        <div class="between"><small>${batch ? batch.status + " · " + batch.tradeQty + " " + unit(batch) : a.length + " 个养殖批次"}</small>${action}</div>
      </article>`
    })
    .join("")
  return panel(
    "名下牧户",
    `<div class="trade-contacts">${homes}</div>` + rosterMore(owners.filter((_,p)=>+(p>=6)===buyer).length-3,"户"),
    tag("对接 " + company),
    "buyer-contacts",
  )
}
function coldPanel(j, pub = false, received = "") {
  let a = alarm(j),
    events = st.events.filter(
      (e) => e.j === j && (!e.done || e.time >= received),
    ),
    [lo, hi] = lim(j),
    hot = a?.type === "超温",
    offline = a && !hot,
    values = [0.48, 0.61, 0.35, 0.56, 0.42, 0.5, 0.45].map(
      (x) => +(lo + x * (hi - lo)).toFixed(1),
    ),
    today = now().slice(0,10),
    dates = values.map((_,i) => dayOffset(today,i-6)),
    labels = dates.map(d=>d.slice(5))
  // Keep the daily preview aligned with the device's current state. No sample while disconnected.
  for (let n=0;n<6;n++) {
    if (events.some(e=>e.type==="超温" && e.time.slice(0,10)<=dates[n] && (!e.done||e.done.slice(0,10)>=dates[n]))) values[n]=+(hi+2.3).toFixed(1)
  }
  if (offline) {
    labels.pop()
    values.pop()
  } else values[6]=parseFloat(temp(j))
  return panel(
    "门店冷链",
    `<div class="between"><div class="big ${a ? "warn" : ""}">${temp(j)}</div>${tag(a ? a.type + "告警" : "在线 · 市电正常", a ? "red" : "")}</div><div class="muted">${offline?"截至昨日":"近 7 天"} · 正常区间 ${lo}～${hi}℃　${offline ? "上报中断 · " + (a.type === "断电" ? "市电断开" : "市电正常") : ""}</div>
${chart([values], labels, ["温度"], [lo, hi], hot)}
${events.map((e) => `<div class="event ${e.done ? "" : "warn"}"><b>${esc(e.type)} · ${e.done ? "已处理" : "待处理"}</b>　${esc(e.time)}${e.done ? "<p>" + (pub || !e.user ? "" : esc(e.user) + "　") + esc(e.done) + " 恢复</p>" : ""}</div>`).join("")}
${pub ? "" : controls(j)}`,
    pub
      ? tag("模拟温度")
      : btn("设备设置", "device(" + j + ")", "link", "settings"),
    "cold",
  )
}
function controls(j) {
  return `<div class="actions">${alarm(j) ? btn("处理告警", "handleAlarm(" + j + ")", "btn", "check") : ["超温", "离线", "断电"].map((t, k) => btn("触发" + t, "trigger(" + j + "," + k + ")", k ? "light" : "danger", k ? "" : "bell")).join("")}</div>`
}
const makeBtn = () =>
  st.made
    ? btn("查看新批次码", "codes(4)", "btn", "scan")
    : btn("新建屠宰批次", "createBatch()", "btn", "plus")
function shipmentOverview(){
  const pending=routes.filter(t=>!t.received)
  const groups=[pending,routes.filter(t=>t.received)]
  pop("门店签收明细",groups.map((items,n)=>head((n?"已签收":"待签收")+" · "+items.length+" 单")+
    (items.length?items.map(t=>`<button class="op-shipment" onclick="trace(${t.i},${t.j})">
      ${ledgerName(t.b,t.b.code)}<span>${shop(t.j)}<small>${t.b.lot?.hold?"暂停流通":t.received||"待门店验货"}</small></span>
      <b>${fmt(t.qty)} ${unit(t.b)}</b>${ic("right",15)}</button>`).join(""):empty(n?"尚无签收记录":"当前没有待签收的配送单"))).join(""),"op-shipments")
}
function admin() {
  const devices = Array.from({ length: 12 }, (_, j) => {
    const event = alarm(j)
    const lots = routes
      .filter((t) => t.j === j && t.received)
      .map((t) => t.b.code)
    return { j, event, lots, name: "BX" + pad(j + 1) }
  }).sort((a, b) => Number(!!b.event) - Number(!!a.event))
  const total = devices.length
  const alerts = devices.filter((d) => d.event).length
  const onlineCount=devices.filter(d=>!d.event||d.event.type==="超温").length
  const delivered=routes.filter(t=>t.received).length
  const current = document.querySelector(".op-console")
  let region = current?.querySelector('[data-op-city][aria-pressed=true]')?.dataset.opCity || "all"
  const filter =
    current?.querySelector('[data-op-filter][aria-pressed="true"]')?.dataset
      .opFilter || "all"
  const term = current?.querySelector(".op-search input")?.value || ""
  // Keep the operator's device search during a status refresh.
  queueMicrotask(() => {
    const desk = document.querySelector(".op-console")
    if (!desk || desk.dataset.ready) return
    desk.dataset.ready = "true"
    const filters = [...desk.querySelectorAll("[data-op-filter]")]
    const input = desk.querySelector(".op-search input")
    const cityFilters=[...desk.querySelectorAll("[data-op-city]")]
    const selectedStatus=()=>filters.find(el=>el.getAttribute("aria-pressed")==="true")?.dataset.opFilter||"all"
    for (const item of cityFilters) item.addEventListener("click",()=>{
      region=item.dataset.opCity
      apply(selectedStatus())
    })
    function apply(status) {
      for(const item of cityFilters) item.setAttribute("aria-pressed",String(region===item.dataset.opCity))
      for (const button of filters) {
        button.setAttribute("aria-pressed", status === button.dataset.opFilter)
      }
      const normalized = input.value.toUpperCase().replace(/[\s·]/g, "")
      const matched={all:0,normal:0,warning:0}
      let count = 0
      for (const el of desk.querySelectorAll("[data-op-state]")) {
        const included =
          (region==="all" || region===el.dataset.region) &&
          el.dataset.opKeyword
            .toUpperCase()
            .replace(/[\s·]/g, "")
            .includes(normalized)
        if (included) {
          matched.all++
          matched[el.dataset.opState]++
        }
        el.hidden = !included || (status!=="all" && status!==el.dataset.opState)
        if (!el.hidden) count++
      }
      for (const button of filters) button.querySelector("b").textContent=matched[button.dataset.opFilter]
      desk.querySelector(".op-empty").hidden = count > 0
      desk.querySelector(".op-empty span").textContent =
        !normalized && region==="all" && status === "warning"
          ? "所有设备运行正常，暂无待处理告警。"
          : "没有符合条件的设备"
      desk.querySelector(".op-found").textContent = count + " 台"
    }
    for (const button of filters)
      button.addEventListener("click", () => apply(button.dataset.opFilter))
    input.addEventListener("input", () =>
      apply(
        filters.find((el) => el.getAttribute("aria-pressed") === "true").dataset
          .opFilter,
      ),
    )
    desk.querySelector(".op-empty button").addEventListener("click", () => {
      input.value = ""
      region="all"
      apply("all")
      input.focus()
    })
    apply(filter)
  })
  function sensor({ j, event, lots, name }) {
    const [lo, hi] = lim(j)
    const reading = temp(j)
    const value = parseFloat(reading)
    const missing = !Number.isFinite(value)
    const hot = event?.type === "超温" && !missing
    const excess = hot ? (value - hi).toFixed(1) : ""
    // The scale starts at the configured minimum. Extend it past the limit
    // only for a high reading, leaving the normal band and its boundary visible.
    const span = (hot ? value : hi) - lo
    const position = v => 100 * Math.min(1, Math.max(0, (v - lo) / span)) + "%"
    const gauge = missing
      ? '<div class="op-gauge op-no-signal" aria-hidden="true"></div>'
      : `<div class="op-gauge" aria-hidden="true" style="--limit:${position(hi)};--value:${position(value)}"><i></i></div>`
    const status = missing
      ? (event?.type === "断电" ? "市电中断" : "上报中断")
      : hot ? "高出上限 " + excess + "℃" : ""
    return `<article class="op-card" data-region="${j>>1}" aria-label="${shop(j)} · ${name}" data-op-state="${event ? "warning" : "normal"}"
        data-op-keyword="${esc([name, sid(j), shop(j), event?.type || "在线", ...lots].join(" "))}">
      <div class="between op-id">
        <b>${ic("snow", 16)} ${name}</b><span>${event ? ic("bell", 14) + esc(event.type) : "在线"}</span>
      </div>
      <h4>${shop(j)}</h4>
      <div class="op-reading">
        ${missing ? '<strong class="op-unavailable">暂无读数</strong>' : `<strong>${reading.slice(0, -1)}<small>℃</small></strong>`}
        <span>${status ? `<b>${status}</b>` : ""}温区 ${lo} ~ ${hi}℃</span>
      </div>
      ${gauge}
      <div class="op-details">
        <span><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 10-12h-8Z"/></svg>电源</span><b>${event?.type === "断电" ? "断电" : "市电"}</b>
        <span>${ic("box", 14)}已存批次</span><b>${lots.join("、") || "—"}</b>
      </div>
      <div class="op-links">
        ${btn("监测详情", "monitor(" + j + ")", "link", "chart")}
        ${event ? btn("处理告警", "handleAlarm(" + j + ")", "link op-attention") : ""}
        ${btn("销售端", "storeGo(" + j + ")", "link", "right")}
      </div>
    </article>`
  }
  const shortcuts = [
    [
      "box",
      st.made?"屠宰批次核验":"新建屠宰批次",
      st.made
        ? "TZ2605 · " +
          (st.flow.transfers?.[4]?.received
            ? "已签收"
            : st.flow.transfers?.[4]
              ? "已出库"
              : "尚未出库")
        : "YZ2605 · 阿尔巴斯白绒山羊",
      makeBtn(),
    ],
    [
      "truck",
      st.received?"门店已签收":"门店验货签收",
      "TZ2601 · 呼和浩特市门店1",
      st.received
        ? btn("查看顾客码", "codes(0,0)", "btn", "scan")
        : btn("验货签收", "trace(0,0)", "btn", "truck"),
    ],
    [
      "bell",
      "冷链告警测试",
      "BX01 · " + temp(0) + " · " + (alarm(0)?.type || "运行正常"),
      controls(0),
    ],
  ]
  return `<main class="wrap op-console">
    <section class="op-hub">
      <div class="op-cover">
        <img src="/ordos-trace/app/meadow/steppe.jpg" alt="">
        <div>
          <span>${ic("settings", 15)} 模拟设备与业务数据</span>
          <h2>管理后台</h2>
          <div class="op-metrics">
            <button type="button" onclick="roleGo(2)">已赋码<b>${products.length}<small> 批</small></b></button>
            <button type="button" onclick="shipmentOverview()">门店签收<b>${delivered}<small> / ${routes.length} 单</small></b></button>
            <button type="button" onclick="document.querySelector('.op-devices').scrollIntoView()">设备在线<b>${onlineCount}<small> / ${total} 台</small></b></button>
          </div>
        </div>
        ${btn("重置数据", "resetAsk()", "light", "back")}
      </div>
      <div class="op-quick adminCards">${shortcuts
        .map(
          ([icon, title, subtitle, action],n) =>
            `<section class="op-job op-job-${n}"><i>${ic(icon, 21)}</i><div><h3>${title}</h3><p>${subtitle}</p></div>${action}</section>`,
        )
        .join("")}</div>
    </section>
    <section class="op-devices">
      <div class="op-tools">
        <h3>冷链设备管理 <span class="op-found" aria-live="polite">${total} 台</span></h3>
        <div class="op-filters" role="group" aria-label="按设备状态筛选">
        ${[
          ["all", "全部", total],
          ["warning", "待处理", alerts],
          ["normal", "运行正常", total - alerts],
        ]
          .map(
            ([key, label, n]) =>
              `<button type="button" data-op-filter="${key}" aria-pressed="${filter === key}">${label} <b>${n}</b></button>`,
          )
          .join("")}
        </div>
        <label class="op-search">${ic("search", 16)}<input type="search" aria-label="搜索设备、门店、批次" placeholder="设备、门店或批次" value="${esc(term)}"></label>
      </div>
      <div class="op-regions" role="group" aria-label="按盟市筛选设备">
        <button data-op-city="all">全部盟市</button>
        ${cities.map((name,i)=>`<button data-op-city="${i}">${name.replace(/市$/,"")}<span class="op-pair">${[2*i,2*i+1].map(j=>`<i class="${alarm(j)?"fault":""}" aria-label="BX${pad(j+1)} ${alarm(j)?.type||"正常"}" title="BX${pad(j+1)} · ${alarm(j)?.type||temp(j)}"></i>`).join("")}</span></button>`).join("")}
      </div>
      <div class="op-grid">
        ${devices.map(sensor).join("")}
        <div class="op-empty" hidden><span>没有符合条件的设备</span><button class="link" type="button">查看全部设备</button></div>
      </div>
    </section>
  </main>`
}
