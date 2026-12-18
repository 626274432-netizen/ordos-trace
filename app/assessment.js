// Only four named training fixtures come with a comparison. No report is
// inferred for a new lot from the breed, the sales label or a lab receipt.
window.LotAssessment = (() => {
  const institution = "草原食品检测中心（虚拟）"
  const labels = [
    ["阿尔巴斯山羊肉", "普通山羊肉"], ["鄂尔多斯细毛羊肉", "普通绵羊肉"],
    ["乌审黑牛肉", "普通牛肉"], ["西门塔尔牛肉", "普通牛肉"],
  ]
  const names = k => ({ name:labels[k]?.[0], control:labels[k]?.[1] })
  // Values in each pair are sample / control. All are fictional, including the control.
  const fixtures = {
    TZ2601: [0, "后腿肉", [[21.2,20.3],[3.6,4.1],[8.4,7.5],[7.8,8.3]]],
    TZ2602: [2, "牛腩",   [[19.6,18.8],[9.2,10.4],[8.3,7.6],[8.6,7.9]]],
    TZ2603: [1, "羊肋排", [[18.4,18.1],[12.6,13.2],[8.1,7.8],[7.7,8.0]]],
    TZ2604: [3, "牛腱",   [[21.7,21.0],[4.9,5.4],[7.7,7.9],[8.2,7.6]]],
  }
  const measurements = [
    ["蛋白质", "g / 100 g"], ["脂肪", "g / 100 g"], ["嫩度", "分 / 10"], ["肉香浓度", "分 / 10"],
  ]
  function validRows(rows) {
    return Array.isArray(rows) && rows.length===4 &&
      rows.every((row,i) => Array.isArray(row) && row.length===2 &&
        row.every(v => Number.isFinite(v) && v>=0 && v<=(i<2?100:10))) &&
      [0,1].every(j=>rows[0][j]+rows[1][j]<=100)
  }
  function eligible(b) {
    const l=b?.lot
    return !!(b?.processed && labels[b.k] && l && b.code===l.code &&
      /^TZ26[0-9]{2,}$/.test(b.code) && l.lab===institution &&
      /^JC-[A-Za-z0-9]{1,10}(?:-[0-9]{1,3})?$/.test(l.report) &&
      l.pack==="NM-"+b.code+"-01" && typeof l.cut==="string" && l.cut.trim() && /^\d{4}-\d\d-\d\d$/.test(l.date) &&
      !l.cut.includes(b.k>=2?"羊":"牛"))
  }
  function binding(b) {
    const {code, pack, lab, report, cut, date} = b.lot
    return {code, pack, lab, report, cut, sampled:date, k:b.k, id:"JD-"+code+"-01"}
  }
  function canCreate(b) {
    return eligible(b) && !b.lot.hold && !fixtures[b.code] && !Object.hasOwn(b.lot,"assay")
  }
  function create(b, values) {
    if(!canCreate(b) || !validRows(values) || now().slice(0,10)<b.lot.date) return null
    return {...binding(b), date:now().slice(0,10), values, ...names(b.k)}
  }
  function resolve(b) {
    if(!eligible(b)) return null
    const fields=binding(b), preset=fixtures[b.code]
    let a=b.lot.assay
    if (preset) {
      if (preset[0]!==b.k || preset[1]!==fields.cut || fields.report!=="JC-"+b.code+"-01" ||
          b.code!=="TZ26"+pad(b.i+1)) return null
      a={...fields,date:fields.sampled,values:preset[2]}
    }
    if(!a || Object.keys(fields).some(key=>a[key]!==fields[key]) || !validRows(a.values) ||
       !/^\d{4}-\d\d-\d\d$/.test(a.date) || a.date<fields.sampled || a.date>now().slice(0,10)) return null
    const rows=measurements.map(([title,unit],i)=>{
      const [first,second]=a.values[i]
      return [title,first,second, i>=2?10:Math.max(i===0?25:6,Math.ceil(Math.max(first,second)*1.15)),unit]
    })
    return {...fields, ...names(b.k), date:a.date, rows, sample:b.code+"-A", reference:b.code+"-B"}
  }
  return {resolve, create, canCreate, names, institution}
})()

