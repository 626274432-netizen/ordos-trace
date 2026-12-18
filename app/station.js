// Static roadshow edition. Receipts stay in this browser’s independent ledger.
const stationUI = (() => {
  const points = { coop: "合作社共享站", buyer: "收购点地磅", own: "自家通道" }
  const sources = { demo: "模拟过磅", csv: "磅单导入", device: "设备回传" }
  const owned = () => byOwner(owner)
  const receipts = () => {
    const farms = new Set(owned().map((b) => b.p))
    return (st.flow.station || []).filter((r) => farms.has(r.p))
  }
  const pending = (i) => receipts().find((r) => r.i === i && !r.done)
  const usable = (b) => b.stock > 0 && b.i > 4 && !b.sold && !b.exit
  const canUse = () => owned().filter((b) => usable(b) && !pending(b.i))
  const latest = (i) => receipts().find((r) => r.i === i && r.done)
  const problems = (r) => r.rows.filter((row) => row.issue).length
  const receiptTitle = (r) =>
    r.i == null ? "待建批" : batches[r.i]?.id || "已归档"
  const key = () =>
    crypto.randomUUID?.() ||
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  const go = (txt, action, cls = "link", icon = "") =>
    btn(txt, "stationUI." + action, cls, icon)
  const detail = (r) => "show('" + r.id + "')"
  const err = () => '<p class="gs-error" role="alert" hidden></p>'
  const scene = (k) => "/ordos-trace/app/meadow/scale-" + (k < 2 ? "sheep" : "cow") + ".jpg"
  const gateImage = (k) => `<img class="gs-picture" src="${scene(k)}" alt="" />`
  function banner(a) {
    const all = receipts(),
      todo = all.filter((r) => !r.done),
      r = todo[0] || all[0],
      k = r?.k ?? (a.find(usable) || a[0]).k
    return `<section class="gs-banner">
     <div class="gs-copy">
      <div class="gs-overline">${ic("scan", 18)} ${r ? points[r.point] : "合作社共享站"} <span>${r ? sources[r.source] : "设备可共用"}</span></div>
      <h2>${todo.length ? todo.length + " 张磅单待复核" : r ? "过磅已自动入档" : "过磅，自动入档"}</h2>
      <p>${todo.length ? receiptTitle(r) + " · " + problems(r) + " 条异常" : r ? receiptTitle(r) + "　" + r.rows.length + unit(r) + " · 均重 " + r.avg + " kg" : "读耳标、称体重，只核对异常"}</p>
      <div class="gs-actions">${go(todo.length ? "复核异常" : "进入通道", todo.length ? detail(r) : "open()", "btn gs-open", todo.length ? "bell" : "scan")}
      ${go("磅单记录" + ic("right", 14), "list()", "link gs-list")}</div>
     </div><div class="gs-art">${gateImage(k)}</div>
    </section>`
  }
  function batch(b) {
    const record = pending(b.i) || latest(b.i)
    if (!record) return ""
    return `<button type="button" class="gs-batch ${record.done ? "" : "gs-due"}" onclick="stationUI.${detail(record)}">${ic(record.done ? "check" : "bell", 16)}
    ${record.done ? "个体档案 · " + record.rows.length + " 枚耳标" : "待复核 · " + problems(record) + " 条异常"}<small>${record.time.slice(5, 16)}</small>${ic("right", 15)}</button>`
  }
  const summary = (r) =>
    `<div class="gs-note">${ic("pin", 16)} ${points[r.point]} · ${sources[r.source]} · ${esc(r.time.slice(0, 16))}</div>`
  function panel(title, html) {
    pop(title, html, "gs-dialog")
    modal.querySelector(".x").setAttribute("aria-label", "关闭")
  }
  function status(text) {
    const el = modal.querySelector(".gs-error")
    if (!el) return toast(text)
    el.hidden = false
    el.textContent = text
    el.scrollIntoView({ block: "nearest" })
  }
  function list(filter) {
    const device = filter === "device"
    const rec = receipts()
      .filter((r) => !device || r.source === "device")
      .sort((a, b) => Number(a.done) - Number(b.done))
    const lotIds = [...new Set(rec.map((r) => r.i))],
      pendingCount = rec.filter((r) => !r.done).length
    panel(
      device ? "设备回传记录" : "磅单记录",
      `<div class="gs-row"><b>${esc(owned()[0].farm)} · ${rec.length} 笔</b>${device ? go("全部磅单", "list()") : rec.length ? go("进入通道", "open()", "link", "scan") : ""}</div>
      ${
        lotIds.length > 1 || pendingCount
          ? `<div class="gs-find">
        ${lotIds.length > 1 ? `<select aria-label="按养殖批次筛选磅单"><option value="">全部批次</option>${lotIds.map((id) => `<option value="${id}">${receiptTitle({ i: id })}</option>`).join("")}</select>` : ""}
        ${pendingCount ? `<button type="button" aria-pressed="false">待复核 ${pendingCount}</button>` : ""}
      </div><p class="gs-none" hidden>该批次没有待复核磅单。</p>`
          : ""
      }
   ${
     rec.length
       ? rec
           .map(
             (
               r,
             ) => `<button class="gs-ticket" data-batch="${r.i}" data-done="${r.done}" onclick="stationUI.${detail(r)}">
    <span><b>${receiptTitle(r)} · ${breeds[r.k]}</b><small>${r.time.slice(5, 16)} · ${sources[r.source]} · ${r.rows.length} ${unit(r)}</small></span>
    <span class="${r.done ? "" : "gs-amber"}">${r.done ? "均重 " + r.avg + " kg" : "复核 " + problems(r) + " 条"} ${ic("right", 15)}</span>
    </button>`,
           )
           .join("")
       : `<div class="gs-blank">${gateImage((owned().find(usable) || owned()[0]).k)}<h3>${device ? "未收到设备磅单" : "还没有过磅记录"}</h3><p>${device ? "此处仅显示设备回传的批次。" : "入档后，可以查看每批的数量、耳标和体重。"}</p>${device ? go("返回设备回传", "open('device')", "btn") : go("进入通道", "open()", "btn")}</div>`
   }`,
    )
    const find = modal.querySelector(".gs-find")
    if (!find) return
    const selector = find.querySelector("select"),
      review = find.querySelector("button")
    const apply = () => {
      const onlyPending = review?.getAttribute("aria-pressed") === "true"
      const tickets = [...modal.querySelectorAll(".gs-ticket")]
      for (const ticket of tickets)
        ticket.hidden = Boolean(
          (selector?.value && selector.value !== ticket.dataset.batch) ||
          (onlyPending && ticket.dataset.done === "true"),
        )
      modal.querySelector(".gs-none").hidden = tickets.some(
        (ticket) => !ticket.hidden,
      )
    }
    if (selector) selector.onchange = apply
    if (review)
      review.onclick = () => {
        review.setAttribute(
          "aria-pressed",
          String(review.getAttribute("aria-pressed") !== "true"),
        )
        apply()
      }
  }
  let followDevice
  window.addEventListener("ranch", () => followDevice?.())
  function open(mode, preselected) {
    if (mode === "records") return list()
    const lots = canUse(),
      baseLot = lots.find((x) => x.i === preselected) || lots[0] || owned()[0]
    const arrival = mode === "arrival" || !lots.length
    const lastPoint = receipts()[0]?.point || "coop"
    const choice = (name, items, active) =>
      `<div class="gs-toggle">${Object.entries(items)
        .map(
          ([v, t]) =>
            `<label><input type="radio" name="${name}" value="${v}" ${active === v ? "checked" : ""}><span>${t}</span></label>`,
        )
        .join("")}</div>`
    const data = `<div class="gs-guide"><div><span>${ic("scan", 17)} 自动采集</span><b>一次过栏，整批入档</b><p class="gs-point-help"></p></div><div class="gs-art">${gateImage(baseLot.k)}</div></div>
     <form id="gs-start">
     ${choice("source", { demo: "模拟过栏", csv: "导入磅单", device: "设备回传" }, mode === "csv" || mode === "device" ? mode : "demo")}
     <div class="gs-select"><label>采集地点<select name="point">${Object.entries(
       points,
     )
       .map(
         ([v, t]) =>
           `<option value="${v}" ${v === lastPoint ? "selected" : ""}>${t}</option>`,
       )
       .join("")}</select></label>
     <label>采集用途<select name="type"><option value="stock" ${lots.length ? "" : "disabled"}>在栏复称</option><option value="arrival" ${arrival ? "selected" : ""}>新入场建档</option></select></label></div>
     <div data-mode="stock"><label>养殖批次<select name="batch">${lots.map((b) => `<option value="${b.i}" ${b.i === baseLot.i ? "selected" : ""}>${b.id} · ${breeds[b.k]} · ${b.stock} ${unit(b)}</option>`).join("")}</select></label></div>
     <div data-mode="arrival"><div class="gs-select">
       <label>品种<select name="kind">${breeds.map((n, i) => `<option value="${i}" ${baseLot.k === i ? "selected" : ""}>${n}</option>`).join("")}</select></label>
       <label>来源<select name="origin"><option>外购入场</option><option>自繁自育</option><option>转场调入</option></select></label>
       <label>入场日期<input name="start" type="date" required max="${chainToday()}" value="${chainToday()}"></label>
       <label>品牌（选填）<input name="brand" maxlength="24" placeholder="填写实际品牌"></label>
     </div></div>
     <div data-mode="demo">
       <div class="gs-scenario"><div><b>模拟读数异常</b><p>耳标未读、称重不稳</p></div><label class="gs-switch"><input type="checkbox" name="issues" aria-label="模拟读数异常"><i></i></label></div>
     </div>
     <div data-mode="csv">
       <div class="gs-file"><div class="gs-row"><b>每行一枚耳标和体重</b>${go("下载模板", "download()")}</div>
       <p>选择 UTF-8 CSV 文件，首行写「耳标,体重kg」。</p>
       <input type="file" aria-label="选择磅单" name="file" accept=".csv,text/csv" required></div>
     </div>
     <div data-mode="device"><div class="gs-connect">
       <b>设备接入说明</b><p>网页体验支持模拟过栏和 CSV 导入。连接真实设备需使用服务器版。</p>
       <p class="gs-source-help" hidden>新批次的入场日期、来源及品牌由采集点随单提交。</p>
       <p class="gs-no-hardware">当前未接入实体设备</p>
       <details><summary>查看设备对接信息</summary>
         <div class="gs-packet"></div>
         <p>服务器版由同机适配器提交整批磅单。</p>
       </details>
     </div></div>
     <p class="gs-impact"></p>${err()}
     <button type="submit" class="btn gs-run"></button></form>
     <div class="gs-footer">${go("磅单记录", "list()", "link", "time")}<button type="button" class="link" onclick="openNewLot()">手动登记 ${ic("right", 14)}</button></div>`
    panel("过磅通道", data)
    const f = modal.querySelector("#gs-start")
    const guide = modal.querySelector(".gs-guide")
    const startedOwner = owner
    const seen = new Set(receipts().map((r) => r.id))
    followDevice = () => {
      if (!modal.open || !f.isConnected || startedOwner !== owner) {
        followDevice = null
        return
      }
      const incoming = receipts().filter((r) => !seen.has(r.id))
      incoming.forEach((r) => seen.add(r.id))
      const fields = f.elements
      if (fields.source.value !== "device") return
      const match = incoming.find(
        (r) =>
          r.source === "device" &&
          r.point === fields.point.value &&
          r.type === fields.type.value &&
          (r.type === "arrival"
            ? r.k === +fields.kind.value && r.p === owned()[0].p
            : r.i === +fields.batch.value),
      )
      if (match) {
        followDevice = null
        show(match.id)
      }
    }
    const update = () => {
      const fd = new FormData(f),
        type = fd.get("type"),
        source = fd.get("source"),
        arriving = type === "arrival"
      for (const node of f.querySelectorAll("[data-mode]")) {
        node.hidden = ![type, source].includes(node.dataset.mode)
        node
          .querySelectorAll("input,select")
          .forEach((el) => (el.disabled = node.hidden))
      }
      const b = batches[+f.elements.batch.value] || baseLot
      const k = arriving ? +f.elements.kind.value : b.k
      const photo = guide.querySelector("img")
      if (photo.getAttribute("src") !== scene(k)) photo.src = scene(k)
      guide.querySelector(".gs-point-help").textContent =
        f.elements.point.value === "own"
          ? "自家设备读取耳标与体重"
          : "共享设备，无需自购"
      const count = arriving ? (k < 2 ? 36 : 12) : b.stock
      const isDemo = source === "demo",
        hook = source === "device"
      for (const name of ["origin", "start", "brand"]) {
        const field = f.elements[name]
        field.disabled = hook || !arriving
        field.closest("label").hidden = hook
      }
      f.elements.kind.closest("label").style.gridColumn = hook ? "1 / -1" : ""
      f.querySelector(".gs-source-help").hidden = !arriving
      const protectedLot =
        !arriving &&
        latest(b.i)?.source &&
        latest(b.i).source !== "demo" &&
        isDemo
      f.querySelector(".gs-packet").textContent =
        `牧场 p=${arriving ? owned()[0].p : b.p} · ${arriving ? "新批次" : b.id + " i=" + b.i} · ${breeds[k]} k=${k} · ${type} / ${f.elements.point.value}`
      f.querySelector(".gs-impact").textContent = hook
        ? ""
        : protectedLot
          ? "该批次已有设备或导入记录，请选择其他批次模拟过栏。"
          : (isDemo ? "模拟数据仅保存在此浏览器。" : "") +
            (arriving ? "按唯一耳标数增加存栏。" : "只更新均重，存栏不变。")
      const submit = f.querySelector(".gs-run")
      submit.type = "submit"
      submit.disabled = !!protectedLot
      submit.innerHTML = hook
        ? "查看回传记录"
        : isDemo
          ? "开始模拟过栏 · " + count + " " + unit({ k }) + ic("arrow", 17)
          : "检查并导入磅单"
      f.elements.start.required = !hook
      f.querySelector(".gs-error").hidden = true
    }
    f.onchange = update
    update()
    f.onsubmit = async (e) => {
      e.preventDefault()
      if (writing || startedOwner !== owner) return
      const fields = Object.fromEntries(new FormData(f))
      if (fields.source === "device") return list("device")
      const b =
        fields.type === "stock"
          ? canUse().find((x) => x.i === +fields.batch)
          : null
      if (!b && fields.type === "stock")
        return status("批次状态已更新，请重新选择。")
      const request = {
        action: "receive",
        id: key(),
        p: b?.p ?? owned()[0].p,
        k: b?.k ?? +fields.kind,
        i: b?.i ?? null,
        point: fields.point,
        type: fields.type,
        source: fields.source,
        rev,
      }
      if (!b)
        Object.assign(request, {
          brand: fields.brand.trim(),
          origin: fields.origin,
          start: fields.start,
        })
      const submit = f.querySelector(".gs-run")
      submit.disabled = true
      try {
        if (fields.source === "csv") request.rows = await readFile(fields.file)
        else request.rows = simulate(request, b, !!fields.issues)
        if (!f.isConnected || !modal.open) return
        await receive(request, f)
      } catch (e) {
        if (f.isConnected && modal.open) status(e.message)
      } finally {
        submit.disabled = false
      }
    }
  }

  function download() {
    const a = document.createElement("a")
    const url = URL.createObjectURL(
      new Blob(["\uFEFF耳标,体重kg\r\n"], { type: "text/csv;charset=utf-8" }),
    )
    a.download = "weighing.csv"
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function readFile(file) {
    if (!file || !file.size || file.size > 512 * 1024)
      throw Error("请选择不超过 512 KB 的 CSV 文件。")
    const lines = (await file.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((t) => t.trim())
    const parts = (t) =>
      t.split(/[,，]/).map((x) =>
        x
          .trim()
          .replace(/^"(.*)"$/, "$1")
          .trim(),
      )
    if (
      !["耳标,体重kg", "tag,kg", "耳标号,体重kg", "耳标,体重"].includes(
        parts(lines.shift() || "")
          .join(",")
          .toLowerCase(),
      )
    )
      throw Error("请使用下载的两列模板，首行为耳标和体重kg。")
    if (!lines.length) throw Error("磅单中没有称重记录。")
    return lines.map((t, i) => {
      const cells = parts(t)
      if (cells.length !== 2)
        throw Error("第 " + (i + 2) + " 行应有两列，请检查分隔符。")
      return { tag: cells[0], kg: cells[1] }
    })
  }
  const tagFor = (id, n) =>
    "M-" + id.slice(0, 8).toUpperCase() + "-" + String(n + 1).padStart(4, "0")
  function simulate(request, b, issues) {
    const prior = b ? latest(b.i) : null
    if (prior && prior.source !== "demo")
      throw Error("已有导入记录，请使用真实磅单复称。")
    const n = b ? b.stock : request.k < 2 ? 36 : 12,
      cow = request.k >= 2
    if (n > 2000) throw Error("共享通道每单上限 2,000 个体。")
    const rows = Array.from({ length: n }, (_, j) => {
      const old = prior?.rows[j]
      const kg = old
        ? old.kg * (1 + 0.003 * Math.cos(j))
        : (b?.live || [16, 19, 186, 214][request.k]) *
          (1.014 + 0.08 * Math.sin(j * 1.21) + 0.024 * Math.cos(j / 4))
      return {
        tag: old?.tag || tagFor(request.id, j),
        kg: Math.max(cow ? 5 : 0.5, Math.min(cow ? 2000 : 200, +kg.toFixed(2))),
      }
    })
    if (issues) {
      rows[0].tag = ""
      rows[Math.min(n - 1, 1)].kg = null
    }
    if (n > 2) rows.push({ ...rows[n - 1] })
    return rows
  }
  function progress(f, req) {
    const area = document.createElement("div")
    area.className = "gs-reading"
    const simulated = req.source === "demo"
    const total = req.rows.length
    area.innerHTML = `
      <div class="gs-row"><b>${simulated ? "模拟过磅" : "核对磅单"}</b><span>${breeds[req.k]}</span></div>
      <div class="gs-led" aria-hidden="true"><span class="gs-ear"></span>
        <div><b class="gs-kg"></b> kg</div>
      </div>
      <div class="gs-scale"><progress aria-label="读取进度" max="${total}"></progress></div>
      <div class="gs-row"><small>重复读数自动合并</small><span><b class="gs-n"></b> / ${total} 条读数</span></div>`
    f.before(area)
    f.hidden = true
    modal.scrollTop = 0
    const gauge = area.querySelector("progress")
    const current = area.querySelector(".gs-n")
    const ear = area.querySelector(".gs-ear")
    const kg = area.querySelector(".gs-kg")
    const start = performance.now()
    const duration = simulated ? 1550 : 420
    let raf,
      next = 0
    function draw(t) {
      const pct = Math.max(0, Math.min(1, (t - start) / duration))
      const n = Math.max(1, Math.ceil(pct * total))
      gauge.value = n
      // Keep a readout visible long enough to read it even for large batches.
      if (t >= next || n === total) {
        current.textContent = n
        const row = req.rows[n - 1]
        const valid =
          row.kg !== null &&
          Number(row.kg) > 0 &&
          Number.isFinite(Number(row.kg))
        ear.textContent = row.tag ? "耳标 " + row.tag : "未读到耳标"
        kg.textContent = valid ? Number(row.kg).toFixed(2) : "—"
        next = t + 325
      }
      if (pct < 1 && area.isConnected) raf = requestAnimationFrame(draw)
    }
    draw(start)
    return () => {
      cancelAnimationFrame(raf)
      area.remove()
      f.hidden = false
    }
  }
  function localStation(req) {
    const check = (ok, message) => { if (!ok) throw Error(message) }
    const state = JSON.parse(JSON.stringify(st))
    const flow = state.flow
    const ledger = (flow.station ||= [])
    const cancelled = (flow.stationCancelled ||= [])
    const label = (r) => points[r.point] + " · " + sources[r.source]
    const result = {state, lan, rev:rev+1, receiptId:req.id}
    const persist = () => {
      localStorage.setItem(localKey, JSON.stringify(state))
      return result
    }
    const normalize = (item) => {
      const tag = String(item.tag ?? "").trim()
      const v = String(item.kg ?? "").trim()
      return {
        tag: /^[A-Za-z0-9_\u4e00-\u9fff-]{1,32}$/.test(tag) ? tag.toUpperCase() : "",
        kg: /^[+-]?\d{1,8}(?:\.\d{1,5})?$/.test(v) ? +v : null,
        issue: "",
      }
    }
    const stock = (r) => {
      const b = owned().find(x => x.i === r.i)
      check(b && b.p === r.p && b.k === r.k && usable(b), "该批次已更新，请重新选择。")
      return b.stock
    }
    let r = ledger.find(x => x.id === req.id)
    check(!cancelled.includes(req.id), "该单已撤销，请重新采集。")
    const review = req.action === "resolve"
    if (req.action === "receive") {
      if (r) return result
      check(owned().some(x=>x.p===req.p) && breeds[req.k], "请核对牧场和品种。")
      check(req.rows?.length, "未读取到有效磅单。")
      const rows = [], byTag = new Map()
      for (const item of req.rows) {
        const row = normalize(item)
        const first = byTag.get(row.tag)
        if (first) {
          if (first.kg !== row.kg) first.issue = "同一耳标重量不一致，请复秤"
          continue
        }
        if (row.tag) byTag.set(row.tag,row)
        rows.push(row)
        check(rows.length <= 2000, "每单最多 2,000 个体。")
      }
      r = {...req, rows, time:now(), expected:rows.length, done:false, avg:null, repeats:req.rows.length-rows.length}
      delete r.rev
      delete r.action
      if (r.type === "stock") {
        check(!pending(r.i), "本批次已有待复核磅单，请先处理。")
        const n = stock(r)
        check(n === rows.length, "存栏 "+n+unit(r)+"，去重后 "+rows.length+unit(r)+"，请核对后整批重传。")
      } else {
        check(r.type === "arrival" && r.i === null, "请核对入场类型。")
        check(/^\d{4}-\d{2}-\d{2}$/.test(r.start) && r.start <= chainToday(), "请核对入场日期。")
      }
      ledger.unshift(r)
    } else {
      check(r && !r.done && receipts().some(x=>x.id===r.id), "找不到待复核磅单。")
      if (req.action === "cancel") {
        ledger.splice(ledger.indexOf(r),1)
        cancelled.push(r.id)
        return persist()
      }
      check(review, "未知采集操作。")
      if (r.type === "stock") check(stock(r) === r.expected, "存栏已改变，请撤销后重新盘点。")
      const invalid = new Set(r.rows.map((x,i)=>x.issue ? i : -1).filter(i=>i>=0))
      for (const fix of req.fixes) {
        check(invalid.delete(fix.index),"复核行号不正确。")
        r.rows[fix.index] = {...normalize(fix), fixed:true}
      }
      check(!invalid.size,"请复核全部异常。")
    }
    const prior = r.i == null ? null : latest(r.i)
    const history = new Map((prior?.rows || []).map(row=>[row.tag,row.kg]))
    const occupied = new Set(), reserved = new Map(), tags = new Set()
    for (const other of ledger) {
      if (other.done && other.i === r.i) continue
      for (const {tag} of other.rows) {
        if (other.done) occupied.add(tag)
        else reserved.set(tag,other.id)
      }
    }
    const [lo,hi] = r.k < 2 ? [0.5,200] : [5,2000]
    r.rows.forEach((row,i)=>{
      const {tag,kg} = row, issues = row.issue ? [row.issue] : []
      if (!tag) issues.push("耳标缺失或格式不符")
      else if (tags.has(tag)) issues.push("耳标重复")
      else if (occupied.has(tag) || (!history.has(tag) && reserved.has(tag) && reserved.get(tag)!==r.id))
        issues.push("耳标已在其他批次或采集单中使用")
      else if (history.size && !history.has(tag)) issues.push("与本批次已登记的耳标不符")
      tags.add(tag)
      if (kg == null || kg < lo || kg > hi) issues.push("活重应为 "+lo+" 至 "+hi+" kg")
      else if (Math.round(kg*100)/100 !== kg) issues.push("体重最多保留两位小数")
      else if (!review && history.has(tag) && Math.abs(kg-history.get(tag)) > history.get(tag)*0.35+1e-8)
        issues.push("较上次 "+history.get(tag)+" kg 变动超过 35%，请复秤")
      row.issue = issues.join("，")
      if (review) check(!row.issue, "第 "+(i+1)+" 行"+row.issue)
    })
    if (problems(r)) return persist()
    r.done = true
    r.avg = Math.round(r.rows.reduce((s,row)=>s+Math.round(row.kg*100),0)/r.expected)/100
    const count = r.expected, stationId = r.id
    if (r.type === "arrival") {
      r.i = batches.length
      flow.herds[r.i] = {p:r.p,k:r.k,start:r.start,source:r.origin,entry:count,live:r.avg,
        plan:"",brand:r.brand,counted:count,proof:label(r)+" · 耳标去重入场"}
      flow.logs.unshift({i:r.i,type:"入场",date:r.start,count,stationId,text:label(r)+" · "+r.origin})
    }
    flow.logs.unshift({i:r.i,type:"称重",date:r.time.slice(0,10),count,stationId,live:r.avg,source:r.source,
      text:label(r)+" · 平均活重 "+r.avg+" kg"})
    return persist()
  }
  async function receive(req, form) {
    if (writing) return
    writing = true
    const animate =
      form && !matchMedia("(prefers-reduced-motion: reduce)").matches
    const clear = animate ? progress(form, req) : () => {}
    const hold = animate ? (req.source === "demo" ? 1780 : 520) : 0
    const popup = modal.querySelector(".popBody")
    let error
    try {
      if (hold) await new Promise((r) => setTimeout(r, hold))
      const result = localStation(req)
      accept(result)
      if (!modal.open || !popup.isConnected) return
      if (req.action === "cancel") list()
      else show(result.receiptId)
    } catch (e) {
      error = e.name === "QuotaExceededError"
        ? "浏览器存储空间不足，未写入本次磅单。"
        : e.message || "请核对磅单后重试。"
    } finally {
      clear()
      writing = false
    }
    if (error && modal.open && popup.isConnected) status(error)
  }
  function show(id) {
    const r = receipts().find((x) => x.id === id)
    if (!r) return list()
    const b = batches[r.i],
      count = r.rows.length,
      u = unit(r),
      bad = problems(r)
    const available = b && usable(b) && !st.flow.deals[b.i]
    const heading = `<div class="gs-result ${bad ? "gs-wait" : ""}"><div class="gs-line">
    ${ic(bad ? "bell" : "check", 20)} <b>${bad ? "有 " + bad + " 条异常待复核" : r.type === "arrival" ? "已入场并建立养殖档案" : "复称已入档，存栏不变"}</b></div>
    <div class="gs-values"><span><strong>${count}</strong> ${u}<small>${bad ? "待核对批次" : "去重后数量"}</small></span>
    <span><strong>${bad ? count - bad : r.avg}</strong> ${bad ? u : "kg"}<small>${bad ? "已核对" : "平均活重"}</small></span>
    <span><strong>${r.repeats}</strong> 次<small>重复读数</small></span></div></div>
    ${summary(r)}<div class="gs-row"><b>${receiptTitle(r)} · ${breeds[r.k]}</b>${go("全部磅单", "list()")}</div>`
    if (bad) {
      panel(
        "异常复核",
        heading +
          `<form id="gs-fix"><p>仅需处理下列异常。全部核对后才会更新档案。</p>
       ${r.rows
         .map((x, j) =>
           !x.issue
             ? ""
             : `<div class="gs-fix" data-index="${j}"><div class="gs-row"><strong>第 ${j + 1} 条 · ${esc(x.issue)}</strong>
       ${r.source === "demo" ? `<button type="button" class="link" data-fill>${x.tag ? "模拟复称" : "模拟补读"}</button>` : ""}</div>
       <div class="gs-select"><label>耳标<input name="tag" required maxlength="32" value="${esc(x.tag)}" placeholder="请补读耳标"></label>
       <label>活重 / kg<input name="kg" required type="number" step="0.01" min="0.01" value="${esc(x.kg ?? "")}" placeholder="请复称"></label></div></div>`,
         )
         .join("")}
       ${err()}<button class="btn gs-run" type="submit">${ic("check")} 确认并入档</button></form>
       <div class="gs-footer">${go("撤销这张磅单", "cancel('" + id + "')", "link gs-amber")}${btn("稍后处理", "shut()", "link")}</div>`,
      )
      const f = modal.querySelector("#gs-fix")
      const correction = f.querySelectorAll(".gs-fix")
      let snapshot = rev
      for (const node of correction) {
        const button = node.querySelector("[data-fill]")
        if (!button) continue
        button.onclick = () => {
          const j = +node.dataset.index
          const before = b && latest(b.i)?.rows[j]
          const kg =
            before?.kg ||
            r.rows.find((s) => !s.issue)?.kg ||
            b?.live ||
            (r.k < 2 ? 18 : 184)
          const tag = node.querySelector("[name=tag]"),
            weight = node.querySelector("[name=kg]")
          tag.value = before?.tag || r.rows[j].tag || tagFor(r.id, j)
          weight.value = r.rows[j].kg && r.rows[j].kg > 0 ? r.rows[j].kg : kg
          button.textContent = "已补齐"
          node.classList.add("gs-corrected")
        }
      }
      f.onsubmit = (e) => {
        e.preventDefault()
        const fixes = Array.from(correction, (node) => ({
          index: +node.dataset.index,
          tag: node.querySelector("[name=tag]").value.trim(),
          kg: +node.querySelector("[name=kg]").value,
        }))
        receive({ action: "resolve", rev: snapshot, id, fixes }).then(() => {
          // Retry the same immutable pending receipt after unrelated remote changes.
          if (receipts().some((x) => x.id === id && !x.done)) snapshot = rev
        })
      }
      return
    }
    // Partition the confirmed ear tags in centi-kilograms. Never estimate missing weights.
    const weights = r.rows.map(x => Math.round(Number(x.kg) * 100))
    const low = weights.reduce((v,n) => Math.min(v,n), Infinity)
    const high = weights.reduce((v,n) => Math.max(v,n), 0)
    const step = Math.ceil((high - low + 1) / 3)
    const groups = []
    if (low > 0 && high > low) {
      for (let from = low; from <= high; from += step) {
        const to = Math.min(high, from + step - 1)
        const size = weights.filter(n => n >= from && n <= to).length
        const label = from === to ? from / 100 : from / 100 + "–" + to / 100
        if (size) groups.push({ from, to, size, label })
      }
    }
    const histogram = groups.length > 1 ? `<div class="gs-spread">
      <div class="gs-row"><b>活重分布 · kg</b><button type="button" class="link" data-group="-1" aria-pressed="true">全部 ${count} ${u}</button></div>
      <div class="gs-bars">${groups.map((g,i)=>`<button type="button" data-group="${i}" aria-pressed="false">
        <span>${g.label}</span><b>${g.size} ${u}</b>
        <i style="--fill:${pct(g.size,count)}"></i></button>`).join("")}</div></div>` : ""
    const prior = receipts().filter((x) => x.done && x.i === r.i)
    const previous = prior[prior.indexOf(r) + 1]
    panel(
      "过磅详情",
      heading +
        histogram + `<div class="gs-book">
    <label>耳标明细 · ${count} ${u}<input id="gs-query" type="search" placeholder="输入耳标或尾号"></label>
    <div class="gs-table"></div><div class="gs-page"></div></div>
    <div class="gs-footer">${go("磅单记录", "list()", "link", "time")}
     ${available ? btn(st.flow.offers[b.i] ? "管理待售" : "发布待售", "herdUI.sale(" + b.i + ")", "btn", "store") : btn("查看批次", "trace(" + r.i + ")", "btn", "doc")}</div>`,
    )
    const q = modal.querySelector("#gs-query"),
      tableEl = modal.querySelector(".gs-table"),
      nav = modal.querySelector(".gs-page")
    const prev = new Map(previous?.rows?.map((x) => [x.tag, x.kg]) || [])
    let pg = 0, group = -1
    const buttons = modal.querySelectorAll("[data-group]")
    for(const button of buttons) button.onclick = () => {
      const next = +button.dataset.group
      group = group === next ? -1 : next
      for(const el of buttons) el.setAttribute("aria-pressed",String(+el.dataset.group === group))
      pg = 0
      draw()
    }
    function draw() {
      const query = q.value.trim().toUpperCase()
      const range = groups[group]
      const rows = r.rows.filter((x,i) => (!range || weights[i] >= range.from && weights[i] <= range.to) && x.tag.includes(query))
      modal.querySelector(".gs-book label").firstChild.textContent = "耳标明细 · " + rows.length + " " + u
      const max = Math.ceil(rows.length / 6)
      tableEl.innerHTML =
        `<div><b>电子耳标</b><b>活重 kg</b><b>较上次 kg</b></div>` +
        rows
          .slice(pg * 6, pg * 6 + 6)
          .map((x) => {
            const y = prev.get(x.tag)
            const diff = y == null ? null : +(x.kg - y).toFixed(2)
            return `<div><span>${esc(x.tag)} ${x.fixed ? "<em>已复核</em>" : ""}</span><b>${x.kg}</b><span>${diff == null ? "—" : (diff > 0 ? "+" : "") + diff}</span></div>`
          })
          .join("")
      nav.innerHTML = rows.length
        ? `<button ${pg ? "" : "disabled"}>上一页</button>${pg + 1} / ${max}<button ${pg + 1 < max ? "" : "disabled"}>下一页</button>`
        : range ? "当前重量段没有该耳标" : "没有找到该耳标"
      if (rows.length) {
        nav.firstElementChild.onclick = () => {
          pg--
          draw()
        }
        nav.lastElementChild.onclick = () => {
          pg++
          draw()
        }
      }
    }
    q.oninput = () => {
      pg = 0
      draw()
    }
    draw()
  }
  function cancel(id) {
    panel(
      "撤销待复核磅单",
      `<p>撤销后本单不再入档，已登记的存栏和体重保持不变。</p>${err()}<div class="gs-footer">${go("返回复核", "show('" + id + "')")}<button type="button" class="btn gs-cancel">确认撤销</button></div>`,
    )
    modal.querySelector(".gs-cancel").onclick = () =>
      receive({ action: "cancel", id, rev })
  }
  return { open, banner, batch, pending, list, show, cancel, download }
})()
