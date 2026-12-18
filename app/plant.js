// A single accepted farm lot creates a single product lot. Packaging lines
// account for its mass; they never produce additional claims or identities.
function plantDesk() {
  return plantUI.queue() + plantHistory()
}
function plantOpen(i) {
  plantUI.open(i)
}
function plantHistory() {
  return plantUI.history()
}

const plantUI = (() => {
  const flow = () => st.flow
  const backlog = (b) =>
    b.i === 4
      ? !st.made && {
          stage: flow().arrivals?.[4]?.accepted ? "已入厂" : "已出栏",
          qty: b.qty,
          live: b.live,
          exitDate: b.end,
        }
      : flow().deals[b.i]
  const pendingLot = (b) => ["已出栏", "已入厂"].includes(backlog(b)?.stage)
  const receipt = (i) => flow().arrivals?.[i]
  const today = () => now().slice(0, 10)
  const kg = (n) => fmt(Math.round(n * 100) / 100) + " kg"
  const action = (s, a, c, icon) => btn(s, "plantUI." + a, c, icon)
  const tab = (s, v) =>
    "<div><span>" + s + "</span><strong>" + v + "</strong></div>"
  const warn = (text) =>
    '<div class="pl-alert">' +
    ic("bell", 16) +
    "<span>" +
    text +
    "</span></div>"
  const invalid = () => {
    shut()
    toast("本批次状态已更新，请重新打开")
    render()
  }
  const update = (b, type, text) =>
    flow().logs.unshift({
      i: b.i,
      type,
      date: today(),
      text: b.id + " · " + text,
    })
  // Filters only affect the incoming list. The active product and its recall action
  // remain linked even when the operator filters by the next task.
  function filterTasks(step) {
    const panel = document.querySelector(".r2 .pl-board")
    if (!panel) return
    const controls = [...panel.querySelectorAll("[data-pl-filter]")]
    const current = controls.find(
      (el) => el.getAttribute("aria-pressed") === "true",
    )
    if (step === current?.dataset.plFilter) step = "all"
    for (const button of controls) {
      button.setAttribute("aria-pressed", button.dataset.plFilter === step)
    }
    let displayed = 0
    for (const card of panel.querySelectorAll("[data-pl-task]")) {
      card.hidden = step !== "all" && card.dataset.plTask !== step
      if (!card.hidden) displayed++
    }
    panel.querySelector(".pl-cards").scrollTop = 0
    const message = panel.querySelector(".pl-empty")
    message.hidden = displayed !== 0
    const label = step === "code" ? "待赋码" : "待核对"
    message.querySelector("span").textContent =
      step === "all"
        ? "当前没有待办批次"
        : "暂无" + label + "的批次"
    message.querySelector("small").hidden = step !== "all"
    message.querySelector("button").hidden = step === "all"
    panel.querySelector(".pl-current-tasks").textContent =
      step === "all" ? "待办批次" : label + "批次"
    panel.querySelector(".pl-current-total").textContent = displayed + " 批"
  }
  function showProducts() {
    const panel = document.querySelector(".plantHistory")
    if (!panel) return
    panel.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    })
    panel.querySelector(".currentLot")?.focus({ preventScroll: true })
  }
  // Products are counted on their recorded processing date, independently of store acceptance.
  let dayOnly = false
  const outputLots = () => dayOnly ? products.filter((b) => b.date === today()) : products
  const net = (b) => Number(b.lot.weight)
  function outputSummary() {
    const list = outputLots()
    const total = sum(list, net)
    const groups = ["羊","牛"].map(animal => {
      const lots = list.filter((b) => kind(b) === animal)
      return { animal, lots, weight: sum(lots, net) }
    })
    const sheepShare = pct(groups[0].weight, total)
    return `<div class="pl-output-body" aria-live="polite">
      <div class="pl-total" style="--share:${sheepShare};--second:${total ? "#dba449" : "#dde7db"}">
        <div class="pl-wheel" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="32" height="32" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 10h16l4 16H4zM13 7a3 3 0 1 1 6 0 3 3 0 1 1-6 0M10 15v6m5-6-4 3 4 3M22 15h-4v6h4v-3h-2"/>
          </svg>
        </div>
        <div class="pl-net"><span>${list.length ? "已赋码 " + list.length + " 批" : "尚无赋码批次"}</span>
          <b>${fmt(Math.round(total*100)/100)} <small>kg</small></b></div>
      </div>
      <div class="pl-kinds">${groups.map(({animal, lots, weight}, index) => `
        <button type="button" ${lots.length ? `onclick="plantUI.byMeat(${index})"` : "disabled"}>
          ${dot(animal + "肉", index ? "#dba449" : "#078267")}
          <span>${total ? pct(weight,total) : "—"}</span><b>${kg(weight)}</b>
          ${lots.length ? ic("right",14) : ""}
        </button>`).join("")}
      </div>
    </div>`
  }
  function setRange(recent) {
    dayOnly = recent
    const panel = document.querySelector(".pl-output")
    panel.querySelectorAll(".pl-period button").forEach((el, i) =>
      el.setAttribute("aria-pressed", String(!!i === recent)))
    panel.querySelector(".pl-output-body").outerHTML = outputSummary()
  }
  function byMeat(index) {
    const animal = ["羊","牛"][index]
    const lots = outputLots().filter((b) => kind(b) === animal)
      .sort((x,y) => y.date.localeCompare(x.date) || y.i - x.i)
    const total = sum(lots, net)
    pop((dayOnly ? "今日" : "累计") + animal + "肉净重", `
      <div class="pl-ticket"><b>${kg(total)}</b>${tag(lots.length+" 个产品批次")}</div>
      <div class="pl-breakdown">${lots.map(b => `
        <button type="button" onclick="plantUI.selectProduct(${b.i})">
          <img src="${tradeImage(b)}" alt="">
          <span><b>${b.code} · <span>${breeds[b.k]}</span></b><small>${b.date} · <span>${b.farm}</span></small>
            ${b.lot.hold ? tag("暂停销售","red") : ""}</span>
          <strong>${kg(net(b))}</strong>${ic("right",16)}
        </button>`).join("")}
      </div>`, "pl-dialog")
  }
  function selectProduct(i) {
    if (!products.some(b => b.i === i)) return invalid()
    shut()
    pickLot(i)
    showProducts()
  }
  function queue() {
    const items = batches
      .filter(pendingLot)
      .sort((x, y) => +(x.i === 4) - +(y.i === 4))
    const held = products.filter((b) => b.lot?.hold)
    const ready = items.filter((b) => backlog(b).stage === "已入厂").length
    return `<div class="pl-board">
       <section class="pl-gate">
         <img class="pl-yard" src="/ordos-trace/app/meadow/plant.jpg" alt="" fetchpriority="high">
         <div class="pl-intro">
            <span>${ic("pin", 15)} 鄂尔多斯 <i></i> ${today().replaceAll("-", ".")}</span>
            <h2>入厂交接与赋码</h2>
            <div class="pl-filters" role="group" aria-label="按作业状态查看批次">
              ${[
                ["receive", "待核对", items.length - ready],
                ["code", "待赋码", ready],
                ["done", "已赋码", products.length],
              ]
                .map(
                  ([v, t, n]) =>
                    `<button type="button" ${v === "done" ? 'onclick="plantUI.showProducts()"' : `data-pl-filter="${v}" aria-pressed="false" onclick="plantUI.filterTasks('${v}')"`}><span>${t} ${ic(v === "done" ? "down" : "right", 13)}</span><b>${pad(n)}<small>批</small></b><i>${ic(v === "done" ? "box" : v === "code" ? "scan" : "doc", 27)}</i></button>`,
                )
                .join("")}
            </div>
         </div>
       </section>
       <div class="pl-work">
       <section class="pl-queue">
         <div class="between">
           <h3 aria-live="polite"><span class="pl-current-tasks">待办批次</span><small class="pl-current-total">${items.length} 批</small></h3>
           ${held.length ? action(held.length + " 批暂停销售", "blocked()", "danger", "bell") : action("风险排查", "inspect(chosenLot)", "link", "search")}
         </div>
         <div class="pl-cards">${items.map(row).join("")}
          <div class="pl-empty" ${items.length ? "hidden" : ""}>
            <i>${ic("check", 19)}</i>
            <div><span>当前没有待办批次</span><small>牧场交付后，新批次将自动列入待核对。</small>
            <button type="button" hidden onclick="plantUI.filterTasks('all')">查看全部</button></div>
          </div>
         </div>
       </section>
       <section class="pl-output">
         <div class="between"><h3>产品净重</h3>
           <div class="pl-period" role="group" aria-label="按屠宰日期统计产品净重">
             <button type="button" aria-pressed="${!dayOnly}" onclick="plantUI.setRange(false)">累计</button>
             <button type="button" aria-pressed="${dayOnly}" onclick="plantUI.setRange(true)">今日</button>
           </div>
         </div>
         ${outputSummary()}
       </section>
       </div>
    </div>`
  }
  function row(b) {
    const d = backlog(b),
      r = receipt(b.i),
      pack = d.stage === "已入厂"
    return `<div class="pl-item" data-pl-task="${pack ? "code" : "receive"}">
      <img class="pl-animal" alt="" src="${tradeImage(b)}">
      <div class="pl-owner">
        <b>${b.farm} <small>${b.id}</small></b>
        <p>${breeds[b.k]} · ${buy(b.p)}</p>
        ${b.brand ? "<p>牧户自报品牌 · " + esc(b.brand) + "</p>" : ""}
        ${r?.issue ? tag("已暂挂 · " + esc(r.issue), "red") : ""}
      </div>
      <div class="pl-qty"><b>${d.qty} ${unit(b)}</b><p>活重 ${kg(d.qty * d.live)}</p></div>
      ${action(pack ? "包装赋码" : r?.issue ? "重新核对" : "入厂核对", "open(" + b.i + ")", r?.issue ? "danger" : "btn", pack ? "scan" : "right")}
    </div>`
  }
  // A sample registration by itself never supplies an assessment.
  function assayAction(b, compact = false) {
    const cls = compact ? "link pl-assay-link" : "light"
    if (LotAssessment.resolve(b))
      return btn("查看鉴定报告" + (compact ? ic("right", 13) : ""), "consumerPage.report(" + b.i + ")", cls)
    if (!b.lot.hold && LotAssessment.canCreate(b))
      return action("补录模拟鉴定" + (compact ? ic("right", 13) : ""), "assay(" + b.i + ")", cls)
    return compact
      ? `<p>${b.lot.hold ? "暂停中 · 待复核" : "送检信息待核对"}</p>`
      : btn("查看送检详情", "consumerPage.report(" + b.i + ")", cls, "doc")
  }
  // For pre-existing lots with only a recorded total, never invent a package split.
  function productBalance(b) {
    const {parts, weight} = b.lot
    if (parts?.length)
      return `<div class="pl-pack">
        <h4>${ic("box",17)} 包装构成</h4>
        <div class="pl-meter" aria-hidden="true">${massBar(parts, weight)}</div>
        <div>${parts.map((part, i) => dot(esc(part.name) + " " + kg(part.kg), colors[i])).join("")}</div>
      </div>`
    const live = b.live * b.tradeQty
    return `<div class="pl-pack">
      <h4>${ic("box",17)} 净重占活重 <b>${live ? pct(weight, live) : "—"}</b></h4>
      <div class="pl-meter" aria-hidden="true"><i style="width:${live ? pct(weight,live) : "0%"}"></i></div>
      <div>本批次仅登记总净重，暂无包装分项。</div>
    </div>`
  }
  function pendingShops(stops) {
    const waiting = stops.filter((t) => !t.received)
    const first = waiting[0]
    const target = waiting.length > 1 ? "logistics(" + first.i + ")" : "trace(" + first.i + "," + first.j + ")"
    return `<button type="button" onclick="${target}">
      ${shop(first.j)}${waiting.length > 1 ? "等 " + waiting.length + " 家" : ""} 待签收 ${ic("right",13)}
    </button>`
  }
  function history() {
    const b = products.find((b) => b.i === chosenLot) || products[0],
      l = b.lot
    const stops = routes.filter((t) => t.i === b.i)
    const n = stops.length,
      received = stops.filter((t) => t.received).length
    const preserveFocus = document.activeElement?.closest(".plantHistory .lotRail")
    queueMicrotask(() => {
      const rail = document.querySelector(".plantHistory .lotRail"),
        active = rail?.querySelector(".currentLot")
      if (!active || rail.dataset.bound) return
      rail.dataset.bound = "true"
      if (preserveFocus) active.focus({ preventScroll: true })
      rail.querySelectorAll("button").forEach((el, i) => {
        el.setAttribute("aria-pressed", el === active)
        const photo = document.createElement("img")
        photo.alt = ""
        photo.src = tradeImage(products[i])
        el.prepend(photo)
      })
      const entry = active.getBoundingClientRect(),
        box = rail.getBoundingClientRect()
      if (entry.left < box.left || entry.right > box.right)
        rail.scrollLeft += entry.left - box.left + (entry.width - box.width) / 2
      if (entry.top < box.top || entry.bottom > box.bottom)
        rail.scrollTop += entry.top - box.top + (entry.height - box.height) / 2
    })
    return `<section class="plantHistory">${slaughter()}
      <div class="pl-allocation">
        ${productBalance(b)}
        <div class="pl-track">
          <h4>${ic("store", 17)} 门店签收 <b>${n ? received + " / " + n + " 家" : "待配送"}</b></h4>
          <progress value="${received}" max="${n || 1}" aria-label="签收门店数"></progress>
          <div class="pl-route-hint">
            ${l.hold ? "暂停流通，等待复核" : !n ? "配送登记后显示收货门店。" : received === n ?
              ic("check",15) + " 全部门店已签收" : pendingShops(stops)}
          </div>
        </div>
      </div>
      <div class="pl-foot ${l.hold ? "pl-halted" : ""}">
        <div class="pl-label">${ic("box", 21)}<div><b>${esc(l.pack)}</b><p>${esc(l.cut)}</p></div></div>
        <div class="pl-label">${ic("doc", 21)}<div><b>${esc(l.report || "待关联送检号")}</b>${assayAction(b, true)}</div></div>
        <div class="pl-label">${ic(l.hold ? "bell" : "store", 21)}<div><b>${l.hold ? "暂停销售" : n ? n + " 家关联门店" : "尚未出库"}</b><p>${l.hold ? "等待复核" : "批次状态"}</p></div></div>
        <div class="line">${transferLink(b)}${action("包装与留样", "file(" + b.i + ")", "light", "doc")}
        ${action(l.hold ? "复核与恢复" : "查流向与召回", "inspect(" + b.i + ")", "danger", "search")}</div>
      </div>
    </section>`
  }
  const wrap = (b, phase, html, submit, text) =>
    pop(
      (phase === 1 ? "入厂核对" : "包装赋码") + " · " + b.id,
      `<form class="pl-form" onsubmit="plantUI.${submit}(event,${b.i})">
        <div class="pl-steps"><b>01　入厂核对</b><i></i><b class="${phase === 2 ? "" : "muted"}">02　包装赋码</b></div>
        <div class="pl-ticket"><div><b>${breed(b)} · ${b.farm}</b><p>${b.area}　/　${buy(b.p)}　/　${backlog(b).exitDate} 出栏</p></div>
        <div><b>${backlog(b).qty} ${unit(b)}</b><p>活重 ${kg(backlog(b).qty * backlog(b).live)}</p></div></div>
        ${html}
        <button class="btn pl-submit">${text}${ic("arrow", 18)}</button>
      </form>`,
      "pl-dialog",
    )
  function open(i) {
    const b = batches[i],
      d = backlog(b),
      r = receipt(i)
    if (!pendingLot(b)) return invalid()
    if (d.stage === "已入厂") return packForm(b)
    const mismatch = r?.issue
    wrap(
      b,
      1,
      `
      ${mismatch ? warn("上次暂挂 · " + esc(mismatch) + "。请核实后再录入。") : ""}
      <div class="pl-pair">
        <label>实到数量（${unit(b)}）<input type="number" name="actual" value="${r?.n ?? d.qty}" min="0" max="99999" required></label>
        <label>产地检疫证明编号（虚拟）<input name="cert" required maxlength="19" pattern="DEMO-[A-Za-z0-9]{1,14}" title="请使用 DEMO- 开头的虚拟编号" value="${esc(r?.cert || b.cert || "DEMO-Q" + pad(i + 1))}"></label>
        <label>${b.isRegistered ? "群体登记与来源批次" : "耳标与来源批次"}<select name="match"><option>一致</option><option ${r && !r.matches ? "selected" : ""}>不一致</option></select></label>
        <label>产地检疫凭证复核<select name="quality">${["合格", "待补证", "不合格"].map((t) => "<option " + (t === r?.quality ? "selected" : "") + ">" + t + "</option>").join("")}</select></label>
      </div>
      <div class="pl-check" role="status"></div>
      <p class="muted">实到数量、来源批次或检疫凭证有一项不符，就会暂挂，复核完成后才可赋码。</p>`,
      "receive",
      "确认入厂",
    )
    modal.querySelector("form").oninput = () => checkArrival(b)
    checkArrival(b)
  }
  function checkArrival(b) {
    const f = new FormData(modal.querySelector("form"))
    const n = Number(f.get("actual")),
      d = backlog(b),
      matches = f.get("match") === "一致"
    const quality = f.get("quality"),
      cert = f.get("cert").trim()
    const issues = []
    if (n !== d.qty)
      issues.push("实到" + n + unit(b) + "，应到" + d.qty + unit(b))
    if (!matches) issues.push("来源不符")
    if (quality !== "合格") issues.push("检疫" + quality)
    const issue = issues.join(" · ")
    const button = modal.querySelector(".pl-submit")
    button.textContent = issue ? "记录差异并暂挂" : "确认入厂"
    button.className = "pl-submit " + (issue ? "danger" : "btn")
    modal.querySelector(".pl-check").innerHTML = issue
      ? warn(esc(issue))
      : '<div class="pl-ok">' +
        ic("check") +
        "来源相符　·　数量一致　·　检疫凭证合格</div>"
    return { n, matches, quality, cert, issue, accepted: !issue, time: now() }
  }
  async function receive(event, i) {
    event.preventDefault()
    if (writing) return
    const b = batches[i],
      d = backlog(b)
    if (d?.stage !== "已出栏") return invalid()
    const r = checkArrival(b)
    if (!flow().arrivals) flow().arrivals = {}
    flow().arrivals[i] = r
    if (r.accepted) d.stage = "已入厂"
    update(
      b,
      r.accepted ? "已入厂" : "入厂暂挂",
      r.issue || "到厂 " + r.n + unit(b) + "，来源与凭证相符",
    )
    if (await save()) {
      if (r.accepted) open(i)
      else toast("批次已暂挂，复核通过前不可赋码")
    }
  }
  function packForm(b) {
    const d = backlog(b),
      demand = flow().demands.find((x) => x.id === d.demandId)
    const mass = b.i === 4 ? b.wt : +(d.qty * d.live * 0.49).toFixed(2)
    const cut = demand?.cut || ["后腿肉", "羊肋排", "牛腩", "牛腱"][b.k]
    wrap(
      b,
      2,
      `
      <div class="pl-pair">
        <label>屠宰日期<input type="date" name="date" required value="${today()}" min="${d.exitDate}" max="${today()}"></label>
        <label>产品总净重（kg）<input required type="number" name="weight" min=".01" step=".01" value="${mass}"></label>
        <label>零售装（0.5 kg / 袋）<input required type="number" name="retail" min="0" value="${Math.floor(mass * 1.2)}"></label>
        <label>团餐装（5 kg / 箱）<input required type="number" name="bulk" min="0" value="${Math.floor(mass * 0.07)}"></label>
      </div>
      <div class="pl-check" role="status"></div>
      <div class="pl-pair">
        <label>送检部位<input required name="cut" maxlength="14" pattern=".*[^ ].*" value="${esc(cut)}"></label>
        <label>检测档案号<input required name="report" maxlength="18" pattern="JC-[A-Za-z0-9]{1,10}(?:-[0-9]{1,3})?" title="请使用 JC- 开头的虚拟编号" value="JC-${b.code}-01"></label>
      </div>
      <p class="muted">草原食品检测中心（虚拟）　·　赋码后可在「包装与留样」补录模拟鉴定。送检编号仅用于关联样品。重量为模拟值，剩余净重自动归为散装。门店签收后可生成顾客码。</p>
      <div class="pl-conflict"></div>`,
      "seal",
      "核销重量并生成屠宰批次码",
    )
    modal.querySelector("form").oninput = () => balance(b)
    balance(b)
  }
  function balance(b) {
    const f = new FormData(modal.querySelector("form"))
    const retail = +f.get("retail"),
      bulk = +f.get("bulk"),
      weight = +f.get("weight")
    const left = (Math.round(weight * 100) - retail * 50 - bulk * 500) / 100
    const d = backlog(b),
      over = weight > d.qty * d.live
    const parts = [
      { name: "零售装", kg: retail * 0.5, qty: retail },
      { name: "团餐装", kg: bulk * 5, qty: bulk },
      { name: "散装", kg: left },
    ]
    const error =
      weight <= 0 || retail < 0 || bulk < 0
        ? "请填写正净重及非负包装数量"
        : over
          ? "产品净重不得超过入厂总活重 " + kg(d.qty * d.live)
          : left < 0
            ? "包装超出净重 " + kg(-left) + "，请减少包装数量"
            : ""
    modal.querySelector(".pl-check").innerHTML = error
      ? warn(error)
      : allocation(parts, weight)
    modal.querySelector(".pl-submit").disabled = !!error
    return { parts, weight, error }
  }
  const colors = ["#078267", "#e5ad49", "#86aabd"]
  const massBar = (parts, weight) => parts.map((part,i) =>
    `<i style="width:${pct(part.kg,weight)};background:${colors[i]}"></i>`).join("")
  function allocation(parts, weight) {
    return `<div class="pl-balance">
      <div class="between"><b>包装重量核销</b><b>${kg(weight)}</b></div>
      <div class="pl-meter">${massBar(parts, weight)}</div>
      <div class="between">${parts.map((t, j) => dot(esc(t.name) + " " + kg(t.kg), colors[j])).join("")}</div>
    </div>`
  }
  async function seal(event, i) {
    event.preventDefault()
    if (writing) return
    const b = batches[i],
      d = backlog(b),
      r = receipt(i)
    if (d?.stage !== "已入厂" || !r?.accepted || r.n !== d.qty || b.processed)
      return invalid()
    const { parts, weight, error } = balance(b)
    if (error) return
    const f = new FormData(event.target),
      date = f.get("date"),
      cert = r.cert
    const report = f.get("report").trim(),
      cut = f.get("cut").trim()
    if (!cut || products.some((t) => t.lot?.report === report)) {
      modal.querySelector(".pl-conflict").innerHTML = warn(
        !cut ? "请填写送检部位" : "该检测档案已关联其他批次，请核对编号",
      )
      return
    }
    flow().lots[i] = {
      code: b.code,
      pack: "NM-" + b.code + "-01",
      lab: "草原食品检测中心（虚拟）",
      cut,
      report,
      weight,
      parts,
      cert,
      date,
      hold: false,
      n: d.qty,
      live: d.live,
    }
    if (i === 4) st.made = { date, weight, cert }
    else d.stage = "已赋码"
    update(b, "包装赋码", b.code + " · 产品净重 " + kg(weight))
    chosenLot = i
    if (await save()) codes(i)
  }
  function file(i) {
    const b = batches[i],
      l = b.lot,
      assay = LotAssessment.resolve(b),
      r = receipt(i)
    const records = flow().logs.filter(
      (t) => t.i === i && ["入厂暂挂", "已入厂", "包装赋码", "模拟鉴定"].includes(t.type),
    )
    pop(
      "包装与留样 · " + b.code,
      `
      <div class="pl-ticket"><div><b>${esc(l.pack)}</b><p>${b.farm}　${b.id} → ${b.code}</p></div>${tag(l.hold ? "暂停销售" : "已赋码", l.hold ? "red" : "")}</div>
      ${info([
        ["入厂核对", r?.time || b.date],
        ["屠宰登记", b.date + " · " + (b.sold || b.exit) + unit(b)],
        [
          "检疫凭证",
          r?.cert || b.cert
            ? btn(esc(r?.cert || b.cert) + " " + ic("right", 14), "proof(" + i + ")", "link")
            : "待核对凭证编号",
        ],
      ])}
      ${l.parts ? allocation(l.parts, l.weight) : kv("产品净重", kg(l.weight))}
      ${head("样品追溯", tag("模拟档案", "gold"))}
      ${info([
        ["送检部位", esc(l.cut || "未登记")],
        ["关联机构", esc(l.lab || "未登记")],
        ["检测档案号", esc(l.report || "待关联")],
        ["模拟鉴定", assay ? esc(assay.id) + " · " + esc(assay.date)
          : l.hold ? "暂停中，待复核" : LotAssessment.canCreate(b) ? "已送检，待补录" : "送检记录待核对"],
      ])}
      <p class="muted">${assay ? esc(assay.name) + "与" + esc(assay.control) + " · 同部位样品对照。" : ""}所列数据均为模拟值，无实际鉴定效力。</p>
      ${records.length ? "<details><summary>查看交接记录</summary>" + records.map((t) => kv(t.date, esc(t.text))).join("") + "</details>" : ""}
      <div class="actions">${btn("屠宰批次码", "codes(" + i + ")", "btn", "scan")}
      ${assayAction(b)}</div>`,
      "pl-dialog",
    )
  }
  function assay(i) {
    const eligible = (b) => b?.processed && b.lot && !b.lot.hold &&
      !LotAssessment.resolve(b) && LotAssessment.canCreate(b)
    const b = batches[i]
    if (publicOnly || role !== 2 || !eligible(b)) return invalid()
    const fingerprint = (item) => JSON.stringify([item.id, item.k, item.code, item.lot])
    const original = fingerprint(b)
    const { name, control } = LotAssessment.names(b.k)
    const measures = ["蛋白质", "脂肪", "嫩度", "肉香浓度"]
    pop(
      "补录模拟鉴定 · " + esc(b.code),
      `<form class="pl-assay">
        <div class="pl-assay-id">
          <img src="${tradeImage(b)}" alt="">
          <div><b>${esc(name)} · ${esc(b.lot.cut)}</b>
          <p>${esc(b.lot.lab)}<br>${esc(b.lot.report)}</p></div>
        </div>
        <div class="between"><b>同部位样品对照</b><button type="button" class="link pl-fill-assay">填入示例值 ${ic("right", 14)}</button></div>
        <div class="pl-assay-fields">
          <strong>指标</strong><strong>${esc(name)}</strong><strong>${esc(control)}</strong>
          ${measures.map((metric, row) => `<div>${metric}<small>${row < 2 ? "g / 100 g" : "10 分制"}</small></div>` +
             [name, control].map((sample, col) =>
               `<input type="number" inputmode="decimal" min="0" max="${row < 2 ? 100 : 10}" step="0.1" required
                aria-label="${esc(sample + metric)}" name="value${row}${col}" placeholder="—">`,
             ).join("")).join("")}
        </div>
        <div class="pl-assay-status" role="status"></div>
        <label class="pl-assay-accept"><input type="checkbox" name="checked" required>
          <span>已核对批次、部位和对照值。保存后，扫码页将显示虚拟报告，无实际鉴定效力。</span></label>
        <button type="submit" class="btn">确认关联模拟报告 ${ic("arrow", 17)}</button>
      </form>`,
      "pl-dialog pl-assay-modal",
    )
    const form = modal.querySelector(".pl-assay")
    const inputs = [...form.querySelectorAll('input[type="number"]')]
    const status = form.querySelector(".pl-assay-status")
    const check = form.elements.namedItem("checked")
    function read() {
      const values = measures.map((_, row) =>
        inputs.slice(row * 2, row * 2 + 2).map(el => el.valueAsNumber),
      )
      const error = inputs.some(el => el.value && !el.validity.valid)
        ? "成分应在 0 至 100 之间，盲评分在 0 至 10 之间，最多一位小数。"
        : [0, 1].some(col => values[0][col] + values[1][col] > 100)
          ? "同一样品每 100 克的蛋白质与脂肪合计不能超过 100 克。"
          : ""
      status.textContent = error
      return error ? null : values
    }
    form.oninput = e => {
      if (e.target !== check) check.checked = false
      read()
    }
    form.querySelector(".pl-fill-assay").onclick = () => {
      const example = b.k < 2
        ? [20.5, 20.2, 4.2, 4.6, 8.1, 7.6, 8.2, 8.4]
        : [19.8, 19.4, 8.6, 8.1, 8.2, 7.9, 7.8, 8.0]
      inputs.forEach((el, n) => { el.value = example[n].toFixed(1) })
      check.checked = false
      read()
    }
    form.onsubmit = async (event) => {
      event.preventDefault()
      if (writing || !modal.open || !form.isConnected || !form.reportValidity()) return
      const current = batches[i]
      if (role !== 2 || !eligible(current) || original !== fingerprint(current)) return invalid()
      const values = read()
      if (!values) return
      const report = LotAssessment.create(current, values)
      if (!report) {
        status.textContent = "样本信息或指标不完整，请核对后重试。"
        return
      }
      current.lot.assay = report
      update(current, "模拟鉴定", report.id + " · " + report.cut)
      chosenLot = i
      if (await save()) consumerPage.report(i)
    }
  }
  function blocked() {
    const blocked = products.filter((b) => b.lot?.hold)
    pop(
      "暂停销售的产品批次",
      blocked
        .map((b) =>
          action(
            "<div><b>" +
              b.code +
              " · " +
              b.farm +
              "</b><p>" +
              esc(b.lot.reason || "等待复核") +
              "</p></div>" +
              ic("right"),
            "inspect(" + b.i + ")",
            "weighRow",
          ),
        )
        .join(""),
    )
  }
  function inspect(i) {
    const b = products.find((t) => t.i === i) || products[0],
      l = b.lot
    i = b.i
    const list = routes.filter((t) => t.i === i),
      agents = [...new Set(list.map((t) => t.a))]
    const received = list.filter((t) => t.received).length
    const reasons = l.hold
      ? ["已复核标签与批号", "已核对留样结果", "复核完成，排除异常"]
      : ["包装标签存疑", "留样结果待核实", "来源批次需复核", "冷链记录异常"]
    pop(
      "风险排查 · " + b.code,
      `
      <div class="pl-ticket"><div><b>${breed(b)}</b><p>${b.farm} · ${b.id} → ${b.code}</p></div>
        <select aria-label="排查批次" onchange="plantUI.inspect(+this.value)">${products.map((p) => '<option value="' + p.i + '" ' + (p === b ? "selected" : "") + ">" + p.code + "</option>").join("")}</select>
      </div>
      ${l.hold ? warn("暂停销售 · " + esc(l.reason || "待复核")) : ""}
      <div class="pl-stats">${tab("经销商", agents.length + " 家")}${tab("涉及门店", list.length + " 家")}${tab("已签收", received + " 家")}</div>
      <div class="pl-impact">${
        agents
          .map(
            (a) =>
              "<div><b>" +
              deal(a) +
              "</b><div>" +
              list
                .filter((t) => t.a === a)
                .map((t) =>
                  btn(
                    shop(t.j) +
                      "　" +
                      t.qty +
                      unit(b) +
                      " " +
                      tag(
                        t.received ? "已签收" : "待签收",
                        t.received ? "" : "gold",
                      ),
                    "plantUI.outlet(" + i + "," + t.j + ")",
                    "pl-shop",
                  ),
                )
                .join("") +
              "</div></div>",
          )
          .join("") || empty("尚未出库，暂无下游门店")
      }</div>
      ${l.actions?.length ? "<details><summary>操作记录 · " + l.actions.length + " 次</summary>" + l.actions.map((t) => kv(t.time, esc(t.action + " · " + t.reason))).join("") + "</details>" : ""}
      <form class="pl-action" onsubmit="plantUI.pause(event,${i},${!!l.hold})">
        <label>${l.hold ? "复核记录" : "暂停原因"}<select required name="reason">${reasons.map((t) => "<option>" + t + "</option>").join("")}</select></label>
        <p class="muted">模拟操作会同步更新销售端、批次核验页和顾客扫码页。不会发送外部通知，也不代表已完成线下召回。</p>
        <button class="${l.hold ? "btn" : "danger"}">${l.hold ? "确认复核并恢复销售" : "暂停该批次销售"}</button>
      </form>`,
      "pl-dialog",
    )
  }
  function outlet(i, j) {
    // A store can receive several lots. Carry the inspected lot across tabs.
    const position = routes.filter((t) => t.j === j).findIndex((t) => t.i === i)
    if (position < 0) return invalid()
    storeGo(j)
    pickArrival(position)
    requestAnimationFrame(() => {
      document
        .querySelector(".salesGrid .arrival")
        ?.scrollIntoView({ block: "center" })
    })
  }
  async function pause(event, i, held) {
    event.preventDefault()
    if (writing) return
    const l = flow().lots[i]
    if (!l || !!l.hold !== held) return invalid()
    const reason = new FormData(event.target).get("reason")
    l.hold = !held
    l.reason = l.hold ? reason : ""
    l.actions = l.actions || []
    l.actions.unshift({ time: now(), reason, action: l.hold ? "暂停" : "恢复" })
    chosenLot = i
    if (await save()) toast(l.code + (held ? " 已恢复销售" : " 已暂停销售"))
  }
  return {
    queue,
    filterTasks,
    byMeat,
    selectProduct,
    setRange,
    showProducts,
    history,
    open,
    receive,
    seal,
    file,
    assay,
    inspect,
    outlet,
    pause,
    blocked,
  }
})()
