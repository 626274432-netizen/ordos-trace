// Read-only graphics. Daily scans cover the chosen window, rankings are cumulative.
const InsightDetails = (() => {
  const types = ["批次码", "顾客码"]
  const colors = ["#79edc2", "#ffd17b"]
  let rankType = 0

  function daily(days) {
    const today = now().slice(0, 10)
    const rows = Array.from({ length: days }, (_, i) => ({
      date: dayOffset(today, i - days + 1),
      values: [0, 0],
    }))
    const byDate = new Map(rows.map((r) => [r.date, r.values]))
    for (const r of records) {
      const row = byDate.get(r.time.slice(0, 10))
      if (row) row[Number(r.j >= 0)]++
    }
    return rows
  }

  // A small line drawing for each metric, with current data for the last two.
  function accent(icon) {
    const lines = {
      cow: `<path d="M1 40Q23 26 50 30T110 19M1 46Q30 31 70 38T112 31M22 48Q50 39 91 45M40 43Q69 26 109 33"/>
        <circle cx="70" cy="19" r="10" fill="currentColor" opacity=".22"/><path d="M46 17q4-2 7 1 1-4 6-4M32 21q3-2 5 1 2-3 5-2M59 24A12 12 0 1 1 82 20"/>`,
      farm: `<path d="M0 42Q22 35 48 40T110 38M30 45Q50 44 70 47T103 46"/>
        <path d="M32 35V23Q52 2 76 23V35ZM31 23H77M33 26H76M51 35V28H57V35M45 12H63M54 12V2L63 5 54 7M46 15 41 23V35M62 15 68 23V35M80 23Q94 11 106 24V32H80ZM81 25H105" fill="currentColor" fill-opacity=".12"/>`,
      box: `<path d="M14 32 49 46 96 28M8 39 31 48"/><g fill="currentColor" fill-opacity=".09">
        <path d="M27 16 50 7l23 9v19l-23 9-23-9ZM27 16l23 9 23-9M50 25v19M39 12l22 9v6M33 30l8 3M77 16l10-4 17 7v13l-17 7-9-4ZM78 22l9 4 17-7M87 26v13"/></g>`,
    }
    let detail = lines[icon]
    if (icon === "snow") {
      detail = Array.from({ length: 12 }, (_, j) => {
        const point = alarm(j)
        return `<rect x="${30 + 16 * (j % 4)}" y="${3 + 15 * Math.floor(j / 4)}" rx="3" width="10" height="10" fill="${point ? "#bc432e" : "#00886c"}" fill-opacity="${point ? 1 : 0.29}" stroke="none"/>`
      }).join("")
    }
    if (icon === "scan") {
      const series = daily(7).map((v) => sum(v.values))
      const max = Math.max(1, ...series)
      detail = series
        .map((n, i) => {
          const height = Math.max(3, (38 * n) / max)
          return `<rect x="${18 + i * 11}" y="${45 - height}" width="6" height="${height}" rx="3" stroke="none" fill="${i === 6 ? "#ad751e" : "#00866b"}" fill-opacity="${i === 6 ? 0.8 : 0.4}"/>`
        })
        .join("")
    }
    return `<svg aria-hidden="true" class="estate-accent accent-${icon}" viewBox="0 0 110 50" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" fill="none">${detail}</svg>`
  }

  function devices() {
    return times(12, (j) => {
      const event = alarm(j),
        raw = temp(j),
        value = parseFloat(raw)
      const [low, high] = lim(j),
        connected = Number.isFinite(value)
      const detail = event?.type || "在线",
        name = "BX" + pad(j + 1)
      const city = cities[j >> 1].replace(/市$/, "")
      const label = connected ? raw : detail
      const hint =
        shop(j) + "　" + detail + (connected ? "　" + raw : "") + "　温区 " + low + "～" + high + "℃"
      const position = connected
        ? Math.max(0, Math.min(100, ((value - low) * 100) / (high - low || 1)))
        : 0
      return `<button onclick="monitor(${j})" class="${event ? "alarm" : ""}${!connected ? " no-data" : ""}" data-tip="${esc(hint)}" aria-label="${esc(name + " " + hint + "，查看监测详情")}">
          <span>${name}${event ? `<small>${esc(detail)}</small>` : ic("snow", 14)}</span>
          <b>${connected ? esc(label) : "—"}</b>
          <div class="device-unit">${esc(city)}<span> · ${j + 1}店</span></div>
          <i aria-hidden="true" style="--reading:${position}%"></i>
        </button>`
    })
  }

  function scanPanel() {
    const days = daily(period)
    const totals = types.map((_, j) => sum(days, (r) => r.values[j]))
    const max = Math.max(1, ...days.flatMap((r) => r.values))
    const step = Math.max(1, Math.ceil(max / 5))
    const rounded = step >= 20 ? Math.ceil(step / 10) * 10 : step
    const width = 560,
      left = 44,
      bottom = 183,
      height = 163
    const x = (i) => left + ((width - left - 24) * i) / (days.length - 1)
    const y = (v) => bottom - (height * v) / (rounded * 5)
    const dx = x(1) - x(0)
    const grid = times(
      6,
      (k) => `<text x="33" y="${y(rounded * k) + 4}" text-anchor="end">${rounded * k}</text>
      <path d="M44 ${y(rounded * k)}H536" stroke="#bce3d9" opacity=".22" stroke-dasharray="4 5"/>`,
    )
    const lines = colors
      .map((c, j) => {
        const pts = days.map((r, i) => [x(i), y(r.values[j])])
        const d = smooth(pts)
        return `<defs><linearGradient id="meadow-series-${j}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".3"/><stop offset="1" stop-color="${c}" stop-opacity=".015"/></linearGradient></defs>
        <path d="${d}V${bottom}H${left}Z" fill="url(#meadow-series-${j})"/>
        <path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        ${pts.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="4" stroke="${c}" stroke-width="2.3" fill="#144d42"/>`).join("")}`
      })
      .join("")
    const daysUI = days
      .map(({ date, values }, i) => {
        const label = date.slice(5).replace("-", "/")
        const tooltip = label + "　" + types.map((s, k) => s + " " + fmt(values[k]) + " 次").join("　")
        const t = Math.min(width - 212, Math.max(1, x(i) - 106))
        const popY = Math.min(...values.map(y)) < 68 ? 111 : 12
        return `<g class="day-marker" tabindex="0" role="img" aria-label="${tooltip}" onclick="this.focus()">
        ${days.length === 7 || i % 2 === 1 || i === 0 ? `<text y="211" x="${x(i)}" text-anchor="middle" class="${days.length > 7 && !i ? "first-fortnight" : ""}">${label}</text>` : ""}
        <rect x="${Math.max(0, x(i) - dx / 2)}" y="0" width="${Math.min(width, x(i) + dx / 2) - Math.max(0, x(i) - dx / 2)}" height="222" fill="transparent"/>
        <g class="scan-value" pointer-events="none">
          <path d="M${x(i)} 12V${bottom}" stroke="white" stroke-opacity=".7" stroke-dasharray="3 4"/>
          ${colors.map((c, k) => `<circle cx="${x(i)}" cy="${y(values[k])}" r="6" fill="${c}" stroke="#fff" stroke-width="2"/>`).join("")}
          <g transform="translate(${t} ${popY})">
            <rect width="210" height="61" rx="11" fill="#082920" stroke="#b1d3ba" stroke-opacity=".7"/>
            <text x="14" y="22">${label}　合计 ${fmt(sum(values))} 次</text>
            ${values.map((n, j) => `<text x="${14 + 100 * j}" y="46" style="fill:${colors[j]}">${types[j]} ${fmt(n)}</text>`).join("")}
          </g>
        </g>
      </g>`
      })
      .join("")
    return panel(
      "扫码热度",
      `<div class="scan-summary">${types.map((s, k) => `<div>${dot(s, colors[k])}<b>${fmt(totals[k])}</b></div>`).join("")}</div>
      <svg class="scan-chart" viewBox="0 0 560 225" role="group" aria-label="每日扫码次数，选择日期查看明细">${grid}${lines}${daysUI}</svg>`,
      select(["近 7 天", "近 14 天"], period === 7 ? 0 : 1, "setPeriod").replace(
        "<select",
        '<select aria-label="扫码热度时间范围"',
      ),
      "scanPanel",
    )
  }

  function ranking(mode = 0) {
    const counts = new Map(products.map((b) => [b.i, [0, 0, 0]]))
    for (const r of records) {
      const item = counts.get(r.i)
      if (!item) continue
      item[0]++
      item[r.j >= 0 ? 2 : 1]++
    }
    const ordered = products.slice().sort((a, b) => counts.get(b.i)[mode] - counts.get(a.i)[mode])
    const limit = (ordered.length && counts.get(ordered[0].i)[mode]) || 1
    return ordered
      .map((b, k) => {
        const [total, boxes, retail] = counts.get(b.i),
          count = counts.get(b.i)[mode]
        const hint = `${b.code} · ${b.farm}　批次码 ${fmt(boxes)}　顾客码 ${fmt(retail)}`
        const hasRetail = routes.some((t) => t.i === b.i && t.received)
        const action =
          mode === 1
            ? "codes(" + b.i + ",-1)"
            : mode === 2 && !hasRetail
              ? "trace(" + b.i + ")"
              : "sampleCodes(" + b.i + ")"
        const target = mode === 2 && !hasRetail ? "待签收，查看批次" : "查看溯源码"
        return `<button class="scan-entry" onclick="${action}" data-tip="${esc(hint)}" aria-label="第 ${k + 1} 名 ${b.code} ${breeds[b.k]}，${["累计", ...types][mode]} ${count} 次，${target}">
        <em>${pad(k + 1)}</em><img loading="lazy" src="/ordos-trace/app/meadow/${estatePortrait(b.k)}.jpg" alt="">
        <div class="scan-item"><div><b>${b.code}</b><span>${breeds[b.k]}</span></div>
         <div class="scan-count" aria-hidden="true">${[boxes, retail].map((n, j) => `<i style="width:${mode && mode !== j + 1 ? 0 : (n * 100) / limit}%"></i>`).join("")}</div>
        </div><div class="scan-total">${fmt(count)} <small>次</small></div>${ic("right", 14)}
      </button>`
      })
      .join("")
  }

  function board() {
    const n = countScan(-1, -1)
    const filter = ["全部", ...types]
      .map(
        (t, k) =>
          `<button onclick="InsightDetails.sortBy(${k})" aria-pressed="${k === rankType}">${k ? dot(t, k === 1 ? "#0c866c" : "#dca14a") : t}${k ? `<b>${pct(k === 1 ? n : records.length - n, records.length)}</b>` : ""}</button>`,
      )
      .join("")
    const moreBatches =
      products.length > 6
        ? btn("共 " + products.length + " 批 " + ic("right", 14), "InsightDetails.all()", "scan-more")
        : ""
    return panel(
      "扫码批次排行" + moreBatches,
      `<div class="scan-filters" role="group" aria-label="按扫码类型排序">${filter}</div><div class="estate-rank">${ranking(rankType)}</div>`,
      more("InsightDetails.showCode()", "查看溯源码"),
      "scan-board",
    )
  }
  function sortBy(mode) {
    rankType = mode
    const target = $(".estate-rank")
    target.innerHTML = ranking(mode)
    target.scrollTop = 0
    document
      .querySelectorAll(".scan-filters button")
      .forEach((b, i) => b.setAttribute("aria-pressed", String(mode === i)))
  }
  function showCode() {
    const first = $(".estate-rank .scan-entry")
    if (first) first.click()
    else toast("暂无可查看的批次")
  }
  return { devices, accent, board, sortBy, scanPanel, ranking, showCode, all: () => scanStats(rankType) }
})()
const scanPanel = InsightDetails.scanPanel
const ranking = InsightDetails.ranking
