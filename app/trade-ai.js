// AI interprets language. Eligibility, quantities and order links use the ledger.
window.tradeAI = (() => {
  const sparkle = `<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 0 13Q9 12 10 3M19 0Q19 5 24 5Q19 6 19 11Q18 6 13 5Q18 5 19 0"/></svg>`
  const entry = (procure) => btn(
    sparkle + (procure ? "AI 采购建议" : "AI 报缺"),
    procure ? "tradeAI.plan()" : "tradeAI.input()", "btn ta-cta",
  )
  const link = id => `<button class="ta-link" data-need="${esc(id)}" onclick="tradeAI.plan(this.dataset.need)">${sparkle} 分析这条需求 ${ic("right",15)}</button>`
  const preferences = {
    balanced: ["综合推荐", "先看计划出栏和可售日期，同日优先每公斤活重报价低的批次"],
    price: ["价格优先", "按每只或每头报价从低到高，价格相同优先早出栏"],
    time: ["早出栏优先", "取可售日与计划出栏日中较晚的日期，日期早的排在前面"],
    weight: ["均重优先", "按平均活重从高到低，均重相同优先早出栏"],
  }
  const priorities = Object.keys(preferences)
  const priority = x => priorities.includes(x) ? x : "balanced"
  const option = (v, label) => `<option value="${esc(v)}">${esc(label)}</option>`
  const read = (name, title, choices) =>
    `<label>${title}<select name="${name}" required>${choices}</select></label>`

  function input(procure = false, initialText = "") {
    if (!window.GrassAI) return toast("AI 暂不可用，请使用手动入口")
    const index = procure ? buyer : store
    GrassAI.open({
      kind: "trade", title: procure ? "一句话找货" : "一句话报缺",
      initialText, buttonText: "提取需求并核对",
      placeholder: "说出到货城市、日期、品种、部位和净重，也可以加上采购偏好",
      examples: [
        "下周呼和浩特需要补充 500 公斤阿尔巴斯山羊后腿肉。",
        "下周三呼市缺四百斤阿尔巴斯羊肩肉，优先找便宜的。",
        "下周五包头市二级市场缺八百公斤乌审黑牛牛腩，急用。",
      ],
      onResult: (r, text) => {
        if (index !== (procure ? buyer : store) || role !== (procure ? 1 : 3)) return
        review(procure, r, text)
      },
    })
  }
  function nextWeek() {
    const today = chainToday()
    const start = dayOffset(today, 7 - (new Date(today).getUTCDay() + 6) % 7)
    return `<div class="ta-dates" role="group" aria-label="选择下周到货日">${[..."一二三四五六日"].map((s,i) => {
      const date = dayOffset(start, i)
      return `<button type="button" data-date="${date}">周${s}<small>${date.slice(5)}</small></button>`
    }).join("")}</div>`
  }
  function review(procure, r, text) {
    const j = store, issues = [...r.issues]
    const quote = `<div class="ta-quote">
      <div class="between"><strong>${sparkle} ${procure ? buy(buyer * 6) + " · 临时找货" : shop(j)}</strong>
        <button type="button" class="link ta-edit">修改原话</button></div>
      <p>${esc(text)}</p></div>`
    const retry = () => modal.querySelector(".ta-edit").onclick = () => input(procure, text)
    if (r.intent !== "demand") {
      pop("请重新描述采购需求",quote + `<div class="ta-hint">${esc(issues.join(" ") || "没有识别出补货需求。请一次描述一个品种和部位。")}</div>`)
      retry()
      return
    }
    if (!procure && r.city && r.city !== cities[j >> 1]) {
      const indexes = Array.from({length: 12}, (_, i) => i).filter(i => cities[i >> 1] === r.city)
      pop("到货城市与当前门店不一致", quote + `<div class="ta-hint">您提到了${esc(r.city)}。${indexes.length ? "如需代另一家门店报缺，请先切换并核对。" : "当前没有对应门店，请修改原话。"}</div>
        <div class="ta-shops">${indexes.map(i => `<button class="light" data-shop="${i}">切换至${shop(i)} ${ic("right")}</button>`).join("")}</div>`)
      retry()
      modal.querySelectorAll("[data-shop]").forEach(b => b.onclick = () => {
        storeGo(+b.dataset.shop)
        review(false, r, text)
      })
      return
    }
    if (r.window) issues.push("已识别“" + r.window + "”，请选具体到货日。")
    if (r.k == null || !r.cut) issues.push("请核实品种和部位。")
    if (!r.kg && !issues.length) issues.push("请填写成品净重。")
    const picked = priority(r.priority)
    pop(procure ? "核对找货条件" : "核对补货需求", `<form class="tradeForm" data-need-draft>
      ${quote}
      ${issues.length ? `<div class="ta-hint">${esc(issues.join(" "))}</div>` : ""}
      ${procure ? read("city", "到货城市", option("", "请选择城市") + cities.map(c => option(c,c)).join(""))
        : read("market", "需求来自", option("0", "本店") + option("1","代二级市场反馈"))}
      ${needFields(true)}
      ${r.window === "下周" ? nextWeek() : ""}
      ${procure ? read("priority", "排序偏好", priorities.map(p => option(p, preferences[p][0])).join(""))
        : `<label>补充说明<input name="note" maxlength="64" placeholder="可填写包装规格、采购偏好等"></label>`}
      ${!procure && !r.city ? `<label class="ta-check"><input type="checkbox" required>未识别到唯一城市，确认由${shop(j)}报缺</label>` : ""}
      <button class="btn" type="submit">核对并查看建议 ${ic("arrow")}</button>
      ${procure ? '<small class="muted">仅用于选货，不会新增销售需求或发送邀约。</small>' : ""}
    </form>`)
    retry()
    const form = modal.querySelector("[data-need-draft]"), f = form.elements
    f.k.value = r.k ?? ""
    needCut(form)
    if ([...f.cut.options].some(opt => opt.value === r.cut)) f.cut.value = r.cut
    f.kg.value = r.kg ?? ""
    f.when.value = r.when || ""
    if (procure) {
      f.city.value = r.city || ""
      f.priority.value = picked
    } else {
      f.market.value = r.market ? "1" : "0"
      f.note.value = picked === "balanced" ? "" : preferences[picked][0]
    }
    const dates = form.querySelectorAll("[data-date]")
    f.when.onchange = () => dates.forEach(b => b.setAttribute("aria-pressed", b.dataset.date === f.when.value))
    dates.forEach(b => b.onclick = () => {
      f.when.value = b.dataset.date
      f.when.onchange()
    })
    form.onsubmit = e => {
      e.preventDefault()
      if (writing || !form.reportValidity()) return
      if (procure) return show({
        city:f.city.value, k:+f.k.value, cut:f.cut.value, when:f.when.value, kg:+f.kg.value,
      }, f.priority.value, "临时找货 · 已核对采购偏好")
      if (j !== store || role !== 3) return
      form.querySelector("[type=submit]").disabled = true
      sendNeed(form)
    }
  }

  const needs = () => st.flow.demands.filter(demandForBuyer)
  const find = id => needs().find(d => d.id === id)
  function stale() {
    shut()
    toast("供需已有变化，请重新查看采购建议")
  }
  async function plan(id) {
    const r = id ? find(id) : activeNeed() || needs()[0]
    if (!r) return id ? stale() : input(true)
    pop("AI 采购建议", '<p class="ta-busy" role="status">正在核对采购偏好和待售批次…</p>')
    const pending = modal.querySelector(".ta-busy")
    let picked = "balanced", source
    try {
      const result = await GrassAI.analyze("trade",
        `补货${r.kg}公斤${breeds[r.k]}${r.cut}。${r.note || ""}`)
      picked = priority(result.priority)
      source = picked === "balanced" ? "无特定偏好 · 综合推荐" : "AI 提取偏好 · " + preferences[picked][0]
    } catch {
      source = "AI 暂不可用 · 已按综合规则排序"
    }
    if (!pending.isConnected || !modal.open) return
    if (!find(r.id) || JSON.stringify(find(r.id)) !== JSON.stringify(r)) return stale()
    show(r, picked, source)
  }

  // The farmer's available-for-sale date and planned exit can differ.
  // Availability is a hard filter. Warn about any unconfirmed schedule gap.
  function candidates(r) {
    const today = chainToday()
    return batches.filter(b => b.k === r.k && b.status === "待售" && !st.flow.deals[b.i])
      .map(b => ({ b, o:st.flow.offers[b.i] }))
      .filter(({b,o}) => o?.qty > 0 && o.qty <= b.stock && o.price > 0 && b.live > 0 && o.date)
      .map(({b,o}) => ({b, o, ready:o.date < today ? today : o.date, perKg:o.price / b.live}))
  }
  const expected = x => x.b.plan > x.ready ? x.b.plan : x.ready
  const earlier = (x,y) => expected(x).localeCompare(expected(y))
  const rank = {
    balanced: (x,y) => earlier(x,y) || x.perKg - y.perKg,
    time: (x,y) => earlier(x,y) || y.o.qty - x.o.qty,
    price: (x,y) => x.o.price - y.o.price || earlier(x,y),
    weight: (x,y) => y.b.live - x.b.live || earlier(x,y),
  }
  function history(r, city) {
    const lots = products.filter(b => b.k === r.k && b.lot && !b.lot.hold)
    const shipments = routes.filter(t => lots.includes(t.b) && cities[t.j>>1] === city)
    const legs = shipments.flatMap(t => t.legs)
    const tempRange = legs.length
      ? ` · ${Math.min(...legs.map(l=>l[4])).toFixed(1)}–${Math.max(...legs.map(l=>l[5])).toFixed(1)} °C` : ""
    const alerts = r.id && !r.market && alarm(r.j)
    return `<div class="ta-history">
      <div>${ic("box",17)}<span>同品种加工记录</span><b>${lots.length ? `${lots.length} 批 · 总净重 ${fmt(sum(lots,b => +b.lot.weight))} kg` : "暂无记录"}</b></div>
      <div>${ic("truck",17)}<span>运往${esc(city)}</span><b>${shipments.length ? `${shipments.length} 单 · ${shipments.filter(t => t.received).length} 单已签收${tempRange}` : "暂无同品种运输记录"}</b></div>
      ${alerts ? `<strong>目标门店有${esc(alerts.type)}告警，请先联系门店核实。</strong>` : ""}
      <p>不含暂停流通批次。历史净重含各部位，送检部位无法用于推算产出，运输记录仅供排期参考。</p>
    </div>`
  }
  function card({b,o,ready,perKg}, i, r) {
    const u = unit(b), days = (Date.parse(r.when)-Date.parse(ready)) / 86400000
    const warning = !days ? "到货当天才可售，请先核对现货与运输。" :
      b.plan && b.plan >= r.when ? "计划出栏不早于到货日，请先确认能否提前。" : ""
    const flag = warning ? "核实排期" : !i ? "优先询价" : ""
    return `<article class="ta-lot">
      <div class="ta-farm">
        <img src="${tradeImage(b)}" alt="" width="58" height="56">
        <div><h3>${esc(b.farm)} ${flag ? tag(flag,"gold") : ""}</h3>
        <small>${esc(b.area)} · ${esc(b.name)} · ${esc(b.id)}</small></div>
        <button class="link" data-focus="${b.i}">${ic("pin",15)}地图</button>
      </div>
      <div class="ta-stats">
        <div><small>待售</small><b>${fmt(o.qty)} ${u}</b></div>
        <div><small>平均活重</small><b>${fmt(b.live)} kg</b></div>
        <div><small>报价 / ${u}</small><b>¥${fmt(o.price)}</b></div>
        <div><small>折合 / kg 活重</small><b>¥${perKg.toFixed(2)}</b></div>
      </div>
      <p>可售日期　${esc(o.date)} <span>计划出栏　${esc(b.plan || "未登记")}</span></p>
      <p class="ta-note">${warning || "从可售到期望到货相隔 " + days + " 天，需确认加工、运输排期。"}</p>
      ${b.brand ? `<p>自报品牌 · ${esc(b.brand)}，授权需另核验</p>` : ""}
      <div class="ta-actions">
        <button class="light" data-calc="${b.i}" aria-expanded="false">条件试算 ${ic("down",15)}</button>
        <button class="btn" data-contact="${b.i}">联系牧户 ${ic("arrow",17)}</button>
      </div>
    </article>`
  }
  function show(r, picked, source) {
    const city = r.id ? cities[r.j >> 1] : r.city
    const list = candidates(r), local = list.filter(x => myHerd(x.b))
    const valid = local.filter(x => x.ready <= r.when), late = local.length - valid.length
    const pending = r.id ? linkedOrders(r) : []
    const other = list.some(x => !myHerd(x.b) && x.ready <= r.when)
    const title = r.id ? needFrom(r) + " · " + r.id : city + " · 自主采购"
    pop("AI 采购建议", `<div class="ta-plan">
      <div class="ta-context">
        <select aria-label="选择补货需求" class="ta-need">
          ${r.id ? "" : option("","临时找货 · 未发布")}
          ${needs().map(d => option(d.id, `${d.id} · ${cities[d.j >> 1].replace(/市$/, "")} · ${d.cut}`)).join("")}
        </select>
        <button class="light" onclick="tradeAI.input(true)">${sparkle} 一句话找货</button>
      </div>
      <div class="ta-summary" style="--animal:url('${tradeImage(r)}')">
        <small>${esc(title)}</small>
        <h3>${breeds[r.k]} · ${esc(r.cut)}</h3>
        <p><strong>${fmt(r.kg)}</strong> kg 成品净重</p>
        <small>期望到货　${esc(r.when)}</small>
      </div>
      ${r.note ? `<p class="ta-note">补充说明　${esc(r.note)}</p>` : ""}
      ${pending.length ? `<div class="ta-hint">已关联 ${pending.map(b=>`${esc(b.id)}（${esc(chainStep(b))}）`).join("、")}，请核对进度，避免重复采购。</div>` : ""}
      <div class="ta-match"><b>${buy(buyer * 6)} · 可询价 ${valid.length} 批</b>
        <select aria-label="采购排序" class="ta-sort">${priorities.map(p=>option(p,preferences[p][0])).join("")}</select>
      </div>
      <div class="ta-explain"></div>
      <div class="ta-hint">缺少${esc(r.cut)}可用库存和部位产出率，无法直接估算采购${r.k<2?"只":"头"}数。活重不能抵扣成品净重。</div>
      <div class="ta-matches"></div>
      ${other ? `<button class="light ta-other">切换至${buy((1-buyer)*6)}查看同品种货源 ${ic("arrow",16)}</button>` : ""}
      ${history(r, city)}
    </div>`, "ta-dialog")
    const root = modal.querySelector(".ta-plan"), select = root.querySelector(".ta-need")
    const sort = root.querySelector(".ta-sort")
    select.value = r.id || ""
    select.onchange = () => plan(select.value)
    if (other) root.querySelector(".ta-other").onclick = () => {
      buyerGo(1-buyer)
      r.id ? plan(r.id) : show(r, sort.value, source)
    }
    const draw = () => {
      const p = sort.value
      const sortNote = p === picked ? source : "手动调整排序"
      root.querySelector(".ta-explain").textContent = sortNote + "。只看同品种待售批次，" +
        preferences[p][1] + "。" + (late ? "已排除 " + late + " 批晚于到货日才可售的货源。" : "")
      root.querySelector(".ta-matches").innerHTML = valid.sort(rank[p]).map((x,i)=>card(x,i,r)).join("") ||
        empty(r.when < chainToday() ? "已过期望到货日，请联系销售端重新确认。" : "暂时没有符合条件的待售批次，请与牧户核对可售日期。")
    }
    sort.value = picked
    sort.onchange = draw
    draw()
    const snapshot = () => JSON.stringify([buyer, r.id && find(r.id), candidates(r), r.id && linkedOrders(r)])
    const state = snapshot()
    root.addEventListener("click", e => {
      const btn = e.target.closest("[data-focus],[data-contact],[data-calc]")
      if (!btn) return
      if (role !== 1 || snapshot() !== state) return stale()
      const data = btn.dataset
      const row = valid.find(x => x.b.i === +(data.contact ?? data.focus ?? data.calc))
      if (!row) return stale()
      if (data.calc) return trial(btn, r, row)
      if (data.focus) {
        shut()
        matchDemand(r.id || "")
        focusSupply(row.b.p)
        return
      }
      contactFarm(row.b.i)
      const form = modal.querySelector("form")
      if (!form) return stale()
      form.elements.demandId.value = r.id || ""
      form.elements.qty.value = ""
      form.elements.qty.placeholder = "请核实后填写"
      showOffer(form, row.b.i)
    })
  }

  function trial(button, r, {b,o}) {
    const parent = button.closest(".ta-lot")
    let form = parent.querySelector(".ta-trial")
    if (form) {
      form.hidden = !form.hidden
      button.setAttribute("aria-expanded", !form.hidden)
      return
    }
    parent.insertAdjacentHTML("beforeend", `<form class="tradeForm ta-trial">
      <p>按本批均重试算。请向销售端核实该部位可用库存，向加工厂核实同品种${esc(r.cut)}净重占活重的百分比。</p>
      <div class="tradePair">
        <label>可用库存 / kg<input name="available" type="number" min="0" max="900000" step="0.01" inputmode="decimal" placeholder="无库存填 0" required></label>
        <label>部位产出率 / %<input name="yieldRate" type="number" min="0.01" max="100" step="0.01" inputmode="decimal" placeholder="请填写核实值" required></label>
      </div>
      <output aria-live="polite">两项填齐后试算，仅供询价参考，不作为供货承诺。</output>
    </form>`)
    form = parent.querySelector(".ta-trial")
    button.setAttribute("aria-expanded", true)
    form.onsubmit = e => e.preventDefault()
    const out = form.querySelector("output"), u = unit(b)
    form.oninput = () => {
      if (!form.checkValidity()) {
        out.textContent = "请填写非负库存，产出率应大于 0 且不超过 100%，最多两位小数。"
        return
      }
      const available = +form.elements.available.value
      const deficit = Math.round(Math.max(0,r.kg-available)*100)/100
      const rate = +form.elements.yieldRate.value
      const quantity = Math.ceil((deficit*100 / (b.live*rate)) - 1e-10)
      const cost = Math.round(quantity*o.price*100)/100
      const result = !quantity ? "按所填库存已可覆盖本次需求，请先核实库存是否锁定。" :
        `余缺 ${fmt(deficit)} kg ÷（${fmt(b.live)} kg × ${rate}%），向上取整约 ${fmt(quantity)} ${u}。` +
        (quantity > o.qty ? `超过本批待售量 ${fmt(o.qty)} ${u}。` : `按挂牌价约 ¥${fmt(cost)}，未计加工、运输费。`)
      out.textContent = result + "仅供试算，不承诺供货或到货时间。"
    }
    form.elements.available.focus()
  }
  return { entry, link, plan, input }
})()
