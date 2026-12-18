const entryRole = ["farmer", "buyer", "plant", "store"].indexOf(params.get("role"))
let seen = 0,
  mode = 0,
  period = 7,
  page = params.get("role") === "admin" ? 3 : entryRole >= 0 || params.get("map") === "store" ? 2 : params.has("full") ? 1 : 0,
  role = entryRole >= 0 ? entryRole : params.get("map") === "store" ? 3 : 0,
  owner = owners[params.get("owner")] ? Number(params.get("owner")) : 3,
  buyer = params.get("buyer") === "1" ? 1 : 0,
  store = Math.max(0, Array.from({ length: 12 }, (_, j) => sid(j)).indexOf(params.get("shop"))),
  chosen = "",
  query = "",
  view = null,
  timer,
  writing = false
const modal = $("#modal")
// Preserve the current 3D map view when another visitor scans a code.
function refreshStory(current, next) {
  const head = current?.querySelector(".cp-cover")
  const updated = next.content.querySelector(".cp-cover")
  if (!head || !updated || head.dataset.key !== updated.dataset.key) return false
  current.querySelector(".tr-warning")?.remove()
  const notice = next.content.querySelector(".tr-warning")
  if (notice) current.prepend(notice)
  const message = head.querySelector(".tr-greeting")
  const changed = updated.querySelector(".tr-greeting")
  if (message && changed && message.textContent !== changed.textContent)
    message.replaceWith(changed)
  current.querySelector(".cp-body").replaceWith(next.content.querySelector(".cp-body"))
  consumerPage.syncJourney(current)
  return true
}
function render() {
  consumerPage.syncReport()
  if (publicOnly) {
    let i = products.find((b) => b.code === params.get("code"))?.i ?? -1,
      j = params.has("store")
        ? Array.from({ length: 12 }, (_, v) => sid(v)).indexOf(params.get("store"))
        : -1
    const next = document.createElement("template")
    const invalid = !validScanParams || st.scanValid === false || i < 0 ||
      (params.has("store") && !routes.some((t) => t.i === i && t.j === j && t.received))
    document.title = (invalid ? "请核对二维码" : (j < 0 ? "屠宰批次核验" : "顾客溯源档案") + " · " + batches[i].code) + " | 鄂尔多斯草原溯源"
    next.innerHTML = invalid ? lotCheck.unavailable() : scanContent(i, j)
    if (lotCheck.refresh($("#app > .lot-check"), next)) return
    if (!refreshStory($("#app > .cp-story"), next)) {
      $("#app").replaceChildren(next.content)
      consumerPage.syncJourney($("#app > .cp-story"))
    }
    return
  }
  const dashboard = page < 2
  document.body.classList.toggle("isMap", dashboard)
  document.body.dataset.screen = String(page)
  const retail = page === 2 && role === 3,
    procure = page === 2 && role === 1
  const { hero, insights } = page === 0 ? dashboardParts() : { hero: "", insights: "" }
  const [lead, tail] = (dashboard ? hero : page === 2 ? roles() : admin()).split(
    "<!--distribution-->",
  )
  $("#app").innerHTML = nav() + lead
  $("#insights").innerHTML = retail || procure ? tail : insights
  const updates = st.flow.logs
    .filter((e) => batches[e.i])
    .map((e) => {
      const b = batches[e.i]
      return {
        i: b.i,
        farm: b.farm,
        id: b.id,
        tag: e.type,
        date: e.date,
        n: e.count ? e.count + unit(b) : "",
      }
    })
  if (!updates.length) {
    for (const b of products.slice().sort((a, b) => b.date.localeCompare(a.date)))
      updates.push({ i: b.i, farm: b.farm, id: b.id, tag: "包装赋码", date: b.date, n: b.code })
  }
  window.ranch = {
    updates,
    showUpdates: () => showUpdates(updates),
    page,
    retail,
    procure,
    buyer,
    supply: procure ? supplyDesk() : "",
    offerCount: batches.filter((b) => b.status === "待售").length,
    store,
    role,
    stock: sum(batches, (b) => b.stock),
    cattle: sum(
      batches.filter((b) => b.k >= 2),
      (b) => b.stock,
    ),
    processed: sum(products, tradeQty),
    alert: pending().length,
    online: 12 - pending().filter((e) => e.type !== "超温").length,
    scans: records.length,
    hot: scanPanel(),
    areas: mapData(0),
    cities: mapData(1),
    breeds,
    temps: owners.slice(0, 12).map((_, i) => ({
      value: temp(i),
      warning: alarm(i)?.type,
      shop: shop(i),
    })),
    people: owners.map((name, p) => {
      let a = byOwner(p),
        b = a[0]
      return {
        name,
        status: saleStatus(a),
        sheet: markerSheet(a),
        match: a.some((b) => tradeBatch(b) && supplyMatch(b)),
        farm: b.farm,
        area: b.area,
        breed: [...new Set(a.map(breed))].join("、"),
        unit: new Set(a.map(unit)).size > 1 ? "头/只" : unit(b),
        stock: sum(a, (x) => x.stock),
        batches: a,
        buyer: buy(p),
      }
    }),
    routes,
    pasture: panorama(true),
    animal: beast(0),
    ownerGo,
    storeGo,
    monitor,
    codes,
    trace,
    inventory,
    scanStats,
    go,
    toast,
    roleGo,
  }
  enlivenScreen()
  window.dispatchEvent(new Event("ranch"))
}
let lastSection,
  previousTotals = []
