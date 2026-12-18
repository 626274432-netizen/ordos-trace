const $ = (s) => document.querySelector(s),
  sum = (a, f = (x) => x) => a.reduce((t, b) => t + f(b), 0),
  pad = (i) => String(i).padStart(2, "0"),
  fmt = (i) => i.toLocaleString("en-US"),
  pct = (x, y) => ((100 * x) / (y || 1)).toFixed(1) + "%",
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;")
const title = "原源缘农牧品溯源平台",
  company = "鄂尔多斯市某屠宰企业",
  areas = ["鄂托克旗", "杭锦旗", "乌审旗", "鄂托克前旗"],
  breeds = ["阿尔巴斯白绒山羊", "鄂尔多斯细毛羊", "乌审黑牛", "西门塔尔牛"],
  cities = [
    "呼和浩特市",
    "包头市",
    "鄂尔多斯市",
    "赤峰市",
    "通辽市",
    "呼伦贝尔市",
  ],
  owners =
    "王青山 李云峰 张海林 巴特尔 刘春梅 白明远 赵志强 孙玉兰 高峰 苏和 陈东升 乌兰 郑海龙 贺军 杨牧".split(
      " ",
    ),
  farms =
    "阿尔巴斯 春牧 西川 巴音 青源 北山 杭锦 丰草 河畔 乌审 碧野 乌兰 南风 晨光 绿洲"
      .split(" ")
      .map((n) => n + "牧场"),
  deal = (i) => "经销商" + "甲乙丙丁戊"[i],
  shop = (i) => cities[i >> 1] + " · 门店" + (i + 1),
  sid = (i) => "MD" + pad(i + 1),
  buy = (i) => "收购企业" + "甲乙"[+(i >= 6)],
  unit = (b) => (b.k < 2 ? "只" : "头"),
  kind = (b) => (b.k < 2 ? "羊" : "牛"),
  breed = (b) => breeds[b.k] + (b.k === 3 ? "（引进品种）" : ""),
  meat = (b) => "冷鲜" + kind(b) + "肉"
const fresh = () => ({
    seed: now().slice(0, 10),
    made: null,
    received: "",
    events: [
      { j:3, type:"超温", time:now(), done:"", user:"" },
      {
        j: 3,
        type: "离线",
        time: day(-3) + " 11:08:00",
        done: day(-3) + " 11:24:00",
        user: "值班员小李",
      },
      {
        j: 8,
        type: "断电",
        time: day(-2) + " 09:15:00",
        done: day(-2) + " 09:31:00",
        user: "值班员小张",
      },
    ],
    scans: [],
    limits: {},
  }),
  localKey = "ordos-pitch-20261218",
  online = false,
  params = new URLSearchParams(location.search),
  publicOnly = params.has("code") || params.has("use") || params.has("store"),
  validScanParams =
    params.getAll("code").length === 1 &&
    params.getAll("store").length <= 1 &&
    params.getAll("use").length <= 1 &&
    (!params.has("use") || params.get("use") === (params.has("store") ? "retail" : "lot")),
  now = () => {
    let d = new Date()
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes()) +
      ":" +
      pad(d.getSeconds())
    )
  }
let lan = location.origin+"/ordos-trace/",
  rev = 0,
  base = new Date(Date.now() + 28800000).toISOString().slice(0, 10),
  day = (offset = 0) =>
    new Date(Date.parse(base) + offset * 86400000).toISOString().slice(0, 10),
  st = { made: null, received: "", events: [], scans: [], limits: {} },
  batches,
  products,
  routes,
  records
