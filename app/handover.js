// Public scans and in-app previews use the same two read-only views.
function canScan(i, j) {
  return (
    products.some((b) => b.i === i && b.lot) &&
    (j === -1 || routes.some((t) => t.i === i && t.j === j && t.received))
  )
}
function scanContent(i, j) {
  if (!canScan(i, j)) return lotCheck.unavailable()
  return j === -1 ? lotCheck.sheet(batches[i]) : consumerPage.story(i, j)
}
const lotCheck = (() => {
  function unavailable(offline = false) {
    return `<section class="lot-missing">${logo}<h2>${offline ? "暂时无法读取批次" : "未找到有效的溯源码"}</h2>
      <p>${offline ? "请检查网络和本地服务，联网后重新核对。" : "请核对标签上的批号。顾客码需由对应门店签收后生成。"}</p>
      <button class="btn" onclick="location.reload()">重新查询</button></section>`
  }
  function packing(lot) {
    if (!lot.parts?.length)
      return '<p class="lc-note">本批次仅登记总净重，未登记各类包装数量。</p>'
    const total = sum(lot.parts, (p) => Math.round(p.kg * 100))
    const matches = total === Math.round(lot.weight * 100)
    return `<div class="lc-split" aria-hidden="true">${lot.parts
      .map((p) => `<i style="flex:${Math.max(0, Number(p.kg))}"></i>`)
      .join("")}</div>
      <div class="lc-items">${lot.parts
        .map(
          (p, index) =>
            `<div><span>${esc(p.name)}</span><small>${p.qty == null ? "剩余净重" : fmt(p.qty) + (index === 0 ? " 袋 × 0.5 kg" : " 箱 × 5 kg")}</small><b>${fmt(p.kg)} kg</b></div>`,
        )
        .join("")}
      </div>${matches ? "" : '<p class="lc-stop" role="alert">分项与总净重不符，请暂停交接并复核。</p>'}`
  }
  function shipping(b) {
    const lot = b.lot
    const list = routes.filter((t) => t.i === b.i)
    if (!list.length && lot.shipment) list.push({ ...lot.shipment, legs: transferLegs() })
    const signed = list.filter((t) => t.received).length
    const sent = !!(list.length || lot.sent)
    const status = lot.hold
      ? "暂停流通"
      : !sent
        ? "尚未出库"
        : !list.length
          ? "已出库"
          : signed === list.length
            ? "已签收"
            : signed
              ? "部分签收"
              : "待签收"
    const ranges = list.length
      ? ["出厂运输", "末段配送"]
          .map((name, k) => {
            const rows = list.map((x) => x.legs[k])
            const min = Math.min(...rows.map((l) => l[4]))
            const max = Math.max(...rows.map((l) => l[5]))
            return kv(name, min.toFixed(1) + " ～ " + max.toFixed(1) + " ℃")
          })
          .join("")
      : ""
    return {
      status,
      content: ranges
        ? kv("出库日期", esc(list[0].date || b.date)) +
          ranges +
          '<p class="lc-note">按本批次各配送线路汇总模拟温度范围。具体到货情况请以随货单为准。</p>'
        : '<p class="lc-note">' +
          (sent ? "已出库，暂无运输明细。" : "尚未出库，暂无运输或签收记录。") +
          "</p>",
    }
  }
  function sheet(b) {
    const l = b.lot,
      count = l.n || b.tradeQty,
      u = unit(b)
    const transit = shipping(b)
    const assay = LotAssessment.resolve(b)
    const mass = l.live ?? b.live
    const key = JSON.stringify([
      b.code,
      l.pack,
      l.hold,
      b.date,
      l.weight,
      l.parts,
      b.farm,
      b.k,
      b.brand,
      mass,
      count,
      l.cut,
      l.report,
      l.lab,assay?.id,assay?.date,
      transit.status,
      transit.content,
    ])
    return `<article class="lot-check" data-key="${esc(key)}">
      ${l.hold ? `<div class="lc-stop" role="alert">${ic("bell", 20)} 暂停销售，请停止交接并联系屠宰企业复核。</div>` : ""}
      <div class="lc-cover">
        <div class="lc-brand">${logo} 鄂尔多斯 · 草原溯源 <span>交接用</span></div>
        <h1>屠宰批次核验</h1><div class="lc-id">${esc(b.code)}<span>${esc(transit.status)}</span></div>
      </div>
      <div class="lc-body">
        <section class="lc-ticket">
          <div class="lc-title">${ic("box", 20)}<h2>${esc(breeds[b.k])}</h2><span>${meat(b)}</span></div>
          <div class="lc-serial"><div><small>外箱包装批号</small><strong>${esc(l.pack)}</strong></div>
            <button class="btn" type="button" aria-expanded="false" onclick="lotCheck.toggle(this)">${ic("scan", 17)}核对批号</button></div>
          <form hidden class="lc-form" onsubmit="event.preventDefault();lotCheck.match(this,${b.i})">
            <div><input name="entry" aria-label="实物批号" maxlength="48" autocomplete="off" autocapitalize="characters" required placeholder="输入包装批号或屠宰批次" oninput="this.form.querySelector('output').textContent=''">
            <button class="btn">比对</button></div><output aria-live="polite"></output>
          </form>
          <div class="lc-trio"><div>${ic("time",17)}屠宰日期<b>${esc(l.date || b.date)}</b></div>
            <div>${ic("box",17)}屠宰数量<b>${fmt(count)} ${u}</b></div><div>${ic("chart",17)}整批净重<b>${fmt(l.weight)} kg</b></div></div>
          ${packing(l)}
        </section>
        <section class="lc-file">
          <div class="lc-title">${ic("farm", 20)}<h2>养殖来源</h2><span>${esc(b.id)}</span></div>
          <div class="lc-pasture" style="--pasture-photo:url('/ordos-trace/app/meadow/${estatePortrait(b.k)}.jpg')"><span>${ic("pin",14)} 来源牧场 · ${esc(b.area)}</span><b>${esc(b.farm)}</b></div>
          ${kv("出栏日期", esc(b.end))}
          ${mass == null ? "" : kv("入厂总活重", fmt(Math.round(count * mass * 100) / 100) + " kg")}
          ${kv("屠宰企业", esc(company))}
          <details><summary>${ic("doc", 18)}检疫与送检记录${ic("down", 16)}</summary>
            ${kv("产地检疫", b.check ? esc(b.check) + "　" + btn("查看凭证", "proof(" + b.i + ",true)", "link") : "暂未登记")}
            ${kv("送检部位", esc(l.cut || "暂未登记"))}
            ${kv("检测档案号", esc(l.report || "暂未关联"))}
            ${kv("送检机构", esc(l.lab || "暂未关联"))}
            ${assay ? kv("品质鉴定",btn(assay.id + " " + ic("right",14),"consumerPage.report("+b.i+")","link")) : '<p class="lc-note">送检记录仅用于核对样品与批次，不能作为检测结论。</p>'}
          </details>
          <details><summary>${ic("truck", 18)}出库与运输温度<span>${esc(transit.status)}</span>${ic("down", 16)}</summary>
            ${transit.content}
          </details>
        </section>
        <p class="lc-end">本码供收货核验。数量和重量为整批模拟数据。签收请在销售端办理，顾客请扫零售标签上的顾客溯源码。</p>
      </div>
    </article>`
  }
  function toggle(button) {
    const form = button.closest(".lc-ticket").querySelector("form")
    form.hidden = !form.hidden
    button.setAttribute("aria-expanded", String(!form.hidden))
    if (!form.hidden) form.elements.entry.focus()
  }
  function match(form, i) {
    const b = products.find((x) => x.i === i)
    const value = form.elements.entry.value.trim().toUpperCase()
    const result = form.querySelector("output")
    const ok = b && !b.lot.hold && [b.code, b.lot.pack].includes(value)
    result.dataset.ok = String(!!ok)
    result.textContent = !b
      ? "档案已变更，请重新扫码。"
      : b.lot.hold
        ? "此批次已暂停销售，请停止交接。"
        : ok
          ? "批号一致，请继续核对实物和随货单。"
          : "批号不一致，请暂停交接并复核。"
  }
  // Background scans must not erase a partially entered package number.
  function refresh(current, next) {
    if (!current) return false
    const sheet = next.content.querySelector(".lot-check")
    return !!sheet && current.dataset.key === sheet.dataset.key
  }
  return { sheet, unavailable, toggle, match, refresh }
})()
