// Product identity is shared by the actual QR page and the in-app preview.
const consumerPage = (() => {
  const portraits = ["goat", "ewe", "black", "simmental"]
  const productNames = ["阿尔巴斯山羊肉", "鄂尔多斯细毛羊肉", "乌审黑牛肉", "西门塔尔牛肉"]
  function productName(b) {
    const registered = b.brand?.trim()
    if (!registered || registered === breeds[b.k] || registered === productNames[b.k] || (b.k === 0 && registered === "阿尔巴斯"))
      return productNames[b.k]
    const meatName = kind(b) + "肉"
    if (registered.endsWith(meatName)) return registered
    return registered + (registered.endsWith(kind(b)) ? "肉" : meatName)
  }
  function photo(k) {
    const d = overlay(
      breeds[k],
      `<img alt="${breeds[k]}" src="/ordos-trace/app/meadow/${portraits[k]}.jpg">`,
    )
    d.classList.add("tr-photo-dialog")
  }
  const topics = ["牧场档案", "机构鉴定", "全程记录", "风物图册"]
  const selector = [
    ".cp-farm",
    ".cp-lab",
    ".cp-travel",
    ".cp-cover",
    ".cp-origin",
  ]
  const collection = [
    {
      photo: "dunes",
      name: "响沙湾",
      subject: "沙海",
      title: "沙丘也会唱歌",
      desc: "在达拉特旗，库布其沙漠向东铺开。顺着沙坡滑下，有时能听见沙粒发出低沉的轰鸣。响沙湾的名字，就藏在这阵声音里。",
      alt: "沙脊上驼队的长影",
      source: "鄂尔多斯市人民政府",
      url: "https://www.ordos.gov.cn/xw_127672/qqdt/202605/t20260521_3898340.html",
    },
    {
      photo: "hall",
      name: "成吉思汗陵",
      subject: "建筑",
      title: "草原上的宫帐",
      desc: "在伊金霍洛旗，远处的圆顶从草地上浮现。沿着屋檐看过去，能认出蒙古族宫帐的轮廓。夕阳落在金顶上，草原的颜色也慢慢变深。",
      alt: "草原上的金色圆顶建筑",
      source: "国家民族事务委员会",
      url: "https://www.neac.gov.cn/seac/c103391/202311/1168924.shtml",
    },
    {
      photo: "wedding",
      name: "鄂尔多斯婚礼",
      subject: "礼俗",
      title: "把祝福唱给新人",
      desc: "从哈达订亲，到母亲祝福、新娘敬茶，鄂尔多斯婚礼把两个家庭的相聚，写进了一道道礼俗里。歌声响起，亲友也成了这场婚礼的主角。",
      alt: "身着红色礼服、佩戴珠饰的蒙古族新娘",
      source: "中国非物质文化遗产网",
      url: "https://www.ihchina.cn/project_details/15028/",
    },
    {
      photo: "song",
      name: "鄂尔多斯民歌",
      subject: "乡音",
      title: "风里有长调，也有短调",
      desc: "草原上的长调，常把一个音唱得很远，放牧时也能轻轻哼起。短调的节奏明快，几句就能唱出一段故事。两种歌声，都能在鄂尔多斯听到。",
      alt: "夕阳下放声歌唱的草原歌手",
      source: "鄂尔多斯统一战线",
      url: "https://ordostzb.gov.cn/rdxw/202410/t20241012_3666219.html",
    },
  ]
  function cards() {
    return `<div class="cp-cards">${collection
      .map(
        (
          c,
          n,
        ) => `<button class="cp-postcard cp-${c.photo}" type="button" aria-label="查看${c.name}图文" aria-haspopup="dialog" onclick="consumerPage.gallery(${n})">
      <img src="/ordos-trace/app/meadow/${c.photo}-small.jpg" loading="lazy" decoding="async" alt="">
      <span class="cp-caption"><small>${c.subject}</small><b>${c.name}</b></span>${ic("right", 16)}
    </button>`,
      )
      .join("")}</div>`
  }
  function gallery(index) {
    const d = overlay(
      "鄂尔多斯风物志",
      `<div class="cp-gallery-slide" aria-live="polite" aria-atomic="true"></div>
      <div class="cp-turn"><button type="button" aria-label="上一张">${ic("right", 16)}上一张</button><span></span><button type="button" aria-label="下一张">下一张${ic("right", 16)}</button></div>`,
    )
    d.classList.add("cp-gallery")
    const stage = d.querySelector(".cp-gallery-slide")
    function display(delta) {
      index = (index + delta + collection.length) % collection.length
      const c = collection[index]
      stage.innerHTML = `<figure><img src="/ordos-trace/app/meadow/${c.photo}.jpg" alt="${c.alt}"></figure>
        <div class="cp-essay"><small>${c.subject}　/　${c.name}</small><h2>${c.title}</h2><p>${c.desc}</p><a href="${c.url}" target="_blank" rel="noreferrer">资料来源　${c.source} ↗</a></div>`
      d.querySelector(".cp-turn span").textContent = `0${index + 1}　/　04`
      d.scrollTop = 0
    }
    display(0)
    d.querySelectorAll(".cp-turn button").forEach(
      (btn, i) => (btn.onclick = () => display(i ? 1 : -1)),
    )
    d.onkeydown = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault()
        display(e.key === "ArrowLeft" ? -1 : 1)
      }
    }
    let start
    stage.ontouchstart = (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null
    }
    stage.ontouchcancel = () => (start = null)
    stage.ontouchend = (e) => {
      if (!start || e.touches.length) return
      const dx = e.changedTouches[0].clientX - start.clientX
      const dy = e.changedTouches[0].clientY - start.clientY
      start = null
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
        display(dx < 0 ? 1 : -1)
    }
  }
  function journey(button) {
    const section = button.closest(".cp-story")
    const record = section.querySelector(".cp-itinerary")
    if (!record) return
    const d = overlay(
      "从牧场到餐桌",
      `<div class="cp-flow-body">${record.innerHTML}</div>`,
    )
    d.classList.add("cp-journey-dialog")
    d.dataset.identity = record.dataset.identity
    d.dataset.revision = String(rev)
  }
  function syncJourney(container) {
    window.TraceQA?.sync(container)
    const d = document.querySelector(".cp-journey-dialog[open]")
    if (!d) return
    const record = container?.querySelector(".cp-itinerary")
    if (!record || record.dataset.identity !== d.dataset.identity)
      return d.close()
    if (d.dataset.revision === String(rev)) return
    const body = d.querySelector(".cp-flow-body")
    const isOpen = body.querySelector("details")?.open
    const y = d.scrollTop
    const focused = document.activeElement
    const restore =
      body.contains(focused) &&
      (focused.matches("summary") ? "summary" : "button")
    body.replaceChildren(record.content.cloneNode(true))
    if (isOpen && body.querySelector("details"))
      body.querySelector("details").open = true
    if (restore) body.querySelector(restore)?.focus({ preventScroll: true })
    d.scrollTop = y
    d.dataset.revision = String(rev)
  }
  function jump(button, n) {
    if (n === 2) return journey(button)
    const el = button
      .closest(".cp-story")
      .querySelector(n < 0 ? ".cp-cover" : selector[n])
    if (!el) return
    if (n === 3)
      el.querySelector(".storyMap")?.dispatchEvent(new CustomEvent("toorigin"))
    const reduce = window.matchMedia("(prefers-reduced-motion:reduce)").matches
    el.scrollIntoView({
      block: "start",
      behavior: reduce ? "instant" : "smooth",
    })
    if (!reduce)
      el.animate(
        [
          { boxShadow: "0 0 0 0 #c38435aa" },
          { boxShadow: "0 0 0 4px #c3843588" },
          { boxShadow: "0 0 0 8px #c3843500" },
        ],
        { duration: 1000, delay: 380 },
      )
  }
  function icon(k) {
    const path = [
      '<path fill="#ffeed6" d="M18 48V30Q40 6 62 30V48Z"/><path d="M18 30H62M18 34H62M23 46V34M56 46V34M36 48V37H44V48M32 19Q40 13 48 19M40 16V5L51 8L40 11"/>',
      '<g transform="rotate(12 40 29)"><path fill="#ffeed6" d="M21 11H53V46H21Z"/><path d="M27 20H46M27 25H39M27 30H33M27 40H35"/><circle cx="50" cy="36" r="11" fill="#faeed8"/><path d="M45 36L49 40L56 32M58 44L66 51" stroke-width="3"/></g>',
      '<path fill="#ffeed6" d="M9 18H47V42H9ZM47 25H58L68 35V42H47Z"/><path d="M52 27V34H66M14 38H43M28 21V34M22 25L34 31M22 31L34 25"/><circle cx="20" cy="44" r="5" fill="#ffeed6"/><circle cx="57" cy="44" r="5" fill="#ffeed6"/>',
      '<rect x="17" y="14" width="46" height="31" rx="4" fill="#ffeed6"/><circle cx="49" cy="23" r="5" fill="#f2be62"/><path d="M17 37L31 25 46 39M39 34L46 30 63 40M17 40H63M11 22V45Q11 50 16 50H55"/>',
    ]
    return `<svg viewBox="0 0 80 58" aria-hidden="true">
      <circle cx="40" cy="29" r="23" fill="#fae1ae"/>
      <path d="M1 40Q41 29 79 40L41 45Z" fill="#c2d9bb"/>
      <path d="M3 46H76M12 49H35M47 49H70" stroke="#b47f39"/>
      <g fill="none" stroke="#155146" stroke-width="2" stroke-linejoin="round">${path[k]}</g>
    </svg>`
  }

  const label = (n, t, extra = "") =>
    `<div class="cp-label"><h2><i>${n}</i>${t}</h2>${extra}</div>`
  const comparisonSample = (b) => LotAssessment.resolve(b)
  const labSection = (a, mode) => {
    const sensory = mode === "sensory"
    return a.rows.slice(sensory ? 2 : 0, sensory ? 4 : 2).map(([name, x, y, max, unit]) =>
      `<div class="cp-measure"><div>${name}<small>${unit}</small></div><div class="cp-pairBars">${[x,y].map((value,n) =>
        `<div aria-label="${n ? a.control : a.name} ${name} ${value.toFixed(1)} ${unit}"><i style="width:${100*value/max}%"></i><b>${value.toFixed(1)}</b></div>`
      ).join("")}</div></div>`).join("")
  }
  function switchMeasures(button, i) {
    const card=button.closest(".cp-lab"), b=batches[i], a=comparisonSample(b)
    if (!a || !card) return
    card.querySelectorAll("[data-measure]").forEach(x=>x.setAttribute("aria-pressed",String(x===button)))
    card.querySelector(".cp-readings").innerHTML=labSection(a,button.dataset.measure)
  }
  function lab(b, detail = false) {
    const lot=b.lot || {}, a=comparisonSample(b)
    const labName=esc(lot.lab || "尚未关联检测机构")
    const receipt=esc(lot.report || "待关联")
    const cut=esc(lot.cut || "部位待登记")
    const title=lot.lab && lot.report ? "已登记送检，暂无可匹配的鉴定报告。" : "本批次暂未关联检测报告。"
    if(!detail) return `<section class="cp-sheet cp-lab">
      ${label("02", "机构鉴定", tag(a ? "虚拟报告" : "待补充","gold"))}
      ${a ? `<div class="cp-assay-tabs"><b>${cut} · 品质对比</b><div role="group" aria-label="对比指标">
           <button type="button" data-measure="food" aria-pressed="true" onclick="consumerPage.switchMeasures(this,${b.i})">营养</button>
           <button type="button" data-measure="sensory" aria-pressed="false" onclick="consumerPage.switchMeasures(this,${b.i})">口感</button>
         </div></div>
         <div class="cp-pair"><span>${a.name}</span><span>${a.control}</span></div>
         <div class="cp-readings" aria-live="polite">${labSection(a,"food")}</div>` :
        `<div class="cp-line"><span>样品</span><b>${breeds[b.k]} · ${cut}</b></div><p>${title}</p>`}
      <div class="cp-ref">${ic("doc",17)}<div>${labName}<small>${a ? a.id + "　/　" : ""}${receipt}</small></div></div>
      ${btn((a ? "查看鉴定报告与方法" : "查看送检详情") + ic("right",15),"consumerPage.report("+b.i+")","cp-open")}</section>`
    if(!a) return `<div class="cp-proof"><div class="cp-mark">${logo}<div><b>${labName}</b><small>送检登记 · ${receipt}</small></div></div>
      <h2>送检样品登记</h2><p>${breeds[b.k]}　/　${cut}　/　${b.code}</p>
      <h3>鉴定进度</h3><p>${title}缺少本批次与同部位对照样品的有效记录，无法比较营养与口感。</p>
      <p class="cp-notice">送检编号用于追踪样品，不能代替检测结论。</p></div>`
    const delta=([metric,x,y],unit)=>{
      const n=Math.round((x-y)*10)
      return metric+(n ? (n>0?"高":"低")+" "+(Math.abs(n)/10).toFixed(1)+" "+unit : "相同")
    }
    return `<div class="cp-proof ac-paper">
      <div class="ac-cover" data-k="${b.k}" style="--portrait:url('${tradeImage(b)}')">
        <span>同部位对照　/　虚拟报告</span>
        <h2>${a.name}</h2><b>${cut} · ${b.code}</b>
      </div>
      ${lot.hold ? '<p class="ac-warning">这批产品已暂停销售，请联系门店核查。</p>' : ""}
      <div class="ac-signature">${ic("doc",21)}<div><strong>${labName}</strong><small><span>鉴定 ${a.id}</span> <span>送检 ${receipt}</span></small></div></div>
      <div class="ac-findings"><b>样品对比 · 模拟结果</b><p>与同部位${a.control}样品相比，每 100 克${a.name}样品的${delta(a.rows[0],"克")}，${delta(a.rows[1],"克")}。口感盲评中，${delta(a.rows[2],"分")}。</p></div>
      <table class="ac-table"><caption>营养成分与口感盲评</caption>
        <thead><tr><th scope="col">项目</th><th scope="col">${a.name}</th><th scope="col">${a.control}</th></tr></thead>
        <tbody>${a.rows.map(([name,x,y,max,unit])=>`<tr><th scope="row">${name}<small>${unit}</small></th><td>${x.toFixed(1)}</td><td>${y.toFixed(1)}</td></tr>`).join("")}</tbody>
      </table>
      <details class="ac-detail"><summary>样品与鉴定方法 ${ic("down",16)}</summary>
        <div>${kv("品种登记",breeds[b.k])}${kv("本批样品",a.sample+" · "+cut)}${kv("对照样品",a.reference+" · "+cut)}${kv("取样日期",esc(a.sampled))}${kv("报告日期",esc(a.date))}
        <p>模拟对照方案选用月龄相近、冷藏时长一致的两份${cut}样品。营养成分按每 100 克可食部分列示。口感盲评将两份样品统一切块、烹饪、随机编号，分别按 10 分制记录嫩度和肉香浓度。肉香浓度只描述香气强弱。</p></div>
      </details>
      <details class="ac-detail"><summary>核对养殖、送检与包装编号 ${ic("down",16)}</summary><div>
        ${kv("养殖批次",esc(b.id))}${kv("送检档案",receipt)}${kv("产品批次",esc(b.code))}${kv("包装批号",esc(a.pack))}
      </div></details>
      <p class="cp-notice">本报告使用虚拟机构和模拟数据，未开展实际检测或盲评。样品差异不能证明品种身份、品牌授权或整批产品的品质。</p>
    </div>`
  }


  function overlay(title, body) {
    const d = document.createElement("dialog")
    d.className = "cp-dialog"
    d.setAttribute("aria-label", title)
    d.innerHTML = `<div class="cp-title">${title}<button type="button" class="x" aria-label="关闭" onclick="this.closest('dialog').close()">${ic("close")}</button></div>${body}`
    document.body.append(d)
    d.onclose = () => d.remove()
    d.onclick = (e) => {
      if (e.target !== d) return
      const r = d.getBoundingClientRect()
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        d.close()
    }
    d.showModal()
    return d
  }
  function report(i) {
    const b=batches[i]
    if (!b?.lot || !b.processed) return
    const d=overlay(comparisonSample(b) ? "机构鉴定报告" : "检测档案", lab(b, true))
    d.classList.add("ac-dialog")
    d.dataset.assay = String(i)
    d.assayState = JSON.stringify([b.k,b.code,b.lot])
  }
  function syncReport() {
    const d=document.querySelector(".ac-dialog[open]")
    if(!d) return
    const b=batches[+d.dataset.assay]
    if(!b?.lot || !b.processed || (publicOnly && (!validScanParams || st.scanValid===false || params.get("code")!==b.code))) return d.close()
    const next=JSON.stringify([b.k,b.code,b.lot])
    if(d.assayState===next) return
    // A new hold or a changed document invalidates an already open report.
    d.close()
    report(b.i)
  }
  function evidence(i) {
    const b = batches[i],
      l = b.lot,
      assay = comparisonSample(b)
    overlay(
      "品牌来源与凭证",
      `<div class="cp-proof">
      <div class="cp-mark">${logo}<div><b>${breed(b)}</b><small>鄂尔多斯市 · ${b.area}</small></div></div>
      <h3>先核对牧场和批次</h3>
      <p>${b.farm} 登记的养殖批次为 ${b.id}，出栏后关联产品批次 ${b.code}。请对照标签上的品种、产地和批号。</p>
      ${kv("牧户登记品牌", b.brand ? esc(b.brand) : "未登记")}${kv("包装批号", esc(l.pack || "待登记"))}${kv("送检档案", esc(l.report || "待关联"))}
      ${assay ? kv("同部位品质鉴定",btn(assay.id+" "+ic("right",14), "consumerPage.report("+i+")","link")) : ""}
      ${kv("品牌授权凭证", "未接入")}${kv("品种鉴定原件", "未接入")}
      <p class="cp-notice">营养检测和口感盲评只能比较送检样品。确认品牌授权和品种身份，还需要可向签发机构核验、且与本批次对应的凭证。</p>
      <button class="cp-btn" onclick="this.closest('dialog').close();consumerPage.verify(${i})">核对手里的包装</button>
    </div>`,
    )
  }
  function verify(i) {
    const b = batches[i],
      lot = b.lot || {}
    const d = overlay(
      "核对包装",
      `<form class="cp-proof"><h2>看看包装上的批号</h2>
      <p>输入实物标签上的产品批次${lot.pack ? "或包装批号" : ""}，与扫码档案比对。</p>
      <input aria-label="包装上的批号" type="text" required maxlength="48" placeholder="请输入批号" autocomplete="off" autocapitalize="characters">
      <button type="submit" class="cp-btn">${ic("scan")}核对批号</button>
      <div class="cp-result" aria-live="polite"></div>
      <p class="cp-notice">一批一码，同批产品共用二维码。批号相符只能说明记录一致，不能单独证明真伪。</p>
      <button type="button" class="cp-open" onclick="consumerPage.feedback(${i})">有疑问，反馈异常 ${ic("right", 14)}</button>
      </form>`,
    )
    const form = d.querySelector("form")
    form.onsubmit = (e) => {
      e.preventDefault()
      const value = form.querySelector("input").value.trim().toUpperCase()
      const target = d.querySelector(".cp-result")
      const liveProduct = products.find((product) => product.i === i)
      if (!liveProduct || liveProduct.lot?.pack !== lot.pack) {
        target.dataset.warn = "yes"
        target.textContent = "档案已变更，请重新扫码。"
        return
      }
      const match =
        value && [b.code, lot.pack].some((x) => x && x.toUpperCase() === value)
      const paused = !!liveProduct.lot?.hold
      target.dataset.warn = !match || paused ? "yes" : "no"
      target.textContent = paused
        ? "该批次已暂停销售，请联系销售方核查。"
        : match
          ? "批号与本档案一致，请再核对品种、产地和日期。"
          : "批号不一致，请保留包装及购物凭证，联系销售方核查。"
    }
    form.oninput = () => {
      d.querySelector(".cp-result").textContent = ""
    }
  }
  function feedback(i) {
    const b = batches[i]
    const d = overlay(
      "反馈异常",
      `<form class="cp-proof">
      <p>${b.code}　·　${breed(b)}</p>
      <label>遇到了什么问题？<select name="issue" required>${["包装批号不一致", "品种或产地不符", "标签破损", "冷链记录异常", "其他疑问"].map((s) => `<option>${s}</option>`).join("")}</select></label>
      <p class="cp-notice">仅模拟登记，记录保存在此浏览器当前会话，不会发送给商家。请保留包装和购物凭证。</p>
      <button type="submit" class="cp-btn">模拟登记</button>
      </form>`,
    )
    const form = d.querySelector("form")
    form.onsubmit = (e) => {
      e.preventDefault()
      const issue = form.issue.value,
        id = "FB-" + b.code + "-" + String(Date.now()).slice(-6)
      try {
        sessionStorage.setItem(
          id,
          JSON.stringify({ code: b.code, issue, date: now() }),
        )
      } catch {
        form.querySelector(".cp-notice").textContent =
          "当前浏览器不允许本地存储，未能保存。"
        return
      }
      form.innerHTML = `<h2>已在本机记录</h2><p>${issue}　·　${id}</p><p class="cp-notice">本记录未发送给商家。实际问题请直接联系销售方处理。</p><button type="button" class="cp-btn" onclick="this.closest('dialog').close()">完成</button>`
    }
  }
  // Only batch-level weights are shared with the customer, never individual tags.
  function weightHistory(i, start, exit) {
    const rows = (st.flow?.logs || [])
      .filter(
        (l) =>
          l.i === i &&
          l.type === "称重" &&
          Number.isFinite(l.live) &&
          l.live > 0 &&
          l.date >= start &&
          l.date <= exit,
      )
      .sort((a, b) => b.date.localeCompare(a.date))
    if (!rows.length) return ""
    const last = rows[0]
    const source = (x) =>
      ({
        demo: "模拟过磅",
        device: "通道采集",
        csv: "磅单导入",
        manual: "牧户登记",
      })[x.source] || "牧户登记"
    return `<details class="cp-scales"><summary>出栏前批次均重 <strong>${last.live} kg</strong> · ${source(last)}</summary>
    ${rows.map((x) => `<div><span>${esc(x.date)} · ${source(x)}</span><b>${x.live} kg${x.count ? " · " + Number(x.count) + unit(batches[i]) : ""}</b></div>`).join("")}
    <p>按养殖批次统计活重，包装净重以标签为准。</p></details>`
  }
  function publicVaccinations(b, exit) {
    return (b.vax || [])
      .concat(
        (st.flow?.logs || [])
          .filter(
            (x) =>
              x.i === b.i &&
              x.type === "防疫" &&
              x.date <= exit &&
              !(b.vax || []).some((y) => y[0] === x.date && y[1] === x.text),
          )
          .map((x) => [x.date, "已登记防疫记录"]),
      )
      .sort((a, z) => a[0].localeCompare(z[0]))
  }
  function ask(button, i, j) {
    window.TraceQA.open(button, i, j, overlay, comparisonSample, publicVaccinations)
  }
  function story(i, j) {
    if (!(j >= 0) || !canScan(i, j)) return lotCheck.unavailable()
    const b = batches[i],
      lot = b.lot || {},
      t = routes.find((r) => r.i === i && r.j === j),
      recorded = !!t.legs.length,
      cold = recorded && t.legs.every((l) => l[4] >= 0 && l[5] <= 4),
      coldStatus = !recorded ? "暂无运输温度" : cold ? "运输合格" : "运输异常",
      count = countScan(i, j),
      warning = lot.hold || (recorded && !cold) || (alarm(j)),
      stamp = lot.hold
        ? "暂停销售，请联系销售方核查"
        : alarm(j)
          ? "门店冷链有" + esc(alarm(j).type) + "告警"
          : recorded && !cold
            ? "运输温度异常"
            : "已查到批次档案",
      flow = st.flow || {},
      exit = flow.deals?.[i]?.exitDate || b.end,
      added = b.isRegistered || i >= 19,
      grazing = b.g + b.h > 0,
      vaccinations = publicVaccinations(b, exit),
      cut = lot.cut ? esc(lot.cut) : "鲜肉",
      pack = lot.pack ? esc(lot.pack) : "",
      cert = b.processed && b.check,
      origin = esc(b.area),
      farm = esc(b.farm),
      animal = esc(breeds[b.k]),
      name = productName(b),
      brand = b.brand ? esc(b.brand) + "（牧户填报）" : "未登记",
      type = added && b.source ? " · " + esc(b.source) : ""
    const destination = cities[j >> 1] + " " + sid(j)
    const steps = [
      ["farm", "入场养殖", b.start, `${origin} · ${farm}　${esc(b.id)}${type}`],
      [
        "leaf",
        grazing ? "放牧与谷饲" : "养殖记录",
        b.cycle + " 天",
        grazing
          ? `放牧 ${b.g} 天 · 谷饲 ${b.h} 天${b.cycle > b.g + b.h ? `<br>其余 ${b.cycle - b.g - b.h} 天未登记饲养方式` : ""}`
          : "暂未登记放牧和谷饲时段",
      ],
      [
        "doc",
        "防疫与检疫",
        b.check || "待登记",
        `${vaccinations.map(([d, s]) => esc(d) + "　" + esc(s)).join("<br>") || "暂无防疫记录"}<br>${cert ? "产地检疫合格　" + btn("查看证明", "proof(" + i + ",true)", "link", "doc") : "暂无检疫记录"}`,
      ],
      [
        "truck",
        "出栏收购",
        exit,
        `${buy(b.p)} · ${esc(lot.n || b.sold || b.qty)} ${unit(b)}`,
      ],
      [
        "box",
        "屠宰与包装",
        lot.date || b.date,
        `${company}<br>${esc(b.code)} · ${cut}${pack ? "<br>包装批号 " + pack : ""}`,
      ],
      [
        "snow",
        "冷链运输",
        coldStatus,
        `屠宰企业 → ${deal(t.a)} → 销售端`,
      ],
      ["store", "门店签收", t.received, shop(j) + " · " + sid(j)],
    ]
    return `<article class="story cp-story">
      ${warning ? `<div class="tr-warning" role="alert">${ic("bell", 18)}${stamp}</div>` : ""}
      <div class="cp-cover" data-key="${esc(JSON.stringify([b.code, b.p, b.k, b.start, b.g, exit, b.farm, b.area, cut, name]))}">
        <header class="tr-portrait tr-${portraits[b.k]}">
          <button class="tr-art" type="button" aria-label="放大查看${animal}" onclick="consumerPage.photo(${b.k})"><img alt="${animal}" fetchpriority="high" src="/ordos-trace/app/meadow/${portraits[b.k]}.jpg"></button>
          <div class="tr-brand">${logo}<span>鄂尔多斯 · 草原溯源</span><span class="tr-batch">${esc(b.code)}</span></div>
          <div class="tr-id">
            <h1 class="tr-greeting${warning ? " tr-alert" : name.length > 8 ? " tr-long" : ""}"><span class="tr-code"><i></i>${warning ? "请先核对本批次异常提醒" : "感谢您选购"}</span><span class="tr-product">${warning ? animal : esc(name) + "。"}</span></h1>
            <p class="tr-origin">来自鄂尔多斯市${origin}，<br>以下为您展示本批次的溯源档案。</p>
            <div class="tr-cut">${meat(b)}　·　${cut}</div>
          </div>
          <button class="tr-enlarge" onclick="consumerPage.photo(${b.k})" aria-label="放大品种照片">${ic("full", 14)}</button>
        </header>
        <div class="storyMap" data-area="${origin}" data-owner="${b.p}" data-farm="${farm}"><div class="tr-boot">正在定位${origin} · ${farm}</div></div>
      </div>
      <div class="cp-body">
        <section class="cp-pass ${warning ? "cp-warn" : ""}" aria-label="批次查验">
          <div class="cp-status"><div><b><i>${ic(warning ? "bell" : "scan", 16)}</i>${stamp}</b><span>顾客码 ${sid(j)}　/　${esc(b.code)}</span></div>${btn("核对包装", "consumerPage.verify(" + i + ")", "cp-btn")}</div>
          <div class="cp-track"><span>${ic("doc", 16)}${cert ? "检疫合格" : "待检疫"}</span><span>${ic("snow", 16)}${coldStatus}</span><span>${ic("scan", 16)}查验 ${fmt(count)} 次</span></div>
          <p>全程记录内可查门店冷链。仅凭扫码无法判定真伪。</p>
        </section>
        ${window.TraceQA?.entry(i, j, warning) || ""}
        <div class="cp-topics" role="group" aria-label="快速查看">${topics.map((name, k) => btn(icon(k) + name, "consumerPage.jump(this," + (k === 3 ? 4 : k) + ")", "cp-go")).join("")}</div>
        <div class="cp-grid">
            <section class="cp-sheet cp-farm">
              ${label("01", farm, btn("看产地" + ic("map", 15), "consumerPage.jump(this,3)", "link"))}
              <p>养殖批次 ${esc(b.id)}${type}</p>
              ${added ? "<p>品牌　" + brand + "</p>" : ""}
              <div class="cp-counts">${(grazing ? ["草场放牧", "谷饲", "养殖周期"] : ["入场数量", "本次出栏", "养殖周期"]).map((name, k) => `<div>${ic((grazing?["leaf","farm","time"]:["farm","truck","time"])[k],17)}<b>${esc((grazing ? [b.g, b.h, b.cycle] : [b.entry, b.sold || lot.n, b.cycle])[k])}<small> ${k === 2 || grazing ? "天" : unit(b)}</small></b>${name}</div>`).join("")}</div>
              ${grazing ? `<div class="cp-ratio" aria-label="放牧与谷饲天数占比"><i style="width:${(100 * b.g) / (b.g + b.h)}%"></i></div>` : ""}
              <div class="cp-dates"><span>入场 <time>${esc(b.start)}</time></span><span>出栏 <time>${esc(exit)}</time></span></div>
              ${weightHistory(i, b.start, exit)}
              ${btn("品牌来源与凭证" + ic("right", 15), "consumerPage.evidence(" + i + ")", "cp-open")}
            </section>
            ${lab(b)}
          <section class="cp-sheet cp-travel">${label("03", "从牧场到餐桌", tag(steps.length + " 项记录"))}
            <div class="cp-brief">
             <div class="cp-waypoints">${[
               ["farm", "养殖"],
               ["box", "加工"],
               ["truck", "冷链"],
               ["store", "签收"],
             ]
               .map(
                 ([icon, text]) =>
                   `<div><i>${ic(icon, 18)}</i>${text}</div>`,
               )
               .join("")}</div>
             <div class="cp-endpoints"><div><small>养殖地</small><b>${farm}</b></div><span>${ic("arrow", 16)}</span><div><small>签收门店</small><b>${esc(destination)}</b></div></div>
             ${recorded ? `<div class="cp-transit">${t.legs.map((leg,k)=>`<div><span>${k?"到店配送":"出厂运输"}</span><b>${leg[4].toFixed(1)}～${leg[5].toFixed(1)}℃</b></div>`).join("")}</div>` : ""}
             <p class="cp-cold-line ${(alarm(j)) || (recorded && !cold) ? "cp-attention" : ""}">${ic("snow", 15)}${coldStatus}　·　门店${alarm(j) ? esc(alarm(j).type) + "告警" : " " + temp(j)}</p>
            </div>
            <button class="cp-open" type="button" aria-haspopup="dialog" onclick="consumerPage.journey(this)">查看完整记录 ${ic("right", 15)}</button>
            <template class="cp-itinerary" data-identity="${i}-${j}">
              <div class="cp-history-head"><div>${animal} · ${cut}<small>${esc(b.code)}　/　${sid(j)}</small></div>${tag(steps.length + " 项记录")}</div>
              ${warning ? `<p class="cp-notice cp-attention">${stamp}</p>` : ""}
              <div class="cp-steps">${steps.map(([name, title, date, content]) => `<div><i>${ic(name, 17)}</i><div><div class="cp-line"><b>${title}</b><small>${esc(date)}</small></div><p>${content}</p>${name === "snow" && recorded ? `<details class="cp-tleg"><summary>查看两段运输温度</summary>${t.legs.map(([s, e, start, end, lo, hi]) => `<p><b>${esc(s)} → ${esc(e)}</b><br>${i >= 4 ? "模拟班次 " : ""}${esc(start)} – ${esc(end)}　${lo.toFixed(1)}～${hi.toFixed(1)} ℃</p>`).join("")}</details>` : ""}</div></div>`).join("")}</div>
              ${coldPanel(j, true, t.received)}
            </template>
          </section>
        </div>
        <section class="cp-sheet cp-origin">${label("04", "遇见鄂尔多斯", "")}
          <p>${grazing ? `这批${kind(b)}在${origin}的${farm}放牧了 ${b.g} 天。` : `这批${kind(b)}来自鄂尔多斯${origin}的${farm}。`}</p>
          ${cards()}
        </section>
        <div class="cp-foot"><h3>${warning ? "本批次有异常，请联系销售方核查" : "来自" + origin + "，愿您吃得安心"}</h3><p>本码已被查验 ${fmt(count)} 次　·　虚拟数据</p>${btn("反馈异常" + ic("right", 13), "consumerPage.feedback(" + i + ")", "link")}${btn("回到顶部" + ic("down", 13).replace("<svg ", '<svg style="transform:rotate(180deg)" '), "consumerPage.jump(this,-1)", "link")}</div>
      </div></article>`
  }
  return {
    ask,
    productName,
    switchMeasures,
    syncReport,
    photo,
    story,
    verify,
    feedback,
    report,
    evidence,
    jump,
    gallery,
    journey,
    syncJourney,
  }
})()

