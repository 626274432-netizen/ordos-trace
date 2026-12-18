function trace(i, j = -1) {
  const retail = page === 2 && role === 3
  const plant = page === 2 && role === 2
  if (retail) j = store
  let b = batches[i],
    all = routes.filter((t) => t.i === i),
    list = all.filter((t) => j < 0 || t.j === j),
    t = list[0],
    u = unit(b),
    priv = page === 2 && role < 2,
    originalDead = b.dead - sum(b.movements, (e) => e.type === "死亡" ? e.count : 0),
    originalTransfers = b.transfer - sum(b.movements, (e) => e.type === "转出" ? e.count : 0),
    eligible = b.processed || i === 4 || !!st.flow.arrivals?.[i]?.accepted,
    vaccines = st.flow.logs.filter((e) => e.i === i && e.type === "防疫"),
    planned = b.stock && (st.flow.offers[i]?.date || b.plan),
    certificate = st.flow.arrivals?.[i]?.cert || b.cert

  pop(
    j >= 0 ? "验货溯源" : "批次溯源档案",
    `
<div class="summary"><div class="between"><h2>${breed(b)}</h2>${tag(b.lot?.hold ? "暂停流通" : b.status)}</div><p>${b.area} · ${b.farm}　/　${b.id} ${b.processed ? " → " + b.code : ""}</p></div>
${head("养殖来源")}
${info([
  ["牧户", b.name + "　·　" + buy(b.p)],
  ["入场", b.start + "　" + b.entry + u],
  ...(b.isRegistered
    ? [
        ["来源", esc(b.source)],
        ["自报品牌", b.brand ? esc(b.brand) : "未填写"],
        ...(b.proof ? [["数量复核", esc(b.proof)]] : []),
      ]
    : []),
  [
    issued(b) ? "收购活重" : "预估活重",
    b.live == null
      ? "待称重"
      : b.live + " kg / " + u + "　·　合计 " + fmt(b.live * b.tradeQty) + " kg",
  ],
  [
    "饲养周期",
    b.cycle +
      " 天" +
      (b.grass.length || b.grain.length
        ? "　/　放牧 " + b.g + " 天　/　谷饲 " + b.h + " 天"
        : "　·　饲养方式尚未登记"),
  ],
])}
<details><summary>饲养区间、存栏变动与耳标</summary>
${b.grass.map((a) => kv("放牧", a.join(" 至 "))).join("") + b.grain.map((a) => kv("谷饲", a.join(" 至 "))).join("")}
${originalDead ? kv("死亡", dayOffset(b.start, 98) + " · " + originalDead + u + "　病亡") : ""}${originalTransfers ? kv("转出", dayOffset(b.start, 109) + " · " + originalTransfers + u + "　转场") : ""}
${b.movements.map((e) => kv(e.type, esc(e.date) + " · " + e.count + u + (priv && role === 0 && e.text ? "　" + esc(e.text) : ""))).join("")}
${kv("当前存栏", b.entry + " − " + b.dead + " − " + b.transfer + " − " + issued(b) + " = " + b.stock + u)}
${
  b.isRegistered
    ? kv("个体耳标", "本次按群登记，未绑定个体耳标")
    : '<div class="ears">' +
      times(
        b.entry,
        (x) =>
          "<span>" + b.id + "-" + String(x + 1).padStart(3, "0") + "</span>",
      ) +
      "</div>"
}
</details>
${head("防疫与检疫", eligible ? btn("查看检疫证明", "proof(" + i + ")", "light", "doc") : "")}
${b.vax.map(([d, s]) => kv(d, s + "　" + b.entry + u + " · " + owners[b.p])).join("")}
${b.vax.length || vaccines.length ? "" : kv("防疫", "尚未登记")}
${vaccines
  .map((e) => kv(esc(e.date), esc(e.text) + " · " + e.count + u))
  .join("")}
${eligible ? kv(b.check, "产地检疫　合格 · " + esc(certificate)) : empty("尚未进行出栏检疫")}
${head("收购与屠宰")}
${b.sold && !b.processed ? kv("出栏收购", b.end + " · " + buy(b.p) + " · " + b.sold + u + " · " + b.status) : b.processed ? info([["出栏收购", b.end + "　" + buy(b.p) + " · " + b.tradeQty + u], ...(priv ? [["收购单价", "¥" + fmt(b.price) + " / " + u]] : []), ["屠宰企业", company], ["产品批次", b.code + " · " + b.date + " · " + b.tradeQty + u + " / " + fmt(+b.wt) + " kg"]]) : kv("计划出栏", planned ? planned + " · " + buy(b.p) : "尚未确定")}
${head("出库流向与运输冷链", b.processed ? (retail ? btn("核验屠宰批次", "inspectShipment(" + i + ")", "link", "box") : btn("屠宰批次码", "codes(" + i + ")", "link", "scan")) : "")}
${
  list.length
    ? list
        .map(
          (
            r,
            k,
          ) => `<details ${k === 0 ? "open" : ""}><summary>${shop(r.j)}　·　${r.qty}${u}　${tag(r.received ? "已签收" : "待签收", r.received ? "" : "gold")}</summary><p class="muted">${r.date || b.date} ${r.i >= 4 ? "模拟出库" : "05:00 出库"}　/　${deal(r.a)}</p>
${r.legs.map(([s, e, start, end, low, hi], idx) => `<div class="leg"><b>0${idx + 1}　${s} → ${e}</b>${tag("合格")}<p>${r.i >= 4 ? "模拟班次 " : ""}${start} – ${end}　·　${parseInt(end) - parseInt(start)} 小时　·　最低 ${low.toFixed(1)}℃　最高 ${hi.toFixed(1)}℃</p></div>`).join("")}
${kv(r.i >= 4 ? "签收操作时间" : "签收记录", r.received || "到货待验")}${r.received && !plant ? btn("查看顾客码", "codes(" + i + "," + r.j + ")", "link", "scan") : ""}</details>`,
        )
        .join("")
    : empty(b.processed ? (retail && all.length ? "本店暂无该批次到货记录" : "尚未出库") : "待屠宰，无出库记录")
}
${b.lot?.hold ? '<div class="sticky">本批次已暂停流通，请先联系屠宰企业复核。</div>' : !plant && j >= 0 && t && !t.received ? `<div class="sticky">${tag("检疫及两段运输均合格")}${btn("确认签收并生成顾客码", "receive(" + i + "," + j + ")", "btn", "check")}</div>` : ""}`,
    "drawer",
  )
}
function dayOffset(d, n) {
  return new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
}
function proof(i, pub = false) {
  let b = batches[i]
  let d = document.createElement("dialog")
  d.className = "proof"
  d.innerHTML = `<button class="x" onclick="this.parentNode.close()">${ic("close")}</button>${!pub && i === 4 && st.made?.pic ? '<img alt="检疫证明" src="' + st.made.pic + '">' : `<svg viewBox="0 0 460 490"><rect width="460" height="490" fill="#fcfaf1"/><rect x="12" y="12" width="436" height="466" fill="none" stroke="#ac9865" stroke-width="3"/><g text-anchor="middle" fill="#54472b"><text x="230" y="81" font-size="26" letter-spacing="6">动物检疫证明</text><text x="230" y="118">虚拟数据 · 无实际效力</text></g>${[["养殖批次", b.id], ["养殖场", b.farm], ["项目", "产地检疫"], ["日期", b.check], ["结论", "合格"], ...(pub ? [] : [["证明编号", esc(st.flow.arrivals?.[i]?.cert || b.cert)]])].map(([s, t], k) => `<g transform="translate(62 ${173 + 44 * k})" fill="#5c5649"><text>${s}</text><text x="137">${t}</text><path d="M0 12H340" stroke="#cfcbba"/></g>`).join("")}<text transform="translate(106 351) rotate(-30)" fill="#c9ab6c" opacity=".27" font-size="68">虚拟数据</text></svg>`}`
  document.body.append(d)
  d.onclose = () => d.remove()
  d.showModal()
}
function createBatch() {
  if (st.made) return codes(4)
  if (st.flow.arrivals?.[4]) return plantOpen(4)
  let b = batches[4]
  pop(
    "新建屠宰批次",
    `<form onsubmit="register(event)"><div class="summary"><b>${b.id}　·　${breed(b)}</b><p>${b.area} · ${b.farm}　/　${b.tradeQty} 只待登记</p></div>
<label>产品批次<input readonly value="${b.code} · ${meat(b)}"></label>
<label>屠宰日期<input name="date" type="date" required min="${base}" max="${now().slice(0, 10)}" value="${now().slice(0, 10)}"></label>
<label>数量（只）<input readonly value="${b.tradeQty}"></label>
<label>产品重量（千克）<input required name="weight" min="1" max="20000" step=".1" type="number" value="4536"></label>
<label>检疫证明编号<input required name="cert" pattern="DEMO-[a-zA-Z0-9]{1,14}" maxlength="19" value="DEMO-Q05" title="请使用 DEMO- 开头的虚拟编号"></label>
<label>检疫证明（可选，仅用虚拟图片）<input type="file" name="pic" accept="image/jpeg,image/png"></label><p class="muted">留空时使用虚拟凭证。按整批收购，生成后显示尚未出库。</p><button class="btn">生成屠宰批次码</button></form>`,
  )
}
async function register(e) {
  e.preventDefault()
  let f = new FormData(e.target),
    pic = f.get("pic"),
    m = { weight: +f.get("weight"), date: f.get("date"), cert: f.get("cert") }
  if (pic.size) {
    if (pic.size > 1000000 || !["image/png", "image/jpeg"].includes(pic.type))
      return alert("请选择 1 MB 以内的 PNG 或 JPG 图片")
    m.pic = await new Promise((ok) => {
      let r = new FileReader()
      r.onload = () => ok(r.result)
      r.readAsDataURL(pic)
    })
  }
  st.made = m
  chosenLot = 4
  if (await save()) codes(4)
}
async function receive(i = 0, j = 0) {
  if (writing || !routes.some((t) => t.i === i && t.j === j && !t.received))
    return
  if (batches[i].lot?.hold) return toast("本批次已暂停流通")
  if (i >= 4) {
    const t = st.flow.transfers?.[i]
    if (!t || t.j !== j || t.received) return
    t.received = now()
    if (await save()) codes(i, j)
    return
  }
  if (!st.received) st.received = now()
  if (await save()) codes(0, 0)
}
function monitor(j) {
  pop(shop(j) + " · BX" + pad(j + 1), coldPanel(j), "monitor")
}
function device(j) {
  pop(
    "设备设置 · BX" + pad(j + 1),
    `<form onsubmit="setLimits(event,${j})">${info([
      ["所属门店", shop(j)],
      [
        "关联批次",
        routes
          .filter((r) => r.j === j && r.received)
          .map((r) => r.b.code)
          .join("、") || "无",
      ],
    ])}
<label>温度下限（℃）<input type="number" step=".1" min="-10" max="9" name="lo" value="${lim(j)[0]}" required></label>
<label>温度上限（℃）<input type="number" step=".1" min="0" max="10" name="hi" value="${lim(j)[1]}" required></label>
<p class="muted">超过上限持续 30 分钟以上为超温。超过 10 分钟未上报，按最后市电状态区分离线和断电。下限仅用于绘图。触发按钮直接模拟达到条件，参数仅用于模拟。</p><button class="btn">保存设备设置</button></form>`,
  )
}
async function setLimits(e, j) {
  e.preventDefault()
  let f = new FormData(e.target),
    l = +f.get("lo"),
    h = +f.get("hi")
  if (l >= h) return alert("上限须大于下限")
  st.limits[j] = [l, h]
  if (await save()) monitor(j)
}
async function trigger(j, k) {
  if (alarm(j)) return
  let show = $("#modal").open
  st.events.unshift({ j, type: ["超温", "离线", "断电"][k], time: now() })
  if (await save()) {
    if (show) monitor(j)
    else toast("已触发" + alarm(j).type + "告警")
  }
}
function handleAlarm(j) {
  pop(
    "处理告警",
    `<form onsubmit="resolveAlarm(event,${j})"><div class="summary">${shop(j)} · BX${pad(j + 1)}<p>${alarm(j).time}　${alarm(j).type}告警</p></div><label>处理人<input required maxlength="12" name="user" value="值班员王宁"></label><p class="muted">确认设备已恢复上报，当前温度回到正常区间。</p><button class="btn">确认处理并恢复</button></form>`,
  )
}
async function resolveAlarm(e, j) {
  e.preventDefault()
  let user = e.target.user.value.trim()
  if (!user) return alert("请填写处理人")
  Object.assign(alarm(j), { user, done: now() })
  if (await save()) {
    if (page === 3) monitor(j)
    else toast("告警已处理，设备恢复正常")
  }
}
function inspectShipment(i) {
  if (!canScan(i, -1)) return toast("未找到已赋码批次")
  view = [i, -1]
  showLabelPreview(i, -1)
}
function showLabelPreview(i, j) {
  const receiving = page === 2 && role === 3 && j < 0
  pop(
    (j < 0 ? "批次核验单" : "顾客扫码页") +
      (receiving ? btn("返回验货", "view=null;trace(" + i + ",store)", "link", "back") :
        btn("返回标签", "codes(" + i + "," + j + ")", "link", "back")),
    scanContent(i, j),
    "phone",
  )
}
async function preview(i, j) {
  if (writing || !canScan(i, j)) return
  st.scans.push({ i, j, time: now() })
  if (await save()) {
    view = [i, j]
    showLabelPreview(i, j)
  }
}
