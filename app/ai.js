// Speech and intent analysis are both local. The only output is an editable draft.
window.GrassAI = (() => {
  const send = async (path, body, mime) => {
    const timeout = new AbortController()
    const timer = setTimeout(() => timeout.abort(), 30000)
    try {
      const response = await fetch(path,{method:"POST",headers:{"Content-Type":mime},body,signal:timeout.signal})
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "识别服务暂时不可用，请稍后重试")
      return data
    } catch (e) {
      if (e.name === "AbortError") throw new Error("识别超时，请重试或缩短录音")
      if (e instanceof SyntaxError || e instanceof TypeError) throw new Error("暂时无法连接识别服务，请检查网络后重试")
      throw e
    } finally { clearTimeout(timer) }
  }
  const analyze = (kind,text) => send("/ai/analyze"+(publicOnly ? location.search : ""),JSON.stringify({kind,text}),"application/json")
  let dispose
  function open({kind,title,initialText="",placeholder,examples=[],buttonText,onResult}) {
    dispose?.()
    view=null
    pop(esc(title),`<div class="ai-compose">
      <div class="ai-audio">
        <button type="button" class="ai-mic" aria-pressed="false">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M4 10v1a8 8 0 0 0 16 0v-1M12 19v3"/></svg>
          <span>按住说话</span>
          <span class="ai-energy" aria-hidden="true">${[6,12,19,10,28,16,9,18,8].map((n,i)=>`<i style="height:${n}px;animation-delay:-${i*.13}s"></i>`).join("")}</span>
        </button>
        <button type="button" class="ai-import">导入录音</button>
        <input class="ai-file" type="file" hidden accept="audio/*,.wav,.mp3,.m4a">
      </div>
      <div role="status" class="ai-hint"></div>
      <label class="ai-label" for="ai-words">${kind==="farm"?"登记内容":"补货需求"}<small>可直接打字，识别后可修改</small></label>
      <textarea maxlength="240" rows="3" id="ai-words" class="ai-input" placeholder="${esc(placeholder||"")}"></textarea>
      <div class="ai-samples"><strong>试试这样说</strong>${examples.map((ex,i)=>`<button class="ai-example" type="button" data-example="${i}">${esc(ex)} ${ic("right",14)}</button>`).join("")}</div>
      <button class="ai-analyze" type="button">${esc(buttonText)} ${ic("right",18)}</button>
      <p class="ai-foot">${/^https:\/\//.test(lan) ? "录音发送至本站转写，请勿输入敏感信息" : "本机离线识别"} · 录音不保存 · 核对后再提交</p>
    </div>`,"grass-dialog")
    const root=modal.querySelector(".ai-compose"),find=sel=>root.querySelector(sel)
    const input=find(".ai-input"), go=find(".ai-analyze"),mic=find(".ai-mic"), file=find(".ai-file"),hint=find(".ai-hint")
    const idle="轻点也能开始，再点一次结束。单次最长 30 秒。"
    let stream,ctx,interval,node,abandoned=false,busy=false,starting=false,hold=null,release=false
    const active=()=>!abandoned && modal.open && root.isConnected
    function show(msg=idle,bad=false) {
      hint.textContent=msg
      hint.classList.toggle("ai-error",bad)
    }
    function lock(value) {
      busy=value
      root.querySelectorAll("button,textarea").forEach(el=>el.disabled=value && (el!==mic || !stream))
      root.setAttribute("aria-busy",String(value))
    }
    function clear() {
      clearInterval(interval)
      stream?.getTracks().forEach(t=>t.stop())
      stream=null
      node?.disconnect()
      node=null
      ctx?.close().catch(()=>{})
      ctx=null
      mic.setAttribute("aria-pressed","false")
      mic.querySelector("span").textContent="按住说话"
      starting=false
    }
    const observer=new MutationObserver(()=>{if(!active())cleanup()})
    function cleanup(){
      if (abandoned) return
      abandoned=true
      observer.disconnect()
      modal.removeEventListener("close",cleanup)
      window.removeEventListener("pagehide",cleanup)
      clear()
    }
    dispose=cleanup
    observer.observe(modal,{childList:true})
    modal.addEventListener("close",cleanup)
    window.addEventListener("pagehide",cleanup)
    input.value=initialText
    show()
    async function transcribe(buffer) {
      if (!active()) return
      if (buffer.duration<.3 || buffer.duration>30.01) throw new Error("请选择或录制 0.3 至 30 秒的语音")
      show("正在转写，请稍候…")
      const resampler=new OfflineAudioContext(1,Math.min(480000,Math.round(buffer.duration*16000)),16000)
      const src=resampler.createBufferSource()
      src.buffer=buffer
      src.connect(resampler.destination)
      src.start()
      const samples=(await resampler.startRendering()).getChannelData(0)
      if (!active()) return
      const bytes=Int16Array.from(samples,x=>Math.round(Math.min(1,Math.max(-1,x))*32767))
      const {text,corrections}=await send("/ai/speech",bytes,"application/octet-stream")
      if (!active()) return
      if(text.length>240) throw new Error("录音内容较多，请分两次登记")
      input.value=text
      show(corrections?.length ? "已按牧业词表建议替换 "+corrections.join("、")+"。请核对原意与数字。" : "转写完成，请核对品种、数字和单位。")
      input.focus()
    }
    find(".ai-import").onclick=()=>file.click()
    file.onchange=async ()=>{
      const f=file.files[0]
      if(!f || busy)return
      file.value=""
      if(f.size>10*1024*1024) return show("请选择小于 10 MB 的录音",true)
      lock(true)
      show("正在读取录音…")
      try {
        const decoder=new OfflineAudioContext(1,1,16000)
        const buffer=await decoder.decodeAudioData(await f.arrayBuffer())
        await transcribe(buffer)
      }catch(e){show(e.name==="EncodingError"?"录音无法读取，请使用 WAV、MP3 或 M4A":e.message,true)}
      finally{lock(false)}
    }
    let chunks,rate
    async function stop() {
      if(starting){release=true;return}
      if(!stream)return
      const size=Math.min(rate*30,chunks.reduce((n,v)=>n+v.length,0))
      const buffer=ctx.createBuffer(1,Math.max(1,size),rate)
      let start=0
      for(const data of chunks){ if(start>=size)break;buffer.copyToChannel(data,0,start); start+=data.length }
      chunks=[]
      clear()
      lock(true)
      try{ await transcribe(buffer) }
      catch(e){ show(e.message,true) }
      finally{ lock(false) }
    }
    async function begin(){
      if(stream)return stop()
      if(busy)return
      if(!navigator.mediaDevices?.getUserMedia)return show("此页面无法访问麦克风，请导入录音或打字登记",true)
      starting=true
      release=false
      lock(true)
      show("请允许浏览器使用麦克风，准备好后再说话…")
      try{
        ctx=new AudioContext()
        await ctx.resume()
        const media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true}})
        if(!active() || release){
          media.getTracks().forEach(t=>t.stop())
          clear()
          lock(false)
          return show("已结束。请再次点按，看到录音计时后开始说话。")
        }
        stream=media
        rate=ctx.sampleRate
        chunks=[]
        const source=ctx.createMediaStreamSource(stream)
        await ctx.audioWorklet.addModule("/ordos-trace/app/voice-capture.js")
        if(!active())return
        node=new AudioWorkletNode(ctx,"grass-capture",{numberOfOutputs:0})
        node.port.onmessage=e=>{if(stream)chunks.push(e.data)}
        source.connect(node)
        starting=false
        lock(true)
        mic.setAttribute("aria-pressed","true")
        mic.querySelector("span").textContent="结束录音"
        const start=performance.now()
        show("正在录音  0 / 30 秒")
        interval=setInterval(()=>{
          const sec=Math.floor((performance.now()-start)/1000)
          if(sec>=30)return stop()
          show("正在录音  "+sec+" / 30 秒")
        },250)
        if(release)stop()
      }catch(e){
        clear()
        lock(false)
        show(e.name==="NotAllowedError"?"未获得麦克风权限，可导入录音或打字登记":"麦克风未就绪，请检查设备或导入录音",true)
      }
    }
    mic.onpointerdown=e=>{
      if(e.button!==0 || !e.isPrimary)return
      mic.setPointerCapture(e.pointerId)
      hold=stream?null:performance.now()
      begin()
    }
    mic.onpointerup=()=>{if(hold!==null && performance.now()-hold>420)stop();hold=null}
    mic.onpointercancel=()=>{hold=null;stop()}
    mic.oncontextmenu=e=>e.preventDefault()
    mic.onclick=e=>{ if(e.detail===0)begin() }
    root.querySelectorAll("[data-example]").forEach(el=>el.onclick=()=>{
      input.value=examples[+el.dataset.example]
      show("示例已填入，可按实际情况修改。")
      input.focus()
    })
    input.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==="Enter"&&!e.isComposing)go.click()}
    go.onclick=async()=>{
      const text=input.value.trim()
      if(!text){show("请先说话、输入文字或选一条示例。",true);input.focus();return}
      lock(true)
      show("正在识别关键信息…")
      try{
        const result=await analyze(kind,text)
        if(!active())return
        lock(false)
        onResult(result,text)
      }catch(e){lock(false);show(e.message,true)}
    }
  }
  return {open,analyze}
})()