function enlivenScreen() {
  const here = page + "-" + (page === 2 ? role : 0)
  const change = lastSection !== here
  lastSection = here
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  if (change) {
    const blocks =
      page === 0
        ? ".home .metric"
        : page === 2
          ? ".roleNav ~ .sectionTitle,.hd-quick>button,.hd-tools>button,.pl-gate,.needBoard,.arrival"
          : ".adminCards > *"
    document.querySelectorAll(blocks).forEach((el, i) =>
      el.animate(
        [
          { opacity: 0.3, transform: "translateY(9px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 350, delay: Math.min(6, i) * 50, fill: "backwards", easing: "ease-out" },
      ),
    )
  }
  document.querySelectorAll(".home .metric .big").forEach((el, i) => {
    const text = el.firstChild
    if (text.nodeType !== Node.TEXT_NODE) return
    const value = Number(text.nodeValue.replaceAll(",", ""))
    const from = previousTotals[i] ?? 0
    if (!Number.isFinite(value) || from === value) return
    previousTotals[i] = value
    const begin = performance.now()
    const tick = (t) => {
      if (!el.isConnected) return
      const f = Math.min(1, Math.max(0, (t - begin) / 670))
      text.nodeValue = fmt(Math.round(from + (value - from) * (1 - (1 - f) ** 3)))
      if (f < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
function showUpdates(updates) {
  const body = updates
    .map(
      (e) =>
        `<button class="journal-item" onclick="trace(${e.i})"><time>${esc(e.date)}</time><span><b>${esc(e.farm)} · ${esc(e.tag)}</b><small>${esc(e.id)}　${esc(e.n)}</small></span>${ic("right")}</button>`,
    )
    .join("")
  pop(
    "批次动态",
    '<p class="muted">按登记顺序展示，点选记录可查看整批档案。</p>' + body,
    "journal",
  )
}
function pop(title, body, cls = "") {
  document.body.append($("#tip"))
  modal.className = cls
  modal.innerHTML = `<div class="between popHead"><h3>${title}</h3>${btn(ic("close", 20), "shut()", "x")}</div><div class="popBody">${body}</div>`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $("#tip").style.display = "none"
}
function shut() {
  document.body.append($("#tip"))
  modal.close()
  view = null
}
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    let r = modal.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      shut()
  }
})
modal.oncancel = () => {
  document.body.append($("#tip"))
  view = null
}
document.addEventListener("click", () => {
  if ($("#roles")) $("#roles").hidden = true
})
function toggleRoles(e) {
  e.stopPropagation()
  $("#roles").hidden = !$("#roles").hidden
}
function toast(s) {
  let t = $("#toast")
  clearTimeout(timer)
  t.textContent = s
  t.style.display = "block"
  timer = setTimeout(() => (t.style.display = "none"), 2600)
}
document.addEventListener("pointermove", (e) => {
  let el = e.target.closest("[data-tip]"),
    t = $("#tip")
  if (!el) {
    t.style.display = "none"
    return
  }
  if (t.parentNode !== (modal.open ? modal : document.body))
    (modal.open ? modal : document.body).append(t)
  t.textContent = el.dataset.tip
  t.style.display = "block"
  t.style.left = Math.max(3, Math.min(innerWidth - t.offsetWidth - 6, e.clientX + 13)) + "px"
  t.style.top = Math.max(4, e.clientY - 55) + "px"
})
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => toast("当前浏览器不支持全屏"))
}
function go(x) {
  shut()
  query = ""
  ledgerMode = 0
  page = x
  if (x === 2 && role === 1 && !activeNeed()) demandPick = ""
  if (x !== 2 || role !== 1) supplyFilter = "all"
  if (x < 2) window.dispatchEvent(new CustomEvent("open-atlas", { detail: x }))
  if (x === 1) {
    mode = 0
    chosen = ""
  }
  render()
  window.scrollTo(0, 0)
}
function roleGo(x) {
  role = x
  go(2)
}
function ownerGo(p) {
  owner = p
  roleGo(0)
}
function buyerGo(p) {
  demandPick = ""
  supplyFilter = "all"
  buyer = p
  roleGo(1)
}
function storeGo(s) {
  arrival = 0
  store = s
  roleGo(3)
}
function setPeriod(v) {
  period = v ? 14 : 7
  $(".scanPanel").outerHTML = scanPanel()
  $(".scanPanel select").focus({ preventScroll:true })
}
function inventory() {
  let total = sum(batches, (b) => b.stock),
    c = sum(
      batches.filter((b) => b.k > 1),
      (b) => b.stock,
    )
  pop(
    "存栏与养殖周期",
    donut(c, total, "牛", "羊", "总存栏") +
      kv("累计出栏 / 已屠宰", sum(batches, issued) + " / " + sum(products, tradeQty) + " 头/只") +
      head("养殖周期分布") +
      ["不足 270 天", "270～359 天", "360 天及以上"]
        .map((s, i) => {
          let n = batches.filter(
            (b) => b.cycle < [270, 360, 10000][i] && b.cycle >= [0, 270, 360][i],
          ).length
          return kv(s, n + " 批") + bar(n, batches.length)
        })
        .join(""),
  )
}
function scanStats(mode = 0) {
  pop(
    ["扫码统计","批次码排行","顾客码排行"][mode],
    donut(countScan(-1, -1), records.length, "批次码", "顾客码", "累计扫码") +
      head("批次扫码排行") +
      ranking(mode),
      "scan-dialog",
  )
}
function resetAsk() {
  pop(
    "重置数据",
    `<p>将清除本轮牧场登记、供需和邀约、屠宰记录、新建批次、签收、设备设置、告警和新增扫码，恢复初始虚拟数据。</p><div class="actions">${btn("取消", "shut()", "light")}${btn("确定重置", "resetDemo()", "danger")}</div>`,
  )
}
async function resetDemo() {
  chosenLot = arrival = 0
  st = fresh()
  if (await save(true)) {
    window.clearLotDrafts?.()
    owner = 3
    demandPick = ""
    supplyFilter = "all"
    store = buyer = mode = 0
    go(0)
    toast("已恢复初始数据")
  }
}
function accept(v) {
  st = v.state
  seen = st.scans.length
  rev = v.rev
  lan = v.lan || ""
  derive()
  render()
}
async function sync(initial = false) {
  if (writing) return
  if (publicOnly && !validScanParams) {
    if (!initial) return
    document.title = "请核对二维码 | 鄂尔多斯草原溯源"
    $("#app").innerHTML = lotCheck.unavailable()
    return
  }
  try {
    if (online) {
      let reqRev = rev,
        r = await fetch(
          initial && publicOnly && !params.has("preview")
            ? "/scan" + location.search
            : "/state" + (publicOnly ? location.search : ""),
          {
            method: initial && publicOnly && !params.has("preview") ? "POST" : "GET",
            cache: "no-store",
          },
        )
      if (!r.ok) throw Error()
      let v = await r.json()
      if (!initial && (v.rev === rev || reqRev !== rev || writing)) return
      accept(v)
    } else {
      try { st = JSON.parse(localStorage.getItem(localKey) || "null") || fresh() } catch { st = fresh() }
      derive()
      if (initial && publicOnly && !params.has("preview")) {
        let b = products.find((x) => x.code === params.get("code")),
          j = params.has("store")
            ? routes.find((t) => t.b === b && sid(t.j) === params.get("store") && t.received)?.j
            : -1
        if (b && j !== undefined) {
          st.scans.push({ i: b.i, j, time: now() })
          try { localStorage.setItem(localKey, JSON.stringify(st)) } catch {}
          derive()
        }
      }
      render()
    }
    if (view && modal.open) {
      let y = modal.scrollTop
      previewUpdate()
      modal.scrollTop = y
    }
  } catch (e) {
    console.error(e)
    if (publicOnly) {
      if (initial) $("#app").innerHTML = lotCheck.unavailable(true)
      else toast("连接中断，批次状态可能已更新，请重新联网核对")
      return
    }
    if (initial) {
      derive()
      render()
    }
    toast("同步不可用，当前显示本机数据")
  }
}
function previewUpdate() {
  if (!canScan(...view)) return shut()
  const next = document.createElement("template")
  next.innerHTML = scanContent(...view)
  if (lotCheck.refresh(modal.querySelector(".lot-check"), next)) return
  if (!refreshStory(modal.querySelector(".cp-story"), next)) showLabelPreview(...view)
}
async function save(reset = false) {
  writing = true
  let ok = false
  try {
    if (online) {
      let r = await fetch("/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: st, rev, seen, reset }),
      })
      if (!r.ok) {
        alert("数据刚刚更新，请重新操作")
        return false
      }
      accept(await r.json())
    } else {
      localStorage.setItem(localKey, JSON.stringify(st))
      derive()
      render()
    }
    shut()
    ok = true
    return true
  } catch (e) {
    alert("保存失败，请检查本地服务或浏览器存储")
    return false
  } finally {
    writing = false
    if (!ok) {
      shut()
      await sync(true)
    }
  }
}
if (!publicOnly && [2, 3].includes(entryRole) && params.get("label")) {
  window.addEventListener(
    "ranch",
    () => {
      const b = products.find((b) => b.code === params.get("label"))
      if (!b) return toast("未找到已赋码的批次，请选择其他批次")
      if (entryRole === 3 && params.has("shop") && params.get("shop") !== sid(store))
        return toast("未找到对应门店，请重新选择")
      codes(b.i, entryRole === 3 ? store : -1)
    },
    { once: true },
  )
}
if (!publicOnly && entryRole === 0 && params.has("station") && !params.has("count"))
  window.addEventListener("ranch", () => stationUI.open(params.get("station")), {once:true})
sync(true).then(() => {
  if (modal.open) return
  if (publicOnly && params.get("report") === "1" && params.has("preview") && params.has("store")) {
    document.querySelector("#app > .cp-story .cp-lab .cp-open")?.click()
    return
  }
  if (!publicOnly) {
    const section = params.get("section")
    const lot = params.get("lot")
    const target = page === 2 && section==="records" && role>0 ? ".work-ledger"
      : page === 2 && section==="details" && role===1 ? ".r1.saleDetail"
      : page === 2 && section==="details" && role===3 ? ".salesGrid"
      : page === 2 && section==="details" && role===0 ? ".hd-cols"
      : page === 0 && section === "overview" ? ".estate-heading"
      : page === 3 && section === "devices" ? ".op-devices"
      : page === 2 && role === 2 && lot ? ".plantHistory" : ""
    if (target) {
      if (target === ".plantHistory") {
        const item = products.find(b => b.code === lot)
        if (item) pickLot(item.i)
        else toast("该批次不存在，已显示首个产品批次")
      }
      const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (target === ".plantHistory")
          $(".plantHistory .currentLot")?.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"})
        document.querySelector(target)?.scrollIntoView({block:"start",behavior:"instant"})
      }))
      if (document.readyState === "complete") reveal()
      else window.addEventListener("load", reveal, {once:true})
      return
    }
  }
  if (!params.get("ai")) return
  const assistant = params.get("ai")
  if (publicOnly) {
    if (assistant === "ask" && params.has("store")) document.querySelector(".cp-story .ask-entry")?.click()
  } else if (entryRole === 0 && assistant === "farm") farmerAI.open()
  else if (entryRole === 1 && assistant === "trade") tradeAI.plan()
  else if (entryRole === 3 && assistant === "trade") tradeAI.input(false)
})
if (online)
  setInterval(() => {
    if (!document.hidden) sync()
  }, 2000)
else window.addEventListener("storage", () => sync())
