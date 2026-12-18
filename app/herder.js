function herderDesk(a) {
  return herdUI.render(a)
}
const herdUI = (() => {
  const money = (n) =>
      n.toLocaleString("zh-CN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    today = () => now().slice(0, 10),
    photo = (k) =>
      `<img alt="" class="hd-photo" data-breed="${Number(k)}" src="/ordos-trace/app/meadow/${["goat", "ewe", "black", "simmental"][Number(k)]}.jpg">`,
    active = () => byOwner(owner).filter((b) => b.stock > 0),
    offer = (b) => st.flow.offers[b.i],
    contract = (b) => st.flow.deals[b.i],
    canOffer = (b) => b.stock && b.i !== 4 && !contract(b),
    eligible = (b) => contract(b)?.stage === "已约定",
    batchName = (b) => b.id + " · " + breeds[b.k],
    hist = (b, type) =>
      st.flow.logs
        .filter((l) => l.i === b.i && (!type || l.type === type))
        .sort((a, b) => b.date.localeCompare(a.date)),
    weight = (b) => (b.stock ? hist(b, "称重")[0]?.live || b.live : b.live),
    status = (b) =>
      contract(b)?.stage ||
      (b.exit ? "已出栏" : b.i === 4 ? "待屠宰" : !b.stock ? "已清栏" : offer(b) ? "待售中" : "在养"),
    tips = (t) => `<p class="hd-tip">${t}</p>`,
    field = (name, label, v, min, max, step = "1") =>
      `<label>${label}<input type="number" inputmode="${step === "1" ? "numeric" : "decimal"}" name="${name}" min="${min}" max="${max}" step="${step}" value="${v}" required></label>`,
    open = (title, body, action, submit) =>
      pop(
        title,
        `<form class="hd-form" data-rev="${rev}" onsubmit="event.preventDefault();herdUI.submit(this,'${action}')">${body}<button type="submit" class="btn">${submit}</button></form>`,
        "hd-dialog",
      ),
    log = (b, type, text, more = {}) =>
      st.flow.logs.unshift({ i: b.i, type, date: today(), text, ...more }),
    act = (text, fn, cls = "link", icon = "") =>
      btn(text, "herdUI." + fn, cls, icon),
    dealLabel = (d, b) =>
      typeof d.buyer === "string" ? esc(d.buyer) : buy(b.p),
    tool = (path, title, t, fn) =>
      `<button onclick="herdUI.${fn}"><i><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></i><span>${title}<small>${t}</small></span>${ic("right", 16)}</button>`
  // A draft lives only in this tab. Video recognition can replace the count
  // without losing the herder's other edits or creating a batch prematurely.
  const draftPrefix = "grass47-entry:"
  const inMemory = new Map()
  const draftKey = (i) => draftPrefix + owner + ":" + (i ?? "new")
  const editable = (b) =>
    b?.isRegistered &&
    !offer(b) &&
    !contract(b) &&
    !stationUI.pending(b.i) &&
    hist(b).every((l) => l.type === "入场")
  function loadDraft(i) {
    const key = draftKey(i)
    try {
      return inMemory.get(key) || JSON.parse(sessionStorage.getItem(key))
    } catch {
      return inMemory.get(key)
    }
  }
  const speciesOf = (k) => (k >= 2 ? "cow" : "sheep")
  const variantKeys = ["k", "brand", "entry", "proof", "counted", "live"]
  function storeDraft(f) {
    const key = draftKey(f.dataset.index || null)
    const data = Object.fromEntries(new FormData(f))
    const variants = loadDraft(f.dataset.index || null)?.variants || {}
    variants[speciesOf(+data.k)] = Object.fromEntries(
      variantKeys.map((name) => [name, data[name]]),
    )
    data.variants = variants
    inMemory.set(key, data)
    try {
      sessionStorage.setItem(key, JSON.stringify(data))
    } catch {}
    const note = f.querySelector(".hd-proof")
    note.hidden = !data.proof
    note.textContent =
      data.proof +
      (data.counted && data.counted !== data.entry ? " · 数量已手动调整" : "")
  }
  function clearDraft(i) {
    const key = draftKey(i)
    inMemory.delete(key)
    try {
      sessionStorage.removeItem(key)
    } catch {}
  }
  window.clearLotDrafts = () => {
    inMemory.clear()
    try {
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith(draftPrefix))
        .forEach((k) => sessionStorage.removeItem(k))
    } catch {}
  }
  function countViaVideo(species) {
    const type =
      species || speciesOf(+(loadDraft(null)?.k ?? byOwner(owner)[0].k))
    if (typeof window.openCounter === "function")
      return window.openCounter(type)
    // If the counter script was missed during an interrupted page load, try it
    // once more without touching the other role screens or the current draft.
    const script = document.createElement("script")
    script.src = "/ordos-trace/app/counter.js?retry=" + Date.now()
    const inform = () => {
      script.remove()
      if (typeof window.openCounter === "function")
        return window.openCounter(type)
      if (modal.open && modal.querySelector(".hd-register")) {
        const tip = modal.querySelector(".hd-tip")
        tip.textContent =
          "暂时无法加载视频工具，可先手动填写入场数量。请检查本地服务后重试。"
        modal.querySelector("[name=entry]").focus()
      } else {
        pop(
          "视频工具未加载",
          '<p>请检查本地服务是否在运行，也可直接填写数量。</p><div class="actions">' +
            btn("重试", "shut();herdUI.countViaVideo()", "light") +
            btn("手动登记", "openNewLot()") +
            "</div>",
        )
      }
    }
    script.onerror = script.onload = inform
    document.head.appendChild(script)
  }
  window.openNewLot = (count, proof, species) => {
    const f = modal.open && modal.querySelector(".hd-register")
    // Keep edits on the same batch if the counter is entered from that form.
    const edit = f?.dataset?.index
    if (f) storeDraft(f)
    openLot(count, proof, edit ? +edit : null, species)
  }
  function openLot(count, proof, i = null, species) {
    const b = i === null ? null : batches[i]
    if (i !== null && !editable(b)) {
      shut()
      return toast("批次已有后续记录，入场信息已锁定")
    }
    const saved = loadDraft(i)
    const draft = saved || st.flow.herds[i]
    const farm = byOwner(owner)[0]
    const fromCounter = Number.isInteger(count) && count >= 0
    const defaultK = Number(draft?.k ?? farm.k)
    const type = species || speciesOf(defaultK)
    const row =
      type === speciesOf(defaultK)
        ? draft
        : {
            start: draft?.start,
            source: draft?.source,
            plan: draft?.plan,
            ...draft?.variants?.[type],
          }
    const k = Number(
      row?.k ?? (type === speciesOf(farm.k) ? farm.k : type === "cow" ? 2 : 0),
    )
    const photoFor = (value) =>
      photo(
        speciesOf(k) === speciesOf(value)
          ? k
          : (draft?.variants?.[speciesOf(value)]?.k ??
              (speciesOf(farm.k) === speciesOf(value) ? farm.k : value)),
      )
    const dates = row?.start ?? today()
    const byMonth = row?.plan?.length === 7
    const evidence = fromCounter
      ? String(proof || "视频计数")
      : row?.proof || ""
    const amount = fromCounter ? count : (row?.entry ?? "")
    const counted = fromCounter ? count : (row?.counted ?? "")
    const limit = 99999
    const options = (k) =>
      breeds
        .map((title, j) =>
          kind({ k }) === kind({ k: j })
            ? `<option value="${j}" ${k === j ? "selected" : ""}>${title}</option>`
            : "",
        )
        .join("")
    pop(
      b ? "修改入场登记 · " + b.id : "新建养殖批次",
      `<form class="hd-form hd-register" data-index="${i ?? ""}">
        <div class="hd-where">${ic("farm", 17)} <b>${farm.farm}</b> · ${owners[owner]}
        <button type="button" class="link hd-startover">${b ? "还原" : "重新填写"}</button></div>
        <div class="hd-pair hd-kinds" role="group" aria-label="入场种类">
          ${[0, 2].map((value) => `<button type="button" data-kind="${value}" aria-pressed="${kind({ k: value }) === kind({ k })}">${photoFor(value)}<b>${value === 0 ? "小羊" : "牛犊"}</b>${ic("check", 18)}</button>`).join("")}
        </div>
        <div class="hd-pair">
          <label>开始养殖日期<input type="date" name="start" max="${today()}" required value="${esc(dates)}"></label>
          <label>入场来源<select name="source">${["自繁自育", "外购入场", "转场调入"].map((t) => `<option ${row?.source === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        </div>
        ${row?.sourceDetail ? `<label>来源备注（牧户自用）<input name="sourceDetail" maxlength="60" value="${esc(row.sourceDetail)}"></label>` : ""}
        <div class="hd-pair hd-breed">
          <label>品种<select name="k">${options(k)}</select></label>
          <label>品牌（选填）<input name="brand" maxlength="24" placeholder="登记实际品牌名" value="${esc(row?.brand ?? "")}"></label>
        </div>
        <div class="hd-number">
          <label><span>入场数量 / <span data-unit>${unit({ k })}</span></span>
            <input name="entry" type="number" inputmode="numeric" min="1" max="${limit}" required placeholder="填写数量" value="${esc(amount)}">
          </label>
          <button type="button" class="hd-scan">${ic("scan", 18)} 视频接入</button>
          <input type="hidden" name="proof" value="${esc(evidence)}">
          <input type="hidden" name="counted" value="${esc(counted)}">
          <p class="hd-proof" aria-live="polite" hidden></p>
        </div>
        <div class="hd-pair">
          <label>平均活重 / kg（选填）<input type="number" name="live" inputmode="decimal" min="0.1" max="3000" step="0.01" placeholder="可稍后称重" value="${esc(row?.live ?? "")}"></label>
          <label>计划出栏${byMonth ? "月份" : ""}（选填）<input type="${byMonth ? "month" : "date"}" name="plan" min="${esc(byMonth ? dates.slice(0, 7) : dates)}" ${byMonth ? 'pattern="[0-9]{4}-(0[1-9]|1[0-2])" placeholder="年-月"' : ""} value="${esc(row?.plan ?? "")}"></label>
        </div>
        <p class="hd-tip">品牌由牧户自行填写。登记后可在「我的牛羊」修改，首次防疫、称重或发布待售后锁定入场记录。</p>
        <button type="submit" class="btn">${ic("check")}${b ? "保存修改" : "确认入场登记"}</button>
      </form>`,
      "hd-dialog hd-register-modal",
    )
    const f = modal.querySelector(".hd-register")
    const fields = f.elements
    const original = JSON.stringify(st.flow.herds[i])
    f.addEventListener("input", () => storeDraft(f))
    f.addEventListener("change", () => {
      fields.plan.min = byMonth ? fields.start.value.slice(0, 7) : fields.start.value
      const target = f.querySelector('.hd-kinds [aria-pressed="true"] img')
      if (+target.dataset.breed !== +fields.k.value)
        target.outerHTML = photo(+fields.k.value)
      storeDraft(f)
    })
    f.querySelector(".hd-startover").onclick = () => {
      clearDraft(i)
      openLot(null, "", i)
    }
    f.querySelector(".hd-scan").onclick = () => {
      storeDraft(f)
      countViaVideo(speciesOf(+fields.k.value))
    }
    const buttons = f.querySelectorAll("[data-kind]")
    buttons.forEach(
      (el) =>
        (el.onclick = () => {
          if (el.getAttribute("aria-pressed") === "true") return
          const target = +el.dataset.kind
          buttons.forEach((item) =>
            item.setAttribute("aria-pressed", String(item === el)),
          )
          storeDraft(f)
          const variant = loadDraft(i)?.variants?.[speciesOf(target)]
          const chosenK = Number(
            variant?.k ??
              (speciesOf(target) === speciesOf(farm.k) ? farm.k : target),
          )
          fields.k.innerHTML = options(chosenK)
          f.querySelector("[data-unit]").textContent = unit({ k: target })
          f.querySelector(".hd-scan").innerHTML = ic("scan", 18) + " 视频接入"
          for (const name of variantKeys.slice(1))
            fields[name].value = variant?.[name] || ""
          storeDraft(f)
        }),
    )
    f.onsubmit = async (event) => {
      event.preventDefault()
      if (writing || !f.reportValidity()) return
      if (
        b &&
        (!editable(batches[i]) || original !== JSON.stringify(st.flow.herds[i]))
      ) {
        clearDraft(i)
        shut()
        return toast("批次已更新，请重新查看入场信息")
      }
      const data = Object.fromEntries(new FormData(f))
      const entry = +data.entry,
        k = +data.k
      if (!Number.isInteger(entry) || entry < 1 || entry > limit || !breeds[k])
        return
      if (data.plan && data.plan < data.start.slice(0, byMonth ? 7 : 10))
        return toast("计划出栏时间不能早于入场时间")
      return commitEntry(data, farm, i, f.querySelector(".hd-proof").textContent)
    }
    if (fromCounter || saved || evidence) storeDraft(f)
  }

  async function commitEntry(data, farm, i, evidenceText, assisted = false) {
    const entry = +data.entry, k = +data.k
    const next = i ?? batches.length
    const reg = {
      p: farm.p,
      k,
      entry,
      start: data.start,
      source: data.source,
      ...(data.sourceDetail?.trim() ? { sourceDetail: data.sourceDetail.trim().slice(0, 60) } : {}),
      plan: data.plan,
      live: data.live ? +data.live : null,
      brand: data.brand.trim().slice(0, 24),
      proof: (data.proof || "").slice(0, 128),
      counted: data.counted ? +data.counted : null,
    }
    st.flow.herds[next] = reg
    const text = [
      breeds[k],
      reg.brand,
      reg.source,
      evidenceText,
      reg.live ? "平均 " + reg.live + " kg" : "",
    ]
      .filter(Boolean)
      .join(" · ")
    st.flow.logs = st.flow.logs.filter(
      (l) => l.i !== next || l.type !== "入场",
    )
    log({ i: next }, "入场", text, { date: reg.start, count: entry })
    if (await save()) {
      if (!assisted) clearDraft(i)
      const target = document.querySelector(`.hd-lot[data-lot="${next}"]`)
      target?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "nearest",
      })
      target?.classList.add("hd-just-saved")
      toast(
        batches[next].id +
          (i != null ? " 入场记录已更新" : " 已登记入场") +
          " · " +
          entry +
          unit(reg),
      )
    }
  }

  function render(a) {
    const first = a.find((b) => b.stock) || a[0],
      mixed = new Set(a.map(kind)).size > 1,
      u = unit(first),
      sheep = sum(
        a.filter((b) => b.k < 2),
        (b) => b.stock,
      ),
      living = sum(a, (b) => b.stock),
      sales = a.filter((b) => offer(b) && canOffer(b)),
      wait = a.filter((b) => contract(b)?.stage === "邀约"),
      sold = sum(a, (b) => b.exit || b.sold || 0)
    const stockLabel = mixed
      ? `<div class="gs-mixed"><span>${fmt(sheep)}<small>只羊</small></span><span>${fmt(living - sheep)}<small>头牛</small></span></div>`
      : `<div>${fmt(living)}<small> ${u}</small></div>`
    const soldSheep = sum(
      a.filter((b) => b.k < 2),
      (b) => b.exit || b.sold || 0,
    )
    const outLabel = mixed
      ? [
          soldSheep && soldSheep + " 只羊",
          sold - soldSheep && sold - soldSheep + " 头牛",
        ]
          .filter(Boolean)
          .join("、") || "0"
      : sold + " " + u
    return `<div class="hd">
      <div class="gs-overview">
      <div class="hd-land gs-land">${photo(first.k)}<div class="hd-stock"><span>${ic("farm", 19)} 我的存栏</span>${stockLabel}<span>${a.length} 个养殖批次　·　已出栏 ${outLabel}</span></div></div>
      ${stationUI.banner(a)}
      </div>
      ${window.farmerAI?.banner() || ""}
      <div class="hd-quick${wait.length ? " hd-incoming" : ""}" role="group" aria-label="牧场常用操作">
      <button class="hd-new" onclick="openNewLot()"><i>${ic("plus", 25)}</i><span>新建批次<small>登记牛犊和羊羔</small></span></button>
      <div class="hd-tools">
      ${tool("M14 3l7 7m-4-7 4 4m-2-2-3 3m-1-3L4 16l4 4L19 9M6 18l-4 4m8-12 2 2m-5 1 2 2", "防疫登记", "整批记录", "record('防疫')")}
      ${tool("M5 3h14q3 0 3 3l-1 13q0 2-2 2H5q-2 0-2-2L2 6q0-3 3-3ZM6 9q6-5 12 0l-2 4q-4-2-8 0Zm6 3 2-4", "手动称重", "按批次补录", "record('称重')")}
      ${tool("M3 12V4h8l10 10-7 7L3 12Zm4-5v1h1V7zM11 11l4 4m-4 0 4-4", wait.length ? "收购邀约" : sales.length ? "管理待售" : a.some(canOffer) ? (mixed ? "我要出售" : "我要卖" + kind(first)) : "收购进度", wait.length ? wait.length + " 份待确认" : sales.length ? "改数量或撤回" : a.some(canOffer) ? "同步到收购地图" : "查看收购记录", wait.length ? "invitation(" + wait[0].i + ")" : a.some(canOffer) ? "sale()" : "history()")}
      ${tool(paths.truck, "出栏登记", a.some(eligible) ? "确认交付数量" : "关联收购约定", "record('出栏')")}
      </div>
      <button class="hd-count" type="button" onclick="herdUI.countViaVideo()"><i><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4m-10 0v-2m3 2V9m3 5v-3"/></svg></i><span>视频接入<small>本机预览</small></span></button>
      </div>
      <div class="hd-cols"><div class="hd-main"><div class="hd-title"><h3>我的牛羊</h3>${btn("查批次", "findFarm()", "link", "search")}${act("收购记录", "history()", "link", "doc")}</div>
      ${a
        .slice()
        .sort(
          (a, b) =>
            +(status(b) === "邀约") - +(status(a) === "邀约") ||
            (b.isRegistered ? b.i : 0) - (a.isRegistered ? a.i : 0) ||
            b.stock - a.stock,
        )
        .map(batchCard)
        .join("")}
      </div>
      <section class="hd-log${a.length > 1 ? " hd-log-multi" : ""}"><div class="hd-title"><h3>牧场动态</h3>${act("全部记录", "logs()", "link", "time")}</div><div class="hd-box">${diary(eventsFor(a), Math.min(8, 3 * a.length))}</div></section>
      </div>
    </div>`
  }
  function eventsFor(a) {
    const v = a.flatMap((b) => [
      ...b.vax.map(([date, text]) => ({ date, text, type: "防疫", i: b.i })),
      {
        date: b.start,
        text: breeds[b.k],
        type: "入场",
        count: b.entry,
        i: b.i,
      },
      ...(b.exit
        ? [{ date: b.end, text: buy(b.p), type: "出栏", count: b.exit, i: b.i }]
        : []),
    ])
    const logs = st.flow.logs.filter((l) => a.some((b) => b.i === l.i))
    return logs
      .concat(
        v.filter(
          (e) =>
            !logs.some(
              (l) => e.i === l.i && e.type === l.type && e.date === l.date,
            ),
        ),
      )
      .sort((a, b) => b.date.localeCompare(a.date))
  }
  function entries(events) {
    return events.map(
        (l) =>
          `<div class="hd-entry" data-event="${esc(l.type)}"><i>${ic({ 入场: "farm", 防疫: "check", 出栏: "truck", 称重: "chart", 待售: "store", 已约定: "people" }[l.type] || "doc", 17)}</i><b>${esc(l.type)}</b><span>${batches[l.i].id}</span><time>${esc(l.date)}</time><p>${esc(l.stationId ? String(l.text).replace(" · 演示采集 · ", " · 模拟过磅 · ") : l.text)}${l.count ? '<strong class="hd-line-count">' + l.count + " " + unit(batches[l.i]) + "</strong>" : ""}</p></div>`,
      )
      .join("")
  }
  // Filter the full, deduplicated log before limiting the on-card preview.
  const diaryTypes = ["全部", "防疫", "称重", "出栏"]
  let diaryOwner, selected = 0
  function diary(events, limit) {
    if (diaryOwner !== owner) {
      diaryOwner = owner
      selected = 0
    }
    const filters = diaryTypes.map((type, i) => {
      const n = i ? events.filter((e) => e.type === type).length : events.length
      return `<button type="button" aria-pressed="${i === selected}" onclick="herdUI.filterDiary(this,${i})">${type} <b>${fmt(n)}</b></button>`
    }).join("")
    return `<div class="hd-tabs" role="group" aria-label="筛选牧场动态">${filters}</div><div class="hd-events" aria-live="polite" data-limit="${limit}">${preview(events, limit)}</div>`
  }
  function preview(events, limit) {
    const type = diaryTypes[selected]
    const rows = selected ? events.filter((e) => e.type === type) : events
    if (!rows.length)
      return `<div class="hd-no-event">${ic("doc",26)}<span>还没有${type}记录</span>${active().length ? act("登记" + type, "record('" + type + "')","light","plus") : ""}</div>`
    return entries(rows.slice(0, limit))
  }
  function filterDiary(button, index) {
    selected = index
    const tabs = button.parentElement
    for (const el of tabs.children) el.setAttribute("aria-pressed", String(el === button))
    const container = tabs.nextElementSibling
    container.innerHTML = preview(eventsFor(byOwner(owner)), +container.dataset.limit)
  }
  function openLog() {
    const a = byOwner(owner)
    const picker =
      a.length > 1
        ? `<select class="hd-choose-lot" aria-label="按养殖批次查看记录">
     <option value="">全部养殖批次</option>
     ${a.map((b) => `<option value="${b.i}">${batchName(b)}</option>`).join("")}
    </select>`
        : ""
    pop(
      "牧场记录",
      `${picker}<div class="hd-filters" role="group" aria-label="按事项筛选"></div><div class="hd-history"></div>`,
      "hd-dialog hd-wide",
    )
    const select = modal.querySelector(".hd-choose-lot")
    if (select)
      select.onchange = () =>
        showEvents(
          select.value === "" ? a : a.filter((b) => b.i === +select.value),
        )
    showEvents(a)
  }
  function showEvents(a) {
    const bar = modal.querySelector(".hd-filters")
    bar.replaceChildren()
    modal.querySelector(".hd-history").innerHTML = entries(eventsFor(a))
    const items = [...modal.querySelectorAll(".hd-entry")]
    const filters = ["全部", ...new Set(items.map((el) => el.dataset.event))]
    for (const type of filters) {
      const pill = document.createElement("button")
      pill.type = "button"
      pill.textContent =
        type +
        " " +
        items.filter((el) => type === "全部" || el.dataset.event === type)
          .length
      pill.setAttribute("aria-pressed", String(type === "全部"))
      pill.onclick = () => {
        for (const item of items)
          item.hidden = type !== "全部" && item.dataset.event !== type
        for (const btn of bar.children)
          btn.setAttribute("aria-pressed", String(pill === btn))
      }
      bar.append(pill)
    }
  }
  function ledger(b) {
    return [
      ["当前存栏", b.stock, "#0a8469"],
      ["已出栏", b.exit || b.sold || 0, "#d69532"],
      ["转出", b.transfer, "#79a6b0"],
      ["死亡", b.dead, "#b95a45"],
    ]
  }
  function stockWheel(b, content) {
    let start = 0
    const stops = ledger(b).map(([, n, color]) => {
      const from = start
      start += n
      return `${color} ${pct(from,b.entry)} ${pct(start,b.entry)}`
    })
    return `<span class="hd-wheel" style="background:conic-gradient(${stops.join(",")})">${content}</span>`
  }
  function breakdown(i) {
    const b = byOwner(owner).find((x) => x.i === i)
    if (!b) return
    const u = unit(b)
    const labels = ledger(b).map(([name, count, color]) => `<div>${dot(name, color)}<b>${fmt(count)} ${u}</b></div>`).join("")
    pop("存栏明细 · " + b.id,
      `<div class="hd-book-title">${photo(b.k)}<div><b>${breeds[b.k]}</b><p>${b.farm} · <span>${b.start} 入场</span></p></div></div>
       <div class="hd-ledger">${stockWheel(b,`<span>入场数量<b>${fmt(b.entry)} <small>${u}</small></b></span>`)}<div>${labels}</div></div>
       ${btn("查看溯源档案","trace(" + i + ")","light hd-book-more","doc")}`,
      "hd-dialog")
  }
  function metrics(b) {
    const out = !b.stock && (b.exit || b.sold)
    const kg = weight(b)
    return `<div class="hd-facts">
    <button class="hd-counts" type="button" onclick="herdUI.breakdown(${b.i})" aria-label="${b.id} 存栏明细，${out ? '已出栏' : '当前存栏'} ${out || b.stock} ${unit(b)}">
      ${stockWheel(b,ic(out?"truck":"farm",17))}
      <span class="hd-metric"><span>${out ? "已出栏" : "当前存栏"}${ic("right",12)}</span>${fmt(out || b.stock)} <small>${unit(b)}</small></span>
    </button>
    <div class="hd-mass">
      <svg viewBox="0 0 40 40" width="37" height="37" aria-hidden="true" stroke="#a06c1f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path fill="#fff7df" d="M9 4H31Q37 4 36 10L33 31Q32 36 28 36H12Q8 36 7 31L4 10Q3 4 9 4Z"/><path d="M10 16Q20 6 30 16L27 22H13ZM20 21L23 15M16 29H24"/>
      </svg>
      <div class="hd-metric"><span>平均活重</span>${kg ? fmt(kg) + " <small>kg</small>" : !b.stock ? "—" : act("补录重量","record('称重'," + b.i + ")")}</div>
    </div></div>`
  }
  function batchCard(b) {
    const d = contract(b),
      o = offer(b),
      u = unit(b),
      s = status(b)
    return `<section class="hd-box hd-lot" data-lot="${b.i}"><div class="hd-row"><div class="hd-animal">${photo(b.k)}</div><div class="hd-ident"><div class="hd-code">${b.id} ${tag(s, s === "在养" ? "" : "gold")}</div><b>${breeds[b.k]}</b><p>${b.start} 入场 · 养殖 ${b.cycle} 天</p></div>
    ${metrics(b)}</div>
    ${
      b.isRegistered
        ? `<div class="hd-origin"><div><b>${b.brand ? esc(b.brand) : "品牌未填写"}</b> · ${esc(b.source)} <span class="hd-entry-qty">· 入场 ${b.entry}${u}</span></div>
      ${st.flow.herds[b.i]?.sourceDetail ? `<p class="fa-note">来源备注 · ${esc(st.flow.herds[b.i].sourceDetail)}</p>` : ""}
      ${b.proof ? `<p class="hd-count-note">${ic("check", 14)} ${esc(b.proof)}${b.counted && b.counted !== b.entry ? " · 数量已手动调整" : ""}</p>` : ""}</div>`
        : `<div class="hd-bar"><i style="width:${pct(b.g, b.g + b.h)}"></i></div>`
    }
    <div class="hd-row hd-days">${b.isRegistered ? (editable(b) ? act("修改入场登记", "edit(" + b.i + ")", "link", "doc") : dot("入场记录已归档")) : dot("放牧 " + b.g + " 天") + dot("谷饲 " + b.h + " 天", "#edb661")}${btn("溯源档案" + ic("right", 16), "trace(" + b.i + ")", "link")}</div>
    ${stationUI.batch(b)}
    <div class="hd-action"><span>${ic(d || b.exit ? "truck" : o ? "store" : "time", 17)}<span>${d ? dealLabel(d, b) + " · " + d.qty + u + " × ¥" + fmt(d.price) + "<br>" + (d.exitDate ? "出栏于 " + d.exitDate : "约定日期 " + esc(d.when)) : b.exit ? buy(b.p) + " · ¥" + fmt(b.price) + " / " + u : o ? o.qty + u + " 待售 · ¥" + fmt(o.price) + " / " + u + "<br>可售日期 " + esc(o.date) : b.i === 4 ? "已安排入厂，暂不可售" : !b.stock ? "本批次已清栏" : "计划出栏　<time>" + esc(b.plan || "待定") + "</time>"}</span></span>
    ${s === "邀约" ? act("查看邀约", "invitation(" + b.i + ")", "btn", "bell") : eligible(b) ? act("登记出栏", "record('出栏'," + b.i + ")", "btn", "truck") : canOffer(b) ? act(o ? "管理待售" : "发布待售", "sale(" + b.i + ")", "light", o ? "settings" : "plus") : ""}</div></section>`
  }
  function record(type, i) {
    const a = active()
      .filter((b) => type !== "出栏" || eligible(b))
      .reverse()
    if (!a.length) {
      const invite = active().find((b) => contract(b)?.stage === "邀约"),
        posted = active().find((b) => canOffer(b) && offer(b))
      const [hint, cta] =
        type !== "出栏" || !active().length
          ? [
              "登记牛犊或羊羔后，就能按批次记录防疫和体重。",
              btn("新建批次", "openNewLot()", "btn", "plus"),
            ]
          : invite
            ? [
                "请先确认收购邀约，实际交付后即可登记出栏。",
                act("查看邀约", "invitation(" + invite.i + ")", "btn", "bell"),
              ]
            : posted
              ? [
                  "已发布待售。收到企业邀约并确认约定后，即可登记出栏。",
                  act("管理待售", "sale(" + posted.i + ")", "btn", "store"),
                ]
              : active().some(canOffer)
                ? [
                    "请先发布待售，确认企业邀约后即可登记出栏。",
                    act("发布待售", "sale()", "btn", "store"),
                  ]
                : [
                    "当前没有可交付的收购单。",
                    act("收购记录", "history()", "btn", "doc"),
                  ]
      return pop(
        type + "登记",
        `<div class="hd-guidance">${ic(type === "出栏" ? "truck" : "farm", 32)}${tips(hint)}${cta}</div>`,
        "hd-dialog",
      )
    }
    const k = a[0].k
    open(
      type + "登记",
      `<div class="hd-row"><b>选择批次 <small class="hd-selected" aria-live="polite"></small></b>${a.length > 1 ? '<button class="link" type="button" onclick="herdUI.selectAll()">全选 / 取消</button>' : ""}</div>
      <div>${a
        .map(
          (
            b,
          ) => `<div class="hd-pick"><label><input name="ids" type="checkbox" value="${b.i}" ${i == null || b.i === i ? "checked" : ""} onchange="herdUI.toggle()">${b.id}　${type === "出栏" ? contract(b).qty + unit(b) + " · " + dealLabel(contract(b), b) : b.stock + unit(b)}<small>${breeds[b.k]}</small></label>
      ${type === "防疫" ? field("num" + b.i, "防疫数量 / " + unit(b), b.stock, 1, b.stock) : field("num" + b.i, "平均活重 / kg", weight(b) ?? "", 0.1, 3000, 0.01)}</div>`,
        )
        .join("")}</div>
      ${type !== "防疫" ? '<div class="hd-pending" hidden></div>' : ""}
      ${type === "防疫" ? `<label>疫苗名称<input required maxlength="40" list="hd-vaccines" name="vax" value="口蹄疫疫苗"><datalist id="hd-vaccines"><option value="口蹄疫疫苗"><option value="${k < 2 ? "小反刍兽疫疫苗" : "牛结节性皮肤病疫苗"}"></datalist></label>` : ""}
      <label>${type}日期<input type="date" name="date" value="${today()}" max="${today()}" required></label>
      ${type === "出栏" ? tips("仅在实际交付后确认。确认后按约定数量扣减存栏，同批剩余牛羊仍可记录防疫和称重，本次交易将锁定。") : ""}`,
      type,
      "确认" + type,
    )
    toggle()
  }
  function toggle() {
    const selected = Array.from(modal.querySelectorAll("[name=ids]"))
    selected.forEach(
      (c) =>
        (c.closest(".hd-pick").querySelector("input[type=number]").disabled =
          !c.checked),
    )
    const count = selected.filter((c) => c.checked).length
    modal.querySelector(".hd-selected").textContent =
      `已选 ${count} / ${selected.length}`
    modal.querySelector("[name=date]").min =
      selected
        .filter((c) => c.checked)
        .map((c) => batches[c.value].start)
        .sort()
        .pop() || ""
    const notice = modal.querySelector(".hd-pending")
    const blocked =
      notice &&
      selected
        .filter((c) => c.checked && stationUI.pending(+c.value))
        .map((c) => batches[c.value])
    if (notice) {
      notice.hidden = !blocked.length
      notice.innerHTML = blocked.length
        ? "请先复核磅单，或取消勾选对应批次。" +
          blocked.map((b) => `<div>${b.id}${stationUI.batch(b)}</div>`).join("")
        : ""
    }
    modal.querySelector("[type=submit]").disabled =
      !count || Boolean(blocked?.length)
  }
  function selectAll() {
    const list = Array.from(modal.querySelectorAll("[name=ids]")),
      check = !list.every((c) => c.checked)
    list.forEach((c) => (c.checked = check))
    toggle()
  }
  function sale(i) {
    const a = active().filter(canOffer).reverse()
    if (!a.length)
      return pop(
        "管理待售",
        tips(
          "暂无可发布的批次。已收到邀约的批次请先处理邀约，已约定或完成的批次请查看收购记录。",
        ) + act("查看收购记录", "history()", "light"),
      )
    const b = a.find((t) => t.i === i) || a.find(offer) || a[0],
      o = offer(b)
    open(
      o ? "管理待售" : "发布待售",
      `<label>养殖批次<select name="i" onchange="herdUI.sale(+this.value)">${a.map((t) => `<option value="${t.i}" ${t === b ? "selected" : ""}>${batchName(t)}</option>`).join("")}</select></label>
    <div class="hd-available">${tag(status(b))}<span>存栏 ${fmt(b.stock)} ${unit(b)}</span>${weight(b) ? `<span>均重 ${fmt(weight(b))} kg</span>` : ""}</div>
    ${b.live ? "" : field("live", "先补充本批平均活重 / kg", "", "0.1", "3000", "0.01")}
    <div class="hd-pair">${field("qty", "待售数量 / " + unit(b), o?.qty || b.stock, 1, b.stock)}${field("price", "单价（元 / " + unit(b) + "）", o?.price || b.price || "", 0.01, 999999, 0.01)}</div>
    <div class="hd-quote"><span>预计货款</span><output aria-live="polite"></output></div>
    <label>可售日期<input type="date" name="date" min="${today()}" required value="${o?.date > today() ? o.date : today()}"></label>
    <label>给收购企业留言（选填）<input name="note" maxlength="100" placeholder="如，可预约到牧场看${kind(b)}" value="${esc(o?.note || "")}"></label>
    ${tips("发布后，收购企业可在地图查看待售信息并发来邀约。每批仅支持一笔交易。")}
    ${o ? `<button type="button" class="danger" onclick="herdUI.withdraw(${b.i})">撤回待售</button>` : ""}`,
      "发布",
      o ? "保存修改" : "确认发布",
    )
    const form = modal.querySelector(".hd-form")
    if (stationUI.pending(b.i)) {
      form.querySelector("[type=submit]").disabled = true
      form
        .querySelector(".hd-available")
        .insertAdjacentHTML(
          "afterend",
          `<div class="hd-pending">请先复核这批牛羊的磅单。${stationUI.batch(b)}</div>`,
        )
    }
    const { qty, price } = form.elements,
      total = form.querySelector(".hd-quote output")
    function quote() {
      total.textContent =
        qty.validity.valid && price.validity.valid
          ? "¥ " + money(+qty.value * +price.value)
          : "—"
    }
    form.addEventListener("input", quote)
    quote()
  }
  function invitation(i) {
    const b = batches[i],
      d = contract(b)
    pop(
      "收购邀约",
      `<div class="hd-invite"><b>${dealLabel(d, b)} · ${b.id}</b><div class="hd-offer-amount">¥ ${money(d.price * d.qty)}</div><p>${d.qty} ${unit(b)} × ¥${fmt(d.price)}　·　拟于 ${esc(d.when)} 收购</p><p>${esc(d.note || "")}</p></div>${tips("确认后锁定本批交易，交付时再登记出栏。婉拒后将继续展示待售。")}<div class="hd-pair">${act("婉拒邀约", "reply(" + i + ",false)", "danger")}${act("确认约定", "reply(" + i + ",true)", "btn")}</div>`,
      "hd-dialog",
    )
  }
  async function persist(msg) {
    if (await save()) toast(msg)
  }
  function reply(i, yes) {
    const b = batches[i],
      d = contract(b)
    if (writing || d?.stage !== "邀约") return
    if (yes) d.stage = "已约定"
    else delete st.flow.deals[i]
    log(
      b,
      yes ? "已约定" : "婉拒",
      dealLabel(d, b) + " · " + d.qty + unit(b) + " × ¥" + d.price,
    )
    persist(yes ? "已确认，交付时请登记出栏" : "已婉拒，继续待售")
  }
  function withdraw(i) {
    const b = batches[i]
    if (writing || !canOffer(b)) return
    delete st.flow.offers[i]
    log(b, "撤回", "已撤回待售")
    persist("已从收购地图撤回待售")
  }
  function history() {
    const ds = byOwner(owner).filter((b) => contract(b))
    if (!ds.length) return saleHistory()
    pop(
      "收购记录",
      ds
        .map((b) => {
          const d = contract(b)
          return `<div class="hd-invite"><b>${b.id} · ${d.stage}</b><p>${dealLabel(d, b)} · ${d.qty}${unit(b)} × ¥${fmt(d.price)} · ${d.exitDate || esc(d.when)}</p>${d.stage === "邀约" ? act("查看邀约", "invitation(" + b.i + ")") : eligible(b) ? act("登记出栏", "record('出栏'," + b.i + ")") : ""}</div>`
        })
        .join("") +
        (byOwner(owner).some((b) => b.exit)
          ? btn("查看原收购档案", "saleHistory()", "light")
          : ""),
      "hd-dialog",
    )
  }

  function submit(f, action, data = new FormData(f)) {
    if (writing) return
    if (+f.dataset.rev !== rev) {
      shut()
      return toast("数据已更新，请重新登记")
    }
    const get = (k) => String(data.get(k) || "").trim(),
      date = get("date")
    if (action === "发布") {
      const b = batches[+get("i")],
        qty = +get("qty"),
        price = +get("price")
      if (!canOffer(b) || qty > b.stock) return
      if (stationUI.pending(b.i)) return toast("请先复核过磅单再发布待售")
      if (!b.live || (get("live") && +get("live") !== b.live)) {
        const live = +get("live")
        if (!(live > 0 && live <= 3000)) return
        log(b, "称重", "平均活重 " + live + " kg", {
          live,
          count: b.stock,
          source: "manual",
        })
      }
      st.flow.offers[b.i] = { qty, price, date, note: get("note") }
      log(b, "待售", qty + unit(b) + " × ¥" + price + " · " + date + " 起可售")
      return persist("待售已同步到收购地图")
    }
    const a = data.getAll("ids").map((i) => batches[i])
    if (!a.length || (action === "出栏" && !a.every(eligible))) return
    if (action !== "防疫" && a.some((b) => stationUI.pending(b.i)))
      return toast("该批次有待复核的过磅单，请先处理")
    if (action === "防疫" && !get("vax")) {
      f.elements.vax.value = ""
      f.elements.vax.reportValidity()
      return
    }
    for (const b of a) {
      const v = +get("num" + b.i)
      if (action === "防疫") log(b, action, get("vax"), { date, count: v })
      if (action === "称重")
        log(b, action, "平均活重 " + v + " kg", {
          date,
          live: v,
          count: +get("weighed") || b.stock,
          source: "manual",
        })
      if (action === "出栏") {
        const d = contract(b)
        Object.assign(d, { stage: "已出栏", exitDate: date, live: v })
        delete st.flow.offers[b.i]
        log(
          b,
          action,
          dealLabel(d, b) +
            " · " +
            d.qty +
            unit(b) +
            " · 平均活重 " +
            v +
            " kg",
          { date, live: v },
        )
      }
    }
    return persist("已登记 " + a.length + " 个批次的" + action + "记录")
  }
  return {
    render,
    commitAssisted: (data) => commitEntry(data, byOwner(owner)[0], null, "", true),
    countViaVideo,
    record,
    selectAll,
    toggle,
    sale,
    withdraw,
    invitation,
    reply,
    submit,
    history,
    edit: (i) => openLot(null, "", i),
    logs: openLog,
    filterDiary,
    breakdown,
  }
})()
