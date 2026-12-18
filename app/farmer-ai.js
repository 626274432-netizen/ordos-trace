// The analyzer returns a draft only. Keep voice input off the shared ledger.
// Validate against the same herd, offers and agreements as the manual forms.
window.farmerAI = (() => {
  const names = {
    entry: "入场登记",
    weight: "称重",
    vaccine: "防疫",
    offer: "发布待售",
    exit: "出栏交付",
    death: "死亡登记",
    transfer: "转群调出",
  }
  const sources = ["自繁自育", "外购入场", "转场调入"]
  const today = () => now().slice(0, 10)
  const mic = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="8" y="2" width="8" height="14" rx="4"/><path d="M4.5 10v2a7.5 7.5 0 0 0 15 0v-2M12 20v2"/></svg>`
  const banner = () => `<button class="fa-entry" onclick="farmerAI.open()">
    <span class="fa-mic">${mic}</span>
    <span><strong>AI 语音登记</strong><small>说一说今天的牧场情况，核对后记账</small></span>
    <span class="fa-wave" aria-hidden="true">${[6, 12, 21, 14, 10, 22, 32, 16, 9, 20, 15, 8, 4].map((h, i) => `<i style="height:${h}px;animation-delay:-${i * 0.17}s"></i>`).join("")}</span>
    <b>开始登记 ${ic("right", 18)}</b>
    </button>`
  function open(initialText = "") {
    if (!window.GrassAI) return toast("语音登记暂不可用，仍可手动登记")
    const who = owner
    window.GrassAI.open({
      kind: "farm",
      title: "牧民语音登记",
      initialText,
      placeholder: "可以说品种、数量、日期、来源、均重或批次号…",
      buttonText: "识别并核对",
      examples: [
        "今天新买了八十只阿尔巴斯小山羊，平均体重二十二公斤，从隔壁嘎查买的，打算明年五月份出售。",
        "今天给六十只羊打了口蹄疫疫苗。",
        "今天卖了五十只羊。",
      ],
      onResult: (r, text) => {
        if (owner !== who) return toast("牧户已切换，请重新登记")
        review(r, text)
      },
    })
  }
  const option = (key, label, value) =>
    `<option value="${esc(key)}"${String(key) === String(value) ? " selected" : ""}>${esc(label)}</option>`
  function select(name, title, rows, value, hint) {
    return `<label>${title}<select name="${name}" required>${option("", hint, null)}${rows.map(([key, label]) => option(key, label, value)).join("")}</select></label>`
  }
  const field = (name, title, value, attrs) =>
    `<label>${title}<input name="${name}" value="${esc(value ?? "")}" ${attrs}></label>`
  const number = (name, title, value, min, max, required = true) =>
    field(
      name,
      title,
      value,
      `type="number" inputmode="${min === 1 ? "numeric" : "decimal"}" step="${min === 1 ? "1" : "0.01"}" min="${min}" max="${max}" ${required ? "required" : ""} placeholder="${required ? "待填写" : "选填"}"`,
    )
  const pair = (...s) => `<div class="fa-pair">${s.join("")}</div>`
  const message = (s) => `<p class="fa-hint">${s}</p>`
  const mine = () => byOwner(owner).filter((b) => b.stock > 0)
  function fingerprint() {
    // A new consumer scan may change rev without affecting this farmer's data.
    const lots = byOwner(owner)
    return JSON.stringify([
      owner,
      lots.map((b) => [b, st.flow.offers[b.i], st.flow.deals[b.i]]),
      st.flow.logs.filter((e) => lots.some((b) => b.i === e.i)),
      (st.flow.station || []).filter((e) => e.p === lots[0].p),
    ])
  }
  function blocked(action, b) {
    if (!b || !b.stock) return "当前批次已无存栏，请核对批次号。"
    const d = st.flow.deals[b.i]
    if (action !== "vaccine" && stationUI.pending(b.i)) return "本批有待复核的磅单，请先处理。"
    if (action === "exit" && d?.stage !== "已约定") {
      if (d?.stage === "邀约") return "请先确认收购邀约，实际交付后再登记出栏。"
      if (d || b.i === 4) return "这批牛羊已有出栏或入厂记录，请查看收购档案。"
      if (st.flow.offers[b.i])
        return "本批已发布待售。请确认收购邀约并实际交付后再登记出栏，当前不会扣减存栏。"
      return "这批牛羊还没有已约定的收购单。请先发布待售并确认收购邀约，当前不会扣减存栏。"
    }
    if (action === "offer" && (d || b.i === 4)) return "这批牛羊已有交易安排，不能再次发布待售。"
    if (action === "death" || action === "transfer") {
      if (d || b.i <= 4 || st.flow.offers[b.i])
        return "本批已发布待售或关联交易，请先撤回待售或核对订单。"
      if (st.flow.station?.some((e) => e.i === b.i))
        return "本批已有通道耳标记录，请逐只核对。暂不支持整批按数量扣减。"
    }
    return ""
  }
  function review(r, text) {
    const farm = byOwner(owner)[0]
    const stamp = fingerprint()
    const known = Object.hasOwn(names, r.intent)
    const lots = mine()
    const matches = lots.filter(
      (b) =>
        (!r.batch || b.id === r.batch) &&
        (!r.species || kind(b) === r.species) &&
        (r.k == null || b.k === r.k),
    )
    const warnings = [...(r.issues || [])]
    if (!known) warnings.push("要记哪件事？请先选登记事项。")
    pop(
      "核对登记草稿",
      `<form class="hd-form fa-review">
      <div class="fa-source"><div>${mic}<b>${esc(farm.farm)} · ${esc(owners[owner])}</b>
      <button class="link" type="button" data-resay>重新说</button></div><p>“${esc(text)}”</p></div>
      ${warnings.length ? `<div class="fa-caution">${warnings.map(esc).join("<br>")}</div>` : ""}
      ${select("intent", "登记事项", Object.entries(names), r.intent, "请选择登记事项")}
      <div class="fa-batch"></div>
      <div class="fa-fields"></div>
      <div class="fa-validation" role="status" aria-live="polite"></div>
      <button type="submit" class="btn">确认登记</button>
    </form>`,
      "hd-dialog fa-dialog",
    )
    const form = modal.querySelector(".fa-review"),
      fields = form.elements
    const batchBox = form.querySelector(".fa-batch"),
      details = form.querySelector(".fa-fields")
    const validation = form.querySelector(".fa-validation"),
      submit = form.querySelector("[type=submit]")
    const selected = () => lots.find((b) => String(b.i) === fields.i?.value)
    form.onsubmit = (event) => event.preventDefault()
    form.querySelector("[data-resay]").onclick = () => open(text)
    function refresh() {
      const action = fields.intent.value
      const needBatch = action && action !== "entry"
      batchBox.innerHTML = ""
      if (needBatch) {
        const choice = matches.length === 1 ? matches[0].i : null
        const label = (b) => `${b.id} · ${breeds[b.k]} · ${b.stock}${unit(b)}`
        batchBox.innerHTML = select(
          "i",
          "养殖批次",
          matches.map((b) => [b.i, label(b)]),
          choice,
          matches.length > 1 ? "有多个匹配批次，请选择" : "请选择批次",
        )
        if (!matches.length) {
          fields.i.disabled = true
          batchBox.innerHTML += message(
            `没有匹配${esc(r.batch || r.species || "")}的在养批次，请核对品种和批次号。`,
          )
        }
        fields.i.onchange = renderFields
      }
      renderFields()
    }
    function renderFields() {
      const action = fields.intent.value,
        b = selected()
      const isEntry = action === "entry",
        sale = action === "offer",
        exit = action === "exit"
      const weight = action === "weight",
        vaccine = action === "vaccine"
      const transfer = action === "transfer",
        removal = transfer || action === "death"
      const byMonth = !r.plan && !!r.planMonth
      details.innerHTML = ""
      validation.textContent = ""
      validation.classList.remove("is-valid")
      submit.hidden = true
      if (!action || (!isEntry && !b)) {
        if (action && matches.length > 1)
          validation.textContent = "有 " + matches.length + " 个匹配批次。这次" + (action==="exit" ? "交付" : "登记") + "的是哪一批？" + [...new Set(matches.map(b=>breeds[b.k]))].join("、") + "，请核对批次号与存栏。"
        return
      }
      const error = !isEntry && blocked(action, b)
      if (error) {
        details.innerHTML = `<p class="fa-caution">${error}</p>`
        if (exit && !stationUI.pending(b.i)) {
          const deal = st.flow.deals[b.i]
          const next =
            deal?.stage === "邀约"
              ? ["查看收购邀约", () => herdUI.invitation(b.i)]
              : deal || b.i === 4
                ? ["查看收购记录", () => herdUI.history()]
                : [st.flow.offers[b.i] ? "管理待售" : "发布待售", () => herdUI.sale(b.i)]
          details.innerHTML += `<button type="button" class="light">${next[0]} ${ic("right", 18)}</button>`
          details.querySelector("button").onclick = next[1]
        }
        return
      }
      const deal = b && st.flow.deals[b.i],
        prior = b && st.flow.offers[b.i]
      const u = b
        ? unit(b)
        : r.k != null
          ? unit({ k: r.k })
          : r.species === "牛"
            ? "头"
            : r.species === "羊"
              ? "只"
              : "头 / 只"
      const dateTitle = sale ? "可售日期" : isEntry ? "入场日期" : exit ? "交付日期" : "登记日期"
      const date = field(
        "date",
        `<span>${dateTitle} <button type="button" class="link fa-today">今天</button></span>`,
        sale ? r.plan || (r.planMonth ? "" : r.date) : r.date,
        `type="date" required ${sale ? `min="${today()}"` : `max="${today()}"`}${b && !sale ? ` min="${b.start}"` : ""}`,
      )
      const countTitle = weight
        ? "称重数量"
        : sale
          ? "待售数量"
          : exit
            ? "交付数量"
            : isEntry
              ? "入场数量"
              : vaccine
                ? "接种数量"
                : transfer
                  ? "转出数量"
                  : "死亡数量"
      const qty = number(
        "qty",
        `<span>${countTitle} / <span data-unit>${u}</span></span>`,
        r.qty ?? (exit ? deal.qty : null),
        1,
        b?.stock || 99999,
      )
      const live = number(
        "live",
        "平均活重 / kg",
        r.live ?? (sale || exit ? b.live : null),
        0.1,
        3000,
        !isEntry,
      )
      let body = pair(date, qty)
      if (isEntry) {
        body += pair(
          select(
            "k",
            "品种",
            breeds.map((name, k) => [k, name]),
            r.k,
            "哪种牛羊？",
          ),
          select(
            "source",
            "来源",
            sources.map((s) => [s, s]),
            r.source,
            "从哪里来？",
          ),
        )
        body += pair(
          live,
          field("brand", "自报品牌（选填）", r.brand, 'maxlength="24" placeholder="填写实际品牌"'),
        )
        body += pair(
          field(
            "plan",
            byMonth ? "计划出栏月份（选填）" : "计划出栏日期（选填）",
            r.plan || r.planMonth,
            byMonth
              ? 'type="month" pattern="[0-9]{4}-(0[1-9]|1[0-2])" placeholder="年-月"'
              : 'type="date"',
          ),
          field(
            "sourceDetail",
            "来源备注（牧户自用）",
            r.sourceDetail,
            'maxlength="60" placeholder="选填，如来源地"',
          ),
        )
        body += message("确认后新建批次。品牌由牧户自报，授权凭证待补充。")
      } else if (vaccine) {
        body += field(
          "vax",
          "接种项目",
          r.vax,
          'maxlength="60" required placeholder="接种了哪种疫苗？"',
        )
      } else if (weight) {
        body += live + message("请填写实际称重数量。本次均重会记入该批次的称重记录。")
      } else if (sale) {
        body += pair(number("price", "单价（元 / " + u + "）", r.price, 0.01, 999999), live)
        body += field(
          "note",
          "给收购企业留言（选填）",
          prior?.note,
          `maxlength="100" placeholder="如，上午可到场看${kind(b)}"`,
        )
        body += message(
          (prior ? "本次将更新已发布的待售单。" : "确认后将在收购地图展示。") +
            "填写新均重会同时补记今天的称重。",
        )
      } else if (exit) {
        body +=
          live +
          message(
            `已约定交付 ${deal.qty}${u}，每${u} ${fmt(deal.price)} 元。请确认已实际交付，登记后扣减存栏并锁定交易。`,
          )
      } else if (removal) {
        body += field(
          "note",
          transfer ? "转出去向" : "原因或备注（选填）",
          "",
          transfer
            ? 'required maxlength="80" placeholder="转到哪个牧场或群？"'
            : 'maxlength="80" placeholder="不清楚可以不填"',
        )
        body += message(
          transfer ? "只扣减本批存栏，接收方需另行登记调入。" : "核对后将扣减本批存栏。",
        )
      }
      details.innerHTML = body
      details.querySelector(".fa-today").onclick = () => {
        fields.date.value = today()
        validate()
      }
      submit.hidden = false
      submit.textContent = "确认" + (sale && prior ? "更新待售" : names[action])
      function validate() {
        if (isEntry) {
          const k = fields.k.value
          details.querySelector("[data-unit]").textContent = k === "" ? u : unit({ k: +k })
          fields.plan.min = fields.date.value.slice(0, byMonth ? 7 : 10)
        }
        const count = +fields.qty.value
        let message = ""
        const invalid = Array.from(fields).find(
          (el) => el.willValidate && (!el.validity.valid || (el.required && !el.value.trim())),
        )
        if (invalid) {
          const prompts = {
            date: "是哪一天？",
            qty: `${countTitle}是多少？`,
            k: "是哪种牛羊？",
            source: "牛羊从哪里来？",
            vax: "接种了哪种疫苗？",
            note: "转到哪里？",
            price: "每" + u + "的单价是多少？",
            live: "平均活重是多少公斤？",
          }
          message = prompts[invalid.name] || "请检查填写的内容。"
          if (invalid === fields.qty && b && count > b.stock)
            message = `超过当前存栏 ${b.stock}${u}，请核对数量。`
          else if (invalid === fields.date && fields.date.value)
            message = sale ? "可售日期不能早于今天。" : "日期应在入场日至今天之间。"
          else if (invalid === fields.plan) message = "请核对出栏时间，不能早于入场时间。"
          else if (invalid.value.trim() && invalid.validationMessage)
            message = invalid.validationMessage
        } else if (exit && count !== deal.qty)
          message = `交付数量与约定的 ${deal.qty}${u} 不符，请先核实。`
        else if (exit && r.price != null && +r.price !== deal.price)
          message = "口述价格与收购约定不符，请核单后重新输入。"
        else if (isEntry && r.species && kind({ k: +fields.k.value }) !== r.species)
          message = "品种与口述的牛羊种类不一致，请核对或重新说。"
        else if (isEntry && fields.plan.value && fields.plan.value < fields.plan.min)
          message = "计划出栏时间不能早于入场时间。"
        submit.disabled = !!message
        validation.classList.toggle("is-valid", !message)
        validation.textContent =
          message ||
          (removal || exit
            ? `本批存栏　${b.stock}${u} → ${b.stock - count}${u}`
            : sale
              ? `预计货款　¥${fmt(Math.round(count * +fields.price.value * 100) / 100)}`
              : "")
        return !message
      }
      details.oninput = validate
      details.onchange = validate
      validate()
      form.onsubmit = async (event) => {
        event.preventDefault()
        if (writing || submit.hidden || !form.isConnected || !modal.open) return
        if (stamp !== fingerprint()) {
          submit.disabled = true
          validation.classList.remove("is-valid")
          validation.textContent = "牧场记录已更新，请点「重新说」重新核对原话。"
          return
        }
        if (
          fields.intent.value !== action ||
          selected() !== b ||
          !form.reportValidity() ||
          !validate()
        )
          return
        if (b && blocked(action, b)) return
        const data = Object.fromEntries(new FormData(form))
        if (isEntry) return herdUI.commitAssisted({ ...data, start: data.date, entry: data.qty })
        if (removal) {
          const type = transfer ? "转出" : "死亡"
          st.flow.logs.unshift({
            i: b.i,
            type,
            date: data.date,
            count: +data.qty,
            text: data.note.trim(),
          })
          if (await save()) toast(b.id + " 已登记" + type + " " + data.qty + u)
          return
        }
        // Translate the single-lot draft into the existing multi-lot form contract.
        form.dataset.rev = rev
        const payload = new FormData(form)
        payload.set("ids", b.i)
        payload.set("num" + b.i, vaccine ? data.qty : data.live)
        if (weight) payload.set("weighed", data.qty)
        return herdUI.submit(
          form,
          { offer: "发布", weight: "称重", vaccine: "防疫", exit: "出栏" }[action],
          payload,
        )
      }
    }
    fields.intent.onchange = refresh
    refresh()
  }
  return { open, banner }
})()
