// One matrix supplies the screen, PNG, SVG and printable 60 × 40 mm label.
Object.assign(paths, {
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  print: "M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1",
  copy: "M8 8h12v13H8zM4 16V3h12",
})
// An operator only issues the label for their own stage. The dashboard
// can demonstrate both, and starts with a signed retail batch.
function sampleCodes(i) {
  if (page === 2 && role === 2) return codes(i ?? chosenLot)
  if (page === 2 && role === 3) {
    const inbound = routes.filter((t) => t.j === store)
    const current = inbound.find((t) => t.i === (i ?? arrival - 1)) || inbound[0]
    if (!current) return toast("本店暂无到货批次")
    if (!current.received) return trace(current.i, store)
    return codes(current.i, store)
  }
  const signed = routes.find((r) => r.i === (i ?? 0) && r.received)
  codes(i ?? 0, signed?.j ?? -1)
}
function codes(i = 0, j = -1, print = false) {
  labelDesk.open(i, j, print)
}
const labelDesk = (() => {
  let active
  function collect(i, j) {
    const b = products.find((t) => t.i === i)
    if (!b?.lot || !canScan(i, j)) return
    if (page === 2 && ((role === 3 && j !== store) || (role === 2 && j !== -1))) return
    const list = routes.filter((r) => r.i === i && r.received)
    const url = new URL(lan || location.href)
    url.search = ""
    url.hash = ""
    url.searchParams.set("code", b.code)
    if (j >= 0) url.searchParams.set("store", sid(j))
    url.searchParams.set("use", j < 0 ? "lot" : "retail")
    return {
      i,
      j,
      b,
      list,
      url: url.href,
      id: b.code + (j >= 0 ? "-" + sid(j) + "-retail" : "-lot"),
    }
  }
  function artwork(d) {
    const { b, j, q } = d
    const n = q.getModuleCount() + 8
    const size = (Math.floor(600 / n) * n) / 2.4
    const inset = 455 - size / 2
    const mark = q
      .createSvgTag({ scalable: true, cellSize: 1, margin: 4 })
      .replace(
        "<svg ",
        `<svg shape-rendering="crispEdges" x="${inset}" y="${(j < 0 ? 207 : 186) - size / 2}" width="${size}" height="${size}" `,
      )
    const words = (x, y, px, s, color = "#103f36", weight = 500) =>
      `<text x="${x}" y="${y}" font-size="${px}" font-weight="${weight}" fill="${color}">${esc(s)}</text>`
    if (j < 0) return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 600 400" role="img" aria-label="屠宰批次码 · 外箱交接标签" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">
      <rect width="600" height="400" fill="white"/>
      <rect x="9" y="9" width="582" height="382" rx="15" fill="none" stroke="#114d41" stroke-width="2"/>
      <path d="M10 75V25Q10 10 25 10H575Q590 10 590 25V75Z" fill="#114d41"/>
      <g transform="translate(28 24) scale(1.5)" fill="none" stroke="#ffd28a" stroke-width="1.65" stroke-linejoin="round"><path d="${paths.box}"/></g>
      ${words(80, 54, 30, "屠宰批次码", "#fff9e9", 700)}
      ${words(426, 51, 21, "外箱交接 · 样张", "#ffe4b1", 600)}
      ${words(28, 137, 52, b.code, "#10493c", 700)}
      ${words(28, 177, 26, breeds[b.k], "#103f36", 700)}
      ${words(28, 214, 21, b.area + " · " + b.farm)}
      ${words(28, 249, 21, "屠宰日   " + b.date)}
      ${words(28, 284, 21, "整批净重   " + fmt(b.lot.weight) + " kg")}
      ${words(28, 317, 19, "来源批次   " + b.id, "#536b5f")}
      ${mark}
      <path d="M10 341h580v35q0 14-14 14H24q-14 0-14-14z" fill="#e8f1ec"/>
      ${words(27, 372, 22, "包装批号   " + b.lot.pack, "#143c35", 700)}
      ${words(373, 372, 22, "扫码核对交接记录", "#075b4b", 600)}
    </svg>`
    const brand = Array.from(b.brand || "")
    const line = shop(j) + " · " + sid(j)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="960" viewBox="0 0 600 400" role="img" aria-label="顾客溯源码 · 零售包装标签" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif">
      <rect width="600" height="400" fill="white"/>
      <rect x="9" y="9" width="582" height="382" rx="15" fill="none" stroke="#1f6859" stroke-width="2"/>
      <path fill="#f6f4e9" d="M10 341h580v35q0 14-14 14H24q-14 0-14-14z"/>
      <circle fill="#e49928" cx="42" cy="34" r="11"/>
      <path fill="#08745b" d="M20 54q15-19 36-6-25-3-36 6m7 6q21-21 38-15-13 1-26 16zm21 1q6-10 18-10L56 61z"/>
      ${words(76, 51, 23, "鄂尔多斯 · 草原溯源", "#086452", 700)}
      ${words(411, 47, 20, "顾客溯源码 · 样张", "#78501f", 600)}
      <path d="M25 72h204l10 9 10-9 10 9 10-9h32" stroke="#c69850" fill="none" stroke-width="2"/>
      ${words(28, 119, 31, breeds[b.k], "#103f36", 700)}
      ${words(28, 157, 23, meat(b) + "   /   " + b.code)}
      ${words(28, 193, 21, line)}
      ${words(28, 227, 21, "屠宰日   " + b.date)}
      ${
        brand.length
          ? words(28, 261, 19, "牧户自报品牌", "#715433") +
            words(28, 291, 20, brand.slice(0, 12).join("")) +
            words(28, 317, 20, brand.slice(12).join(""))
          : `<circle cx="216" cy="274" r="29" fill="#efb652"/>
           <path fill="#bfdbcb" d="M23 287q36-41 94-18t103 12q38-30 82-17v53H23z"/>
           <path fill="#55987b" d="M23 302q155-5 188-17t91 10v22H23z"/>
           <path fill="#216250" d="M23 296q36-19 128-1t151 7v15H23z"/>
           <path fill="white" d="M85 291v-15q17-31 66 0v15z" stroke="#906634" stroke-width="2"/>
           <path fill="none" stroke="#906634" stroke-width="3" d="M84 277h68m-41 14v-9h13v9m-15-30h18"/>`
      }
      ${mark}
      ${words(27, 372, 22, "包装批号   " + b.lot.pack, "#143c35", 700)}
      ${words(373, 372, 22, "扫码查看产地溯源", "#075b4b", 600)}
    </svg>`
  }
  function stateOf(d) {
    return (
      d &&
      JSON.stringify([
        d.url,
        d.b.farm,
        d.b.k,
        d.b.brand,
        d.b.date,
        d.b.lot.pack,
        d.b.lot.hold,
        d.b.lot.weight,
        d.list.map((r) => r.j),
        choices(d).map((b) => b.code),
        st.flow.transfers?.[d.i],
      ])
    )
  }
  // A second workstation may hold a lot or reset the demo while this dialog is open.
  function valid(d = active) {
    return d && stateOf(collect(d.i, d.j)) === d.stamp
  }
  function expiry() {
    if (!modal.open || !modal.classList.contains("codeDialog") || valid())
      return
    const next = collect(active.i, active.j)
    if (next) open(next.i, next.j)
    else {
      shut()
      toast("批次或门店状态已变更，请重新选码")
    }
  }
  window.addEventListener("ranch", expiry)
  function choices(d) {
    if (d.j === -1) return products
    const locked = page === 2 && role === 3
    return products.filter((b) => routes.some((t) =>
      t.i === b.i && t.received && (!locked || t.j === store)))
  }
  function open(i, j, print) {
    const d = collect(i, j)
    if (!d) {
      shut()
      toast("请检查批次、发码角色及本店签收状态")
      return
    }
    view = null
    active = d
    const { b, list } = d
    d.stamp = stateOf(d)
    const held = b.lot.hold
    const name = j < 0 ? "屠宰批次码" : "顾客溯源码"
    const locked = page === 2 && (role === 2 || role === 3)
    const preferred = j >= 0 ? j : list[0]?.j
    const purpose = held ? "批次暂停流通，请停止贴签并核对已发出的标签。" : j < 0 ? "贴在外箱或随货单，供收货方核对批号与重量。"
      : shop(j) + "（" + sid(j) + "）已签收，贴在零售包装上供顾客扫码。"
    const tab = (name, to, on) =>
      `<button onclick="codes(${i},${to})" class="${on ? "on" : ""}" aria-pressed="${on}">${name}</button>`
    const options = (a, getVal, getName, v) =>
      a
        .map(
          (x) =>
            `<option value="${getVal(x)}" ${v === getVal(x) ? "selected" : ""}>${esc(getName(x))}</option>`,
        )
        .join("")
    if (!held) {
      d.q = qrcode(0, "Q")
      d.q.addData(d.url)
      d.q.make()
      d.svg = artwork(d)
    }
    const file = (label, kind, cls = "light", icon = "download") =>
      btn(label, "labelDesk.exportFile('" + kind + "')", cls, icon)
    pop(
      name + (j < 0 ? " · 外箱交接" : " · 零售包装"),
      `<div class="qrbox lb">
        <div class="lb-choose">
          ${locked ? "" : `<div class="seg">${tab("屠宰批次码", -1, j < 0)}${list.length ? tab("顾客溯源码", preferred, j >= 0) : '<button disabled>待签收</button>'}</div>`}
          <select aria-label="产品批次" onchange="labelDesk.pick(+this.value)">${options(
            choices(d),
            (x) => x.i,
            (x) => x.code + "　" + breed(x),
            i,
          )}</select>
        </div>
        ${
          j < 0 || locked
            ? ""
            : `<select aria-label="选择门店" onchange="codes(${i},+this.value)">${options(
                list,
                (r) => r.j,
                (r) => sid(r.j) + " · " + shop(r.j),
                j,
              )}</select>`
        }
        <div class="lb-purpose">${ic(j < 0 ? "box" : "store", 18)}<span>${esc(purpose)}</span></div>
        ${
          held
            ? `<div class="lb-hold">${ic("bell", 32)}<h3>暂停销售 · 已停用下载与打印</h3><p>${esc(b.lot.reason || "待复核")}。请停止贴签，已印出的码仍能查看暂停提示。</p></div>`
            : `<div class="lb-paper">
           <button aria-label="切换标签与大码预览" class="qr" onclick="labelDesk.zoom()">${d.svg}</button>
           <div class="lb-caption"><span>60 × 40 mm　·　${name}标签</span>
           ${btn("放大二维码", "labelDesk.zoom()", "link lb-zoom", "full")}</div>
         </div>
         <div class="lb-export">
           ${file("下载" + name + " PNG", "qr", "btn")}
           ${file(j < 0 ? "下载外箱标签" : "下载零售标签", "label")}
           ${btn("打印标签", "labelDesk.options()", "light", "print")}
         </div>
         <form class="lb-print" hidden onsubmit="event.preventDefault();labelDesk.print()">
           <label>纸张<select name="paper" onchange="labelDesk.paper()"><option value="sheet">A4 排版</option><option value="roll">60 × 40 mm 标签纸</option></select></label>
           <label>张数<input name="qty" type="number" min="1" max="18" required value="1"></label>
           <button class="btn">打印或存为 PDF</button>
           <p>一页最多 18 张。选择 A4 纸、实际大小、无边距，关闭页眉页脚。</p>
         </form>
         <div class="lb-other">
           ${window.ClipboardItem && navigator.clipboard?.write ? file("复制码图", "image", "link", "copy") : ""}
           ${btn("复制链接", "labelDesk.copy()", "link", "copy")}
           ${file("矢量 SVG", "svg", "link")}
         </div>
         <input class="lb-url" readonly hidden aria-label="溯源链接" value="${esc(d.url)}"/>
         <div class="lb-note" role="status"></div>`
        }
        <div class="lotCode">包装批号　${esc(b.lot.pack)}</div>
        <p class="lb-help">${!routes.some((t) => t.i === i) ? "尚未出库。" : ""}${/^https:\/\//.test(lan) ? "样例码可跨设备查看。新建批次和本次操作仅保存在当前浏览器，请在本机预览。" : lan ? "手机连接同一局域网即可扫码。本地服务停止、网络地址更换或数据重置后，旧码可能失效。" : "仅限本机预览。请在连接局域网后重启服务，再生成手机可扫码的标签。"}</p>
        <div class="lb-bottom">
        ${i >= 4 && j < 0 && page === 2 && role === 2 ? transferLink(b) : ""}
        ${btn(j < 0 ? "模拟扫码核验" : "模拟顾客扫码", "preview(" + i + "," + j + ")", "light", "scan")}
        </div>
       </div>`,
      "codeDialog",
    )
    if (print && !held) optionsOpen()
  }
  function pick(i) {
    const j = active.j
    if (collect(i, j)) return open(i, j)
    if (j >= 0 && !(page === 2 && role === 3)) {
      const signed = routes.find((r) => r.i === i && r.received)
      if (signed) {
        open(i, signed.j)
        message("已切换至签收本批次的" + shop(signed.j) + "，请核对门店。")
        return
      }
    }
    open(active.i, active.j)
    message("当前门店尚未签收该批次，已保留原标签。")
  }
  function zoom() {
    active.large = !active.large
    modal.querySelector(".qr").innerHTML = active.large
      ? active.q.createSvgTag(8, 32)
      : active.svg
    modal.querySelector(".lb-zoom").innerHTML =
      ic(active.large ? "box" : "full", 16) +
      (active.large ? "查看标签" : "放大二维码")
  }
  function message(text, d = active) {
    if (active !== d) return
    const el = modal.querySelector(".lb-note")
    if (el) el.textContent = text
  }
  async function copy() {
    const d = active
    try {
      await navigator.clipboard.writeText(d.url)
      message("已复制" + d.id + "溯源链接", d)
    } catch {
      const field = modal.querySelector(".lb-url")
      if (d !== active || !field) return
      field.hidden = false
      field.select()
      field.setSelectionRange(0, field.value.length)
      if (document.execCommand("copy")) {
        field.hidden = true
        message("已复制" + d.id + "溯源链接")
      } else message("浏览器未允许自动复制，请长按上方链接复制。")
    }
  }
  // Browser canvases default to 96 DPI. Set PNG physical dimensions explicitly.
  async function density(blob, ppm) {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let n = 8
    while (n + 12 <= bytes.length) {
      const size = new DataView(bytes.buffer, n, 4).getUint32(0)
      const type = String.fromCharCode(...bytes.slice(n + 4, n + 8))
      if (type === "pHYs" || type === "IDAT") {
        const phys = new Uint8Array(21)
        const data = new DataView(phys.buffer)
        data.setUint32(0, 9)
        phys.set([112, 72, 89, 115], 4)
        data.setUint32(8, ppm)
        data.setUint32(12, ppm)
        phys[16] = 1
        let crc = -1
        for (const x of phys.slice(4, 17)) {
          crc ^= x
          for (let bit = 0; bit < 8; bit++)
            crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
        }
        data.setUint32(17, ~crc)
        return new Blob(
          [
            bytes.slice(0, n),
            phys,
            bytes.slice(type === "pHYs" ? n + 12 + size : n),
          ],
          { type: "image/png" },
        )
      }
      n += size + 12
    }
    return blob
  }
  const vector = (s) => new Blob([s], { type: "image/svg+xml;charset=utf-8" })
  async function raster(d, label) {
    const c = document.createElement("canvas")
    const ctx = c.getContext("2d")
    if (label) {
      c.width = 1440
      c.height = 960
      const src = URL.createObjectURL(vector(d.svg))
      try {
        const pic = new Image()
        pic.src = src
        await pic.decode()
        ctx.drawImage(pic, 0, 0, c.width, c.height)
      } finally {
        URL.revokeObjectURL(src)
      }
    } else {
      const cell = 32,
        n = d.q.getModuleCount()
      c.width = c.height = (n + 8) * cell
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.fillStyle = "#000"
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          if (d.q.isDark(y, x))
            ctx.fillRect((x + 4) * cell, (y + 4) * cell, cell, cell)
        }
    }
    const data = await new Promise((ok) => c.toBlob(ok, "image/png"))
    return density(data, label ? 24000 : Math.round(c.width / 0.03))
  }
  async function exportFile(kind) {
    const d = active
    if (!valid(d) || d.b.lot.hold) return expiry()
    try {
      if (kind === "image") {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": raster(d, false) }),
        ])
        message("已复制高清码图，可以粘贴到包装设计稿。", d)
        return
      }
      const label = kind === "label",
        svg = kind === "svg"
      const blob = svg
        ? vector(
            d.q
              .createSvgTag({ scalable: true, cellSize: 1, margin: 4 })
              .replace(
                "<svg ",
                '<svg width="30mm" height="30mm" shape-rendering="crispEdges" ',
              ),
          )
        : await raster(d, label)
      if (d !== active || !valid(d) || !modal.open) return expiry()
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download =
        d.id + (label ? "-label-60x40mm.png" : svg ? "-qr.svg" : "-qr.png")
      modal.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      message("已请求下载 " + a.download + "，请查看浏览器下载记录。", d)
    } catch {
      message(
        kind === "image"
          ? "未能复制码图，请下载 PNG 后粘贴。"
          : "未能保存，请检查下载权限或改用打印。",
        d,
      )
    }
  }
  function optionsOpen() {
    const f = modal.querySelector(".lb-print")
    f.hidden = !f.hidden
    if (!f.hidden) f.scrollIntoView({ block: "nearest" })
  }
  function paper() {
    const f = modal.querySelector(".lb-print")
    const roll = f.elements.paper.value === "roll"
    f.elements.qty.disabled = roll
    if (roll) f.elements.qty.value = 1
    f.querySelector("p").textContent = roll
      ? "单张打印。纸张设为 60 × 40 mm，实际大小、无边距。多份请在打印窗口设置。"
      : "一页最多 18 张。选择 A4 纸、实际大小、无边距，关闭页眉页脚。"
  }
  function print() {
    const d = active
    if (!valid(d) || d.b.lot.hold) return expiry()
    const f = modal.querySelector(".lb-print")
    if (!f.reportValidity()) return
    const roll = f.elements.paper.value === "roll"
    const copies = roll ? 1 : Number(f.elements.qty.value)
    const frame = document.createElement("iframe")
    frame.className = "lb-print-frame"
    frame.title = "包装标签打印"
    frame.setAttribute("aria-hidden", "true")
    frame.tabIndex = -1
    frame.onload = () => {
      const win = frame.contentWindow
      if (!win || !valid(d) || active !== d) {
        frame.remove()
        return
      }
      win.onafterprint = () => setTimeout(() => frame.remove(), 500)
      try {
        win.focus()
        win.print()
      } catch {
        message("当前浏览器未能打开打印窗口，请下载包装标签。")
      }
    }
    frame.srcdoc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
      <title>${esc(d.id)}-label</title>
      <style>
        @page {size:${roll ? "60mm 40mm" : "A4 portrait"};margin:0}
        html,body{margin:0;padding:0}
        main{display:grid;grid-template-columns:repeat(${roll ? 1 : 3},60mm);grid-auto-rows:40mm;gap:5mm 4mm;${roll ? "" : "padding:16mm 11mm;"}}
        main>svg{display:block;width:60mm;height:40mm;print-color-adjust:exact;-webkit-print-color-adjust:exact}
      </style></head><body><main>${d.svg.repeat(copies)}</main></body></html>`
    modal.querySelector(".lb-print-frame")?.remove()
    modal.append(frame)
  }
  return {
    open,
    pick,
    zoom,
    exportFile,
    copy,
    print,
    options: optionsOpen,
    paper,
  }
})()
