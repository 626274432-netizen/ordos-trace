// Standalone, read-only roadshow player. Only query the public record for a
// specific retail label. No operator state, simulated scans or order writes.
;(() => {
  const examples = [
    ["TZ2601", "MD02", "阿尔巴斯山羊肉", "goat"],
    ["TZ2602", "MD04", "乌审黑牛肉", "black"],
    ["TZ2603", "MD03", "鄂尔多斯细毛羊肉", "ewe"],
    ["TZ2604", "MD02", "西门塔尔牛肉", "simmental"],
  ]
  const seconds = 4
  let steps = [], index = 0, elapsed = 0, playing = false, frame, lastTime, request
  const pick = $("#batch"), play = $("#play"), prev = $("#prev"), next = $("#next")
  const lane = $("#cold-route"), reduced = matchMedia("(prefers-reduced-motion: reduce)")
  lane.innerHTML = freightLane("replay")
  const nav = $("#stages"), spinner = $("#loading"), scene = $("#journey")
  $("#brand").innerHTML = logo + "鄂尔多斯 · 草原溯源"
  pick.innerHTML = examples.map(([code,,name]) =>
    `<option value="${code}">${name} · ${code}</option>`).join("")
  if (examples.some(([id]) => params.get("code") === id)) pick.value = params.get("code")
  prev.innerHTML = next.innerHTML = ic("right", 19)
  paths.pause = "M8 5v14M16 5v14"

  function makeSteps(b, t, name, photo) {
    const l = b.lot, n = l.n || b.tradeQty, count = fmt(n) + " " + unit(b)
    const weight = fmt(l.weight) + " kg", mass = fmt(+(n * (l.live ?? b.live)).toFixed(2)) + " kg"
    const destination = shop(t.j), city = cities[t.j >> 1], agent = deal(t.a)
    const transit = (k) => {
      const [from, to, start, end, min, max] = t.legs[k]
      return [["发出方",from],["接收方",to],["运输时段",start+" – "+end],
        ["温度范围",min.toFixed(1)+" ～ "+max.toFixed(1)+" ℃"]]
    }
    // After splitting, never present a whole-lot quantity as the store's receipt.
    return [
      { icon:"farm", stage:"牧场交付", picture:photo, place:b.area+" · "+b.farm,
        title:b.farm+"交付"+fmt(n)+unit(b)+kind(b), text:buy(b.p)+"按养殖批次核对出栏数量和活重，接收后送往屠宰企业。",
        titleRight:"活畜交接", date:b.end, code:b.id,
        fields:[["出栏数量",count],["整批活重",mass],["收购方",buy(b.p)],["接收方",company]] },
      { icon:"box", stage:"入厂赋码", picture:b.k===0 ? "scale-sheep" : b.k===2 ? "scale-cow" : "plant", place:"鄂尔多斯市 · 屠宰加工",
        title:"养殖批次关联外箱码", text:"核对入厂数量和检疫记录，加工后登记净重。外箱码把产品批次连回来源牧场。",
        titleRight:"加工与包装", date:l.date, code:b.code,
        fields:[["来源批次",b.id],["入厂数量",count],["整批净重",weight],["包装批号",l.pack]] },
      { icon:"truck", stage:"冷链出厂", picture:"plant", place:"鄂尔多斯市 · 出库",
        title:"冷鲜"+kind(b)+"肉从工厂出发", text:"第一段由屠宰企业发往"+agent+"。随货外箱码可核对包装批号、出库日期和运输温度。",
        titleRight:"第一段冷链", date:t.date || b.date, code:b.code, fields:transit(0) },
      { icon:"snow", stage:"经销配送", picture:"steppe", place:agent+" · "+city,
        title:"经销商接手，送往门店", text:agent+"接货后送往"+city+"门店。两段冷链分别记录温度，便于按批次追查交接责任。",
        titleRight:"第二段冷链", date:t.date || b.date, code:b.code, fields:transit(1) },
      { icon:"store", stage:"门店签收", picture:"retail", place:destination,
        title:"门店核对外箱并签收", text:"收货员核对包装批号和两段运输记录。签收完成后，这家门店才能为该批次生成顾客码。",
        titleRight:"门店验收", date:t.received.split(" ")[0], code:sid(t.j),
        fields:[["产品批次",b.code],["包装批号",l.pack],["签收门店",destination],["签收时间",t.received]] },
      { icon:"scan", stage:"顾客查验", picture:photo, place:"零售包装 · "+l.cut,
        title:"扫码找回"+b.farm, text:"包装上的顾客码关联销售门店与产品批次。顾客可查看产地、送检档案和这一路的冷链记录。",
        titleRight:"顾客溯源档案", code:b.code, date:sid(t.j), retail:true,
        fields:[["肉品",name],["来源牧场",b.farm],["包装批号",l.pack],["销售门店",destination]] },
    ]
  }

  function showStep(n) {
    index = n
    const step = steps[n]
    lane.dataset.segment = n < 2 ? "loading" : n > 3 ? "arrived" : "transit"
    const img = new Image()
    img.alt = ""
    img.src = "meadow/" + step.picture + ".jpg"
    $("#backdrop").replaceChildren(img)
    $("#index").textContent = pad(n+1) + " / " + pad(steps.length)
    $("#where").innerHTML = ic("pin",16) + esc(step.place)
    $("h1").textContent = step.title
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      $(".title").animate([{opacity:.7,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:350,easing:"ease-out"})
    $("#caption").textContent = step.text
    const [code, store] = examples[pick.selectedIndex]
    const path = "/ordos-trace/?code=" + code + (step.retail ? "&store="+store+"&use=retail" : "&use=lot") + "&preview=1"
    $("#slip").innerHTML =
      `<h2>${ic(step.icon,23)}${esc(step.titleRight)}</h2>
        <small>${esc(step.code)}　/　${esc(step.date)}</small>
        <dl>${step.fields.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <a href="${esc(path)}" target="_blank" rel="noopener">${step.retail ? "打开顾客扫码页" : "查看外箱核验页"} ${ic("arrow",16)}</a>`
    $("#slip a").addEventListener("click", pause)
    Array.from(nav.children).forEach((node, i) => {
      node.classList.toggle("done", i < n)
      if (i === n) node.setAttribute("aria-current", "step")
      else node.removeAttribute("aria-current")
    })
    prev.disabled = n === 0
    next.disabled = n === steps.length-1
  }

  function progress() {
    const total = seconds * steps.length
    const phase = reduced.matches ? index : elapsed / seconds
    // Cold-chain transport spans steps 3 and 4, before the store accepts.
    lane.style.setProperty("--travel", Math.min(100, Math.max(0, (phase-2)*50))+"%")
    $("#time").textContent = pad(Math.floor(elapsed)) + " / " + total + " 秒"
    $("#meter i").style.transform = "scaleX(" + elapsed/total + ")"
  }
  function controls() {
    const done = elapsed >= seconds * steps.length
    play.innerHTML = ic(playing ? "pause" : "play", 18) +
      (playing ? "暂停" : done ? "重新播放" : elapsed ? "继续播放" : "播放全程")
    scene.style.setProperty("--motion", playing ? "running" : "paused")
  }
  function pause() {
    playing = false
    cancelAnimationFrame(frame)
    controls()
  }
  function seek(n) {
    if (n < 0 || n >= steps.length) return
    elapsed = n * seconds
    pause()
    showStep(n)
    progress()
  }
  function tick(now) {
    if (!playing) return
    elapsed = Math.min(seconds*steps.length, elapsed + (now-lastTime)/1000)
    lastTime = now
    const n = Math.min(steps.length-1, Math.floor(elapsed/seconds))
    if (index !== n) showStep(n)
    progress()
    if (elapsed >= seconds*steps.length) pause()
    else frame = requestAnimationFrame(tick)
  }
  play.onclick = () => {
    if (playing) return pause()
    if (elapsed >= seconds*steps.length) seek(0)
    playing = true
    lastTime = performance.now()
    controls()
    frame = requestAnimationFrame(tick)
  }
  prev.onclick = () => seek(index-1)
  next.onclick = () => seek(index+1)
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause() })
  document.addEventListener("keydown", e => {
    if (scene.hidden || e.target === pick || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault()
      seek(index+(e.key === "ArrowRight" ? 1 : -1))
    }
  })

  async function loadBatch() {
    pause()
    scene.hidden = true
    spinner.hidden = false
    spinner.textContent = "正在读取批次记录…"
    request?.abort()
    const controller = request = new AbortController()
    const [id, shopId, name, picture] = examples[pick.selectedIndex]
    const query = new URLSearchParams({code:id, store:shopId, use:"retail", preview:"1"})
    try {
      const r = await fetch("/state?" + query, {cache:"no-store", signal:controller.signal})
      if (!r.ok) throw Error()
      const {state} = await r.json()
      if (request !== controller) return
      if (!state?.scanValid) {
        spinner.textContent = "该门店尚无有效签收记录，请选择其他批次。"
        return
      }
      st = state
      derive()
      const t = routes.find(t => t.b.code === id && sid(t.j) === shopId && t.received)
      if (!t || t.b.lot?.code !== id || t.legs.length !== 2) throw Error()
      const alert = $("#alert")
      const event = alarm(t.j)
      alert.hidden = !t.b.lot.hold && !event
      alert.textContent = t.b.lot.hold ? "该批次已暂停流通，以下为历史交接记录。" :
        event ? shop(t.j) + " 有未处理的" + event.type + "告警，以下为历史交接记录。" : ""
      steps = makeSteps(t.b,t,name,picture)
      nav.innerHTML = steps.map(step => `<button><span>${ic(step.icon,21)}</span>${step.stage}</button>`).join("")
      Array.from(nav.children).forEach((node,n)=>node.onclick=()=>seek(n))
      seek(0)
      spinner.hidden = true
      scene.hidden = false
      history.replaceState(null,"","?code="+id)
      for (const file of new Set(steps.map(s=>s.picture))) new Image().src = "meadow/" + file + ".jpg"
    } catch {
      if (request !== controller) return
      spinner.innerHTML = '暂时无法读取批次记录。<button>重新加载</button>'
      spinner.querySelector("button").onclick = loadBatch
    }
  }
  pick.onchange = loadBatch
  loadBatch()
})()
