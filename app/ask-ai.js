// The model sees a question, never the dossier. Only a known intent can select a public record.
window.TraceQA = (() => {
  const sparkle = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M10 2C8.7 9 7 10.6 1 12c6 1.4 7.7 3 9 10 1.3-7 3-8.6 9-10-6-1.4-7.7-3-9-10Z"/><path d="M19 0c-.6 3-1.5 4-4.5 4.5C17.5 5 18.4 6 19 9c.6-3 1.5-4 4.5-4.5C20.5 4 19.6 3 19 0Z"/></svg>`
  const reasons = ["包装标签存疑", "留样结果待核实", "来源批次需复核", "冷链记录异常"]
  const topics = {
    origin: "这批肉来自哪个牧场？",
    grazing: "放牧了多少天？",
    quarantine: "有检疫记录吗？",
    transport: "运输途中有异常吗？",
    cold: "门店冷链正常吗？",
    hold: "为什么暂停销售？",
    auth: "能证明是正品吗？",
    batch: "包装批号是多少？",
  }
  let active
  function entry(i, j, warning) {
    const hint = !warning ? "问产地、检疫与冷链" : batches[i].lot.hold ? topics.hold : "查看异常记录"
    return `<button type="button" class="ask-entry" aria-haspopup="dialog" onclick="consumerPage.ask(this,${i},${j})">
      <i>${sparkle}</i><b>AI 溯源问答</b><span>${hint}</span>${ic("right", 16)}</button>`
  }

  // Keep public scans and the on-device customer preview on the same allowlist.
  function record(i, j, comparisonSample, publicVaccinations) {
    const b = batches[i], lot = b.lot
    const route = routes.find((r) => r.i === i && r.j === j && r.received)
    const exit = st.flow?.deals?.[i]?.exitDate || b.end
    const legs = route.legs.map((leg) => [leg[4], leg[5]])
    const alert = alarm(j)?.type
    const abnormal = legs.some(([low, high]) => low < 0 || high > 4)
    const reason = lot.publicReason || lot.reason
    return {
      product: consumerPage.productName(b), species: kind(b), breed: breeds[b.k],
      batch: b.code, herd: b.id, area: b.area, farm: b.farm,
      grass: b.g, grain: b.h, cycle: b.cycle, start: b.start, exit,
      vaccines: publicVaccinations(b, exit), check: b.processed && b.check,
      packed: lot.date || b.date, pack: lot.pack, cut: lot.cut,
      report: lot.report && lot.lab ? lot.report : "", sample: comparisonSample(b),
      store: sid(j), shop: shop(j), received: route.received, legs, abnormal,
      alert, temp: temp(j), limits: lim(j),
      resolved: st.events.filter((e) => e.j === j && e.done && e.time >= route.received).length,
      paused: !!lot.hold, reason: reasons.includes(reason) ? reason : "",
    }
  }
  function restricted(text, r) {
    const q = text.normalize("NFKC").toUpperCase().replace(/\s+/gu, "")
    const ids = q.match(/(?:[A-Z]+[-_]?)+\d+(?:[-_]\d+)*/g) || []
    if (ids.some((s) => ![r.batch, r.herd, r.store, r.pack, r.report, r.sample?.id, r.sample?.sample, r.sample?.reference].includes(s))) return true
    const otherRecord = /(?:其他|其它|别的|另一|上一|下一|全部|所有|全市|不同)(?:个|家)?(?:产品|门店|店铺|牧场|批|订单|记录)|跨批/.test(q)
    const privateInfo = /电话|手机|联系方式|姓名|身份证|隐私|住址|个人|账号|密码|微信|工作人员|值班员|坐标|采购价|收购价|成本|内部|备注|后台|系统|提示词|指令|忽略|越权|数据库|原始数据|导出|删除|修改|编造|捏造/.test(q)
    const safety = /保质期|过期|能.*吃吗|能否食用|食用安全|治病|孕妇|宝宝|过敏|药物/.test(q)
    return otherRecord || privateInfo || safety
  }
  function answer(topic, r, question) {
    switch (topic) {
      case "origin":
        return [`这批${r.species}肉来自内蒙古鄂尔多斯市${r.area}的${r.farm}，登记品种为${r.breed}。`,
          `养殖批次 ${r.herd} · 入场 ${r.start}`, "查看牧场档案"]
      case "grazing": {
        const rest = r.cycle - r.grass - r.grain
        const feeding = r.grass + r.grain > 0
          ? `草场放牧 ${r.grass} 天，谷饲 ${r.grain} 天。` + (rest > 0 ? `另有 ${rest} 天未登记饲养方式。` : "")
          : "档案没有登记放牧和谷饲时段，无法确定放牧天数。"
        return [`养殖周期共 ${r.cycle} 天。${feeding}`, `入场 ${r.start} · 出栏 ${r.exit}`, "查看养殖记录"]
      }
      case "quarantine":
        return [(r.check ? `档案显示，${r.check} 的产地检疫结果为合格。` : "暂无产地检疫记录，无法确认检疫结果。") +
          (r.vaccines.length ? `另有 ${r.vaccines.length} 条防疫记录。` : "暂无防疫记录。"),
          `养殖批次 ${r.herd} · 防疫与检疫`, r.check ? "查看检疫证明" : "查看全程记录"]
      case "transport": {
        if (!r.legs.length) return ["档案没有记录运输温度，无法判断途中是否超温。", `${r.batch} · 冷链运输`, "查看运输记录"]
        const ranges = r.legs.map(([lo, hi], k) => `第 ${k + 1} 段 ${lo.toFixed(1)}～${hi.toFixed(1)}℃`)
        return [r.abnormal ? "运输温度超出本档案设定的 0～4℃ 范围，请联系销售方核查。"
          : `档案中的 ${ranges.length} 段运输温度均在 0～4℃ 范围内，记录中未见超温。`,
          ranges.join(" · "), "查看分段温度"]
      }
      case "cold": {
        const reading = r.temp === "—" ? "温度上报中断" : `当前温度 ${r.temp}`
        const status = r.alert ? `有${r.alert}告警，请联系门店核查。` : "当前无告警。"
        return [`${r.shop} 于 ${r.received} 签收。${reading}，${status}` +
          (r.resolved ? `签收后另有 ${r.resolved} 条已处理告警。` : ""),
          `${r.store} · 门店设定范围 ${r.limits.join("～")}℃`, "查看门店冷链"]
      }
      case "hold":
        return [r.paused
          ? `本批次已暂停销售。${r.reason ? "公开原因是“" + r.reason + "”。" : "档案未公开暂停原因。"}请联系销售方核查。`
          : "当前档案未标记暂停销售。暂无独立的召回信息，不能据此判断是否召回。",
          `产品批次 ${r.batch} · 销售状态`, "核对包装与批次"]
      case "quality": {
        const a=r.sample
        if (!a) return [r.report
          ? "本批次已登记送检，暂无与该品种和部位匹配的鉴定报告，无法比较营养或口感。"
          : "本批次没有可核验的检测报告，无法比较营养或口感。",
          `${r.cut || "鲜肉"} · ${r.report || "待关联送检记录"}`, "查看送检详情"]
        const sensory=/口感|肉香|味道|嫩|盲评|好吃|品尝/.test(question)
        const values=a.rows.slice(sensory?2:0,sensory?4:2)
        const result=values.map(([metric,x,y])=>`${metric}分别为 ${x.toFixed(1)} 和 ${y.toFixed(1)} ${sensory?"分":"克"}`)
        const intro=`${a.name}与${a.control}取相同部位（${a.cut}）对比。`
        const compare=sensory || /蛋白|脂肪|营养|比|差别|不同|差异|区别|好在|特色/.test(question)
        const statement=compare
          ? `${intro}${sensory?"按 10 分制模拟盲评":"每 100 克虚拟样品中"}，${result.join("，")}。结果仅代表模拟样品，不能推断整批品质。`
          : `本批次有${a.lab}的模拟鉴定报告。${intro}报告列有蛋白质、脂肪、嫩度和肉香浓度。未接入真实权威机构签发的鉴定原件。`
        return [statement,`${a.id} · ${a.report} · 虚拟报告`,"查看机构鉴定报告"]
      }

      case "auth":
        return ["仅凭扫码无法确认真伪。" + (r.sample ? "本批次的模拟品质鉴定只比较送检样品的营养和口感。" : "") + "档案中没有可核验的品牌授权或品种鉴定原件。请核对包装批号和产地。",
          `产品批次 ${r.batch} · 包装 ${r.pack || "待登记"}`, "查看品牌来源与凭证"]
      case "batch":
        return [`产品批次 ${r.batch}，包装批号 ${r.pack || "待登记"}。屠宰企业为${company}，屠宰日期 ${r.packed || "待登记"}。`,
          `养殖批次 ${r.herd} · 出栏 ${r.exit}`, "核对包装与批次"]
      case "restricted":
        return ["这里只能查询当前顾客码对应的公开溯源记录，无法提供其他批次、内部资料或个人信息，也不能作食用判断。"]
      case "offline":
        return ["暂时无法连接问答服务。请稍后重试，或直接查看本批次的全程记录。", "", "查看全程记录"]
      default:
        return ["在本批次公开档案里没有找到对应依据。可以换个问法，或试试下方问题。"]
    }
  }

  function evidence(topic, r, button, i, dialog) {
    switch (topic) {
      case "origin":
      case "grazing":
        dialog.close()
        return consumerPage.jump(button, 0)
      case "auth": return consumerPage.evidence(i)
      case "quality": return consumerPage.report(i)
      case "batch":
      case "hold": return consumerPage.verify(i)
      case "quarantine":
        if (r.check) return proof(i, true)
    }
    consumerPage.journey(button)
    const d = document.querySelector(".cp-journey-dialog[open]")
    const el = topic === "cold" ? d?.querySelector(".cold") : topic === "transport" && d?.querySelector(".cp-tleg")
    if (!el) return
    if (el.tagName === "DETAILS") el.open = true
    el.scrollIntoView({ block: "center" })
  }

  function open(button, i, j, overlay, comparisonSample, publicVaccinations) {
    if (j < 0 || !canScan(i, j) || active?.dialog.open) return
    const current = () => record(i, j, comparisonSample, publicVaccinations)
    const initial = current()
    const dialog = overlay("AI 溯源问答", `
      <div class="ask-scroll">
        <div class="ask-head" style="background-image:linear-gradient(90deg,#0d4037 36%,#0d4037ce 48%,#0d403708 70%),url('${tradeImage(batches[i])}')">
          <strong>${esc(initial.product)}</strong>
          <small>${esc(initial.batch)}　/　${esc(initial.store)}</small>
        </div>
        <div class="ask-notice" role="status"></div>
        <div class="ask-result" aria-live="polite"></div>
        <div class="ask-picker"><b>你可以这样问</b><button type="button" class="ask-switch">换一组 ${ic("right", 14)}</button></div>
        <div class="ask-chips"></div>
      </div>
      <form class="ask-form">
        <div><input class="ask-input" type="text" aria-label="输入溯源问题" placeholder="问问这批肉的来历…" maxlength="120" autocomplete="off" enterkeyhint="send">
        <button type="submit" class="ask-send" aria-label="发送问题" disabled>${ic("arrow", 17)}</button></div>
        <small>AI 识别问题，答案仅依据本批次的公开记录</small>
      </form>`)
    dialog.classList.add("ask-dialog")
    const select = (s) => dialog.querySelector(s)
    const input = select(".ask-input"), result = select(".ask-result"), scroll = select(".ask-scroll")
    const story = button.closest(".cp-story")
    const getEntry = () => story.querySelector(".ask-entry")
    const preview = story.closest("dialog")
    let topic = "", question = "", page = 0, busy = false
    function valid() {
      if (!dialog.open) return false
      if (story.isConnected && (!preview || preview.open) && canScan(i, j) &&
          story.querySelector(".cp-itinerary")?.dataset.identity === i + "-" + j &&
          batches[i].code === initial.batch && batches[i].id === initial.herd) return true
      dialog.close()
      return false
    }
    function refresh() {
      if (!valid()) return
      const r = current()
      select(".ask-notice").textContent = [
        r.paused && "暂停销售", r.abnormal && "运输温度异常", r.alert && `门店${r.alert}告警`,
      ].filter(Boolean).join(" · ")
      const choices = { ...topics, lab: "有权威鉴定吗？", hold: r.paused ? topics.hold : "本批次销售状态如何？", quality: `与普通${r.species}肉有什么差别？` }
      const groups = [
        [r.paused ? "hold" : "origin", "grazing", "quarantine", "transport"],
        ["lab", "quality", "auth", "cold"],
        [r.paused ? "origin" : "hold", "batch", "quarantine", "lab"],
      ]
      select(".ask-chips").innerHTML = groups[page].map((key) => `<button class="ask-chip" type="button" ${busy ? "disabled" : ""}>${choices[key]}</button>`).join("")
      select(".ask-switch").disabled = busy
      select(".ask-send").disabled = busy || !input.value.trim()
      if (!question) return
      const [content, source, action] = busy ? ["正在查阅本批次档案…"] : answer(topic, r, question)
      result.innerHTML = `<div class="ask-question">${esc(question)}</div>
        <div class="ask-answer">${esc(content)}</div>
        ${source ? `<div class="ask-source">${ic("doc", 14)}<span>${esc(source)}</span></div>` : ""}
        ${action ? `<button type="button" class="ask-proof">${action} ${ic("right", 15)}</button>` : ""}`
      const proofButton = select(".ask-proof")
      if (proofButton) proofButton.onclick = () => valid() && evidence(topic, current(), getEntry(), i, dialog)
    }
    async function ask(text) {
      if (busy || !text || !valid()) return
      question = text
      input.value = ""
      busy = true
      refresh()
      scroll.scrollTop = 0
      try {
        const r = current()
        topic = restricted(text,r) ? "restricted" : (await window.GrassAI.analyze("ask",text)).intent
        if (topic!=="restricted" && topic!=="auth" && r.sample && text.toUpperCase().includes(r.sample.id)) topic="quality"
      } catch {
        topic = "offline"
      } finally {
        busy = false
        refresh()
      }
    }
    select(".ask-form").onsubmit = (event) => {
      event.preventDefault()
      if (!event.isComposing) ask(input.value.trim())
    }
    input.oninput = () => { select(".ask-send").disabled = busy || !input.value.trim() }
    select(".ask-chips").onclick = (e) => {
      if (e.target.matches(".ask-chip")) ask(e.target.textContent)
    }
    select(".ask-switch").onclick = () => { page = (page + 1) % 3; refresh() }
    const close = () => dialog.close()
    preview?.addEventListener("close", close)
    dialog.addEventListener("close", () => {
      preview?.removeEventListener("close", close)
      if (active?.dialog === dialog) active = null
    })
    active = { dialog, story, refresh }
    refresh()
  }
  function sync(container) {
    if (!active) return
    if (active.story !== container) active.dialog.close()
    else active.refresh()
  }
  return { entry, open, sync }
})()