const days = (a) => {
  let v = new Set()
  for (let [s, e] of a)
    for (let t = Date.parse(s); t <= Date.parse(e); t += 86400000) v.add(t)
  return v.size
}
function derive() {
  base = st.seed || base
  batches = [
    0, 9, 6, 12, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 10, 11, 14,
  ].map((p, i) => {
    let k = p < 6 ? 0 : p < 9 ? 1 : p < 12 ? 2 : 3,
      out = i < 4 || (i === 4 && st.made),
      stock = [
        180, 94, 148, 88, 216, 323, 248, 395, 316, 386, 155, 134, 186, 128, 167,
        138, 129, 161, 122,
      ][i],
      end = i < 4 ? [-2, -8, -11, -14][i] : i === 4 ? -1 : 0,
      cycle = i === 0 ? 306 : (k < 2 ? 225 : 365) + ((i * 13) % 102),
      start = end - cycle,
      g = i === 0 ? 186 : Math.floor(cycle * (0.61 + (i % 5) * 0.047)),
      grass = [
        [day(start + 1), day(start + 89)],
        [day(start + 90), day(start + g)],
      ],
      grain = [[day(start + g + 1), day(end - 1)]],
      dead = i % 3,
      transfer = (i % 4) * 2,
      entry = stock + dead + transfer,
      exit = out ? stock : 0,
      plan = i === 4 ? -1 : 4 + i * 2
    return {
      i,
      p,
      k,
      entry,
      exit,
      dead,
      transfer,
      stock: entry - dead - transfer - exit,
      qty: stock,
      cycle,
      grass,
      grain,
      g: days(grass),
      h: days(grain),
      start: day(start),
      end: day(end),
      plan: day(plan),
      date: i === 4 && out ? st.made.date : day(end + 1),
      wt: i === 4 && out ? st.made.weight : stock * [21, 24, 284, 310][k],
      id: "YZ26" + pad(i + 1),
      code: "TZ26" + pad(i + 1),
      vax: [
        [day(start + 4), "口蹄疫疫苗"],
        [day(start + 70), k < 2 ? "小反刍兽疫疫苗" : "牛结节性皮肤病疫苗"],
      ],
      live: [43, 48, 545, 610][k] + (i % 5) * 1.5,
      price: [1520, 1380, 15800, 17600][k],
      check: day(end - 1),
      cert: i === 4 && out ? st.made.cert : "DEMO-Q" + pad(i + 1),
      name: p === 7 ? owners[7] + "、" + owners[8] : owners[p],
      farm: farms[p],
      area: areas[k],
    }
  })
  // Appended batches keep stable indexes across roles. A customer may receive
  // just one keyed record from the server, leaving earlier private slots empty.
  const firstNewIndex = batches.length
  for (const [index, row] of Object.entries(st.flow?.herds || {})) {
    const i = Number(index)
    if (!Number.isSafeInteger(i) || i < firstNewIndex) continue
    const { p, k, start, entry, live, source, brand, proof, plan } = row
    const pasture = batches.find((b) => b && b.p === p)
    if (!pasture || !breeds[k] || !Number.isInteger(entry) || entry <= 0)
      continue
    const end = st.flow.deals?.[i]?.exitDate || now().slice(0, 10)
    batches[i] = {
      i,
      p,
      k,
      start,
      entry,
      live: live || null,
      source,
      brand,
      counted: row.counted,
      proof: String(proof || "").replace(" · 演示采集 · 耳标去重入场", " · 模拟过磅 · 耳标去重入场"),
      plan: plan || "",
      isRegistered: true,
      farm: pasture.farm,
      name: pasture.name,
      area: pasture.area,
      id: "YZ26" + pad(i + 1),
      code: "TZ26" + pad(i + 1),
      end,
      cycle: Math.max(0, (Date.parse(end) - Date.parse(start)) / 86400000),
      stock: entry,
      qty: entry,
      exit: 0,
      dead: 0,
      transfer: 0,
      grass: [],
      grain: [],
      vax: [],
      g: 0,
      h: 0,
      date: "",
      wt: null,
      price: null,
      check: "",
      cert: "",
    }
  }
  ensureFlow()
  products = batches.filter((b) => b.processed)
  routes = [
    [0, 1, 2, 3, 4, 5],
    [0, 3, 6, 7, 8, 9, 10, 11],
    [2, 4, 6, 10],
    [1, 5, 8, 11],
  ].flatMap((list, i) =>
    list.map((j, l) => {
      let b = batches[i],
        a = [0, 1, 2, 3, 4, 5][j >> 1] % 5,
        received = i + j === 0 ? st.received : b.date + " 19:30"
      return {
        b,
        i,
        j,
        a,
        qty:
          Math.floor(b.qty / list.length) + (l < b.qty % list.length ? 1 : 0),
        received,
        legs: [
          [company, deal(a), "05:00", "09:00", 1.1 + a * 0.1, 3.2 + i * 0.1],
          [
            deal(a),
            shop(j),
            "10:00",
            14 + Math.floor(j / 3) + ":00",
            1.4 + i * 0.1,
            3.1 + j * 0.06,
          ],
        ],
      }
    }),
  )
  appendTransfers()
  records = []
  for (let d = 29; d >= 0; d--)
    for (let [type, values] of [
      [0, [168, 279, 216, 386, 310, 451, 397]],
      [1, [74, 149, 101, 175, 126, 228, 183]],
    ]) {
      let count = values[6 - (d % 7)] - (d > 6 ? Math.floor(d * 1.6) : 0),
        pool = routes
          .filter(
            (t) => t.received && t.i < 4 && t.i !== 0 && t.b.date <= day(-d),
          )
          .concat(d === 0 ? routes.filter((t) => t.i === 0 && t.j > 0) : [])
      if (!pool.length) continue
      for (let u = 0; u < count; u++) {
        let t = pool[u % pool.length]
        records.push({
          i: t.i,
          j: type ? t.j : -1,
          time:
            day(-d) +
            " " +
            pad(d === 0 ? u % 12 : 20 + (u % 4)) +
            ":" +
            pad(u % 60),
        })
      }
    }
  records.push(...st.scans)
}
const alarm = (j) => st.events.find((e) => e.j === j && !e.done),
  lim = (j) => st.limits[j] || [0, 4],
  normal = (j) =>
    +(lim(j)[0] + (lim(j)[1] - lim(j)[0]) * (0.45 + (j % 5) * 0.05)).toFixed(1),
  temp = (j) => {
    let a = alarm(j)
    return a
      ? a.type === "超温"
        ? (lim(j)[1] + 2.3).toFixed(1) + "℃"
        : "—"
      : normal(j).toFixed(1) + "℃"
  },
  pending = () => st.events.filter((e) => !e.done),
  countScan = (i, j = -2) =>
    records.filter((a) => (i === -1 || a.i === i) && (j === -2 || a.j === j))
      .length
const byOwner = (p) =>
    batches.filter((b) => b.p === p || (p === 8 && b.p === 7)),
  has = (b, q) =>
    [b.id, b.code, b.farm, b.name, breed(b), b.area, b.brand || ""].some((s) =>
      s.toUpperCase().includes(q.trim().toUpperCase()),
    ) ||
    routes.some(
      (t) =>
        t.b === b &&
        [shop(t.j), deal(t.a), sid(t.j)].some((s) =>
          s.includes(q.trim().toUpperCase()),
        ),
    )
