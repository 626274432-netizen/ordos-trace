// Local video preview. A site may register one trusted adapter as described in VIDEO.md.
;(() => {
  const changes = new EventTarget()
  let adapter
  window.livestockVideo = Object.freeze({
    register(service) {
      if (
        typeof service?.count !== "function" ||
        typeof service.name !== "string" ||
        !service.name.trim()
      )
        throw new TypeError("视频服务需要名称和 count 方法")
      const current = { name: service.name.trim().slice(0, 32), count: service.count.bind(service) }
      adapter = current
      changes.dispatchEvent(new Event("change"))
      return () => {
        if (adapter !== current) return
        adapter = null
        changes.dispatchEvent(new Event("change"))
      }
    },
  })

  const cameraIcon =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg>'
  const stopStream = (stream) => stream?.getTracks().forEach((track) => track.stop())
  const validCount = (n) => Number.isInteger(n) && n >= 1 && n <= 99999
  window.openCounter = function (initialSpecies) {
    if (publicOnly || document.querySelector("#sheepCounter[open]")) return
    const openedBy = owner
    const box = document.createElement("dialog")
    box.id = "sheepCounter"
    box.setAttribute("aria-labelledby", "videoHeading")
    box.innerHTML = `<div class="popHead between">
      <h3 id="videoHeading">${cameraIcon}视频接入</h3>
      <button class="x" data-act="close" aria-label="关闭视频">${ic("close")}</button>
    </div>
    <div class="port-body">
      <div class="port-status">
        <b></b><span></span>
      </div>
      <div class="port-head">
        <b>登记种类</b>
        <div role="group" aria-label="登记种类" class="port-kind">
          <button data-act="sheep">羊 · 只</button>
          <button data-act="cow">牛 · 头</button>
        </div>
      </div>
      <div class="port-sources">
        <button data-act="upload">${ic("plus", 19)}<span>选取视频</span></button>
        <input type="file" accept="video/*" aria-label="选择本机视频" hidden>
        <button data-act="camera">${cameraIcon}<span>打开摄像头</span></button>
      </div>
      <div class="port-preview" hidden>
        <div class="port-screen"></div>
        <div class="port-source"><span></span><button data-act="clear"></button></div>
      </div>
      <p class="port-message" role="status" hidden></p>
      <button class="btn" data-act="request" hidden></button>
      <div class="port-review" hidden>
        <label>复核数量<input type="number" min="1" max="99999" step="1" inputmode="numeric" required aria-label="复核数量"><span></span></label>
        <button class="btn" data-act="apply">确认并带入登记${ic("arrow", 16)}</button>
      </div>
      <button class="btn" data-act="manual">手动登记${ic("arrow", 16)}</button>
    </div>`
    document.body.append(box)
    const q = (s) => box.querySelector(s)
    const act = (key) => q('[data-act="' + key + '"]')
    const file = q('[type="file"]')
    const preview = q(".port-preview")
    const message = q(".port-message")
    const review = q(".port-review")
    const input = review.querySelector("input")
    let species = initialSpecies === "cow" ? "cow" : "sheep"
    let media = null,
      request = null,
      result = null
    const unit = () => (species === "cow" ? "头" : "只")

    function status(text = "", warn = false) {
      message.textContent = text
      message.classList.toggle("port-error", warn)
      message.hidden = !text
    }
    function render() {
      q(".port-status b").textContent = adapter ? "已接入 · " + adapter.name : "识别服务未接入"
      q(".port-status span").textContent = adapter
        ? "点击「请求识别」后才会向该服务提供所选视频或摄像头画面。"
        : "仅本机预览，不上传。请手动登记数量。"
      q(".port-status").classList.toggle("connected", !!adapter)
      for (const key of ["cow", "sheep"])
        act(key).setAttribute("aria-pressed", String(key === species))
      preview.hidden = !media
      if (media) {
        const live = !!media.camera
        q(".port-source span").textContent = live
          ? media.ready
            ? "摄像头预览中"
            : "正在请求摄像头权限…"
          : media.file.name
        act("clear").textContent = live ? "关闭摄像头" : "移除视频"
      }
      act("camera").disabled = !!media?.camera
      act("request").hidden = !adapter || !media?.ready
      act("request").textContent = request ? "取消识别" : result ? "重新识别" : "请求识别"
      review.hidden = !result
      review.querySelector("span").textContent = unit()
      act("manual").className = act("request").hidden ? "btn" : "link"
    }
    function cancel() {
      const pending = request
      request = null
      if (pending) {
        clearTimeout(pending.timer)
        pending.controller.abort()
      }
      result = null
      input.value = ""
      status()
    }
    function clearMedia() {
      cancel()
      const current = media
      media = null
      if (!current) return
      clearTimeout(current.timer)
      stopStream(current.stream)
      current.video.pause()
      current.video.srcObject = null
      current.video.removeAttribute("src")
      current.video.load()
      current.video.remove()
      if (current.url) URL.revokeObjectURL(current.url)
    }
    function fail(text) {
      clearMedia()
      render()
      status(text, true)
    }
    async function choose(sourceFile) {
      clearMedia()
      const video = document.createElement("video")
      video.playsInline = video.muted = true
      video.controls = !!sourceFile
      video.preload = "metadata"
      video.setAttribute("aria-label", sourceFile ? "本机视频预览" : "摄像头预览")
      const current = (media = { video, file: sourceFile, camera: !sourceFile, ready: false })
      q(".port-screen").append(video)
      render()
      const active = () => box.open && media === current
      const reject = () => {
        if (active())
          fail(
            sourceFile
              ? "视频无法播放，请换用浏览器支持的格式。"
              : "摄像头不可用，请检查权限和设备，或选择本机视频。",
          )
      }
      current.timer = setTimeout(reject, 30000)
      video.onerror = reject
      video.onloadedmetadata = () => {
        if (!active()) return
        if (!video.videoWidth || !video.videoHeight) return reject()
        clearTimeout(current.timer)
        current.ready = true
        render()
      }
      try {
        if (sourceFile) {
          current.url = URL.createObjectURL(sourceFile)
          video.src = current.url
        } else {
          if (!navigator.mediaDevices?.getUserMedia)
            return fail("请使用本机地址或 HTTPS 并允许浏览器使用摄像头。")
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: "environment" } },
          })
          if (!active()) return stopStream(stream)
          current.stream = stream
          stream.getVideoTracks()[0].onended = reject
          video.srcObject = stream
          await video.play()
        }
      } catch {
        reject()
      }
    }
    function resetResult() {
      cancel()
      render()
    }
    act("upload").onclick = () => file.click()
    file.onchange = () => {
      const selected = file.files[0]
      file.value = ""
      if (selected) choose(selected)
    }
    act("camera").onclick = () => choose(null)
    act("clear").onclick = () => {
      clearMedia()
      render()
    }
    for (const key of ["cow", "sheep"])
      act(key).onclick = () => {
        if (key !== species) {
          species = key
          resetResult()
        }
      }
    changes.addEventListener("change", resetResult)
    act("request").onclick = async () => {
      if (request) return resetResult()
      if (!adapter || !media?.ready || !box.open) return
      cancel()
      const controller = new AbortController()
      const sessionId = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-")
      const current = (request = { controller, sessionId })
      const active = () => box.open && request === current && openedBy === owner
      current.timer = setTimeout(() => {
        if (request !== current) return
        resetResult()
        status("服务响应超时，请重试或手动登记。", true)
      }, 60000)
      status("正在等待识别服务返回数量…")
      render()
      try {
        const response = await adapter.count({
          sessionId,
          species,
          file: media.file,
          stream: media.stream ?? null,
          signal: controller.signal,
        })
        if (!active()) return
        if (
          response?.sessionId !== sessionId ||
          response.species !== species ||
          !validCount(response.count)
        )
          return status("回传信息不匹配或数量无效，请重试或手动登记。", true)
        result = { count: response.count, species }
        input.value = String(result.count)
        status("服务识别 " + result.count + " " + unit() + "，请核对后再带入登记。")
      } catch {
        if (active()) status("识别服务暂不可用，请重试或手动登记。", true)
      } finally {
        if (request === current) {
          clearTimeout(current.timer)
          request = null
          render()
          if (result) review.scrollIntoView({ block: "nearest" })
        }
      }
    }
    function register(count, note) {
      if (!box.open || owner !== openedBy) return box.close()
      box.close()
      window.openNewLot(count, note, species)
      if (!count) modal.querySelector('[name="entry"]')?.focus()
    }
    act("manual").onclick = () => register(null, "")
    act("apply").onclick = () => {
      if (!result || species !== result.species || !input.reportValidity()) return
      const count = input.valueAsNumber
      if (!validCount(count)) return
      register(
        count,
        "视频接口 · " +
          (species === "cow" ? "牛" : "羊") +
          " " +
          result.count +
          " " +
          unit() +
          " · 复核 " +
          count +
          " " +
          unit(),
      )
    }
    function cleanup() {
      changes.removeEventListener("change", resetResult)
      window.removeEventListener("pagehide", cleanup)
      clearMedia()
      box.remove()
    }
    act("close").onclick = () => box.close()
    box.addEventListener("close", cleanup, { once: true })
    window.addEventListener("pagehide", cleanup, { once: true })
    render()
    box.showModal()
  }
  const requested = params.get("count")
  if (["1", "cow", "sheep"].includes(requested) && params.get("role") === "farmer" && !publicOnly)
    window.addEventListener(
      "ranch",
      () => herdUI.countViaVideo(requested === "1" ? null : requested),
      { once: true },
    )
})()
