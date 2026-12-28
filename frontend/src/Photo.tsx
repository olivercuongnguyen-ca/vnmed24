import { useEffect, useRef, useState } from "react"
import { Candidate, Product, type Item } from "./Products"

type Line = {drug_name:string, strength:string, form:string, uncertain?:boolean, sku?:string, route?:string, package_count?:string}
type Result = {status:string, parsed:Line & {quantity?:number,unit?:string,ingredient?:string}, warning?:string, choices?:Item[], suggestions?:Item[], product?:Item}

function toText(lines:Line[]) {
  return lines.map(({drug_name,strength,form,route,package_count},i) =>
    (i+1) + ". " + [drug_name,strength,form,route ?? "",package_count ? `SL: ${package_count}` : ""].join(" | ")).join("\n")
}

function parseLines(text:string):Line[] {
  const entries = text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
  if (!entries.length || entries.length > 30) throw Error("Nhập từ 1 đến 30 dòng thuốc.")
  return entries.map((entry,i) => {
    const fields = entry.replace(/^\d+[.)]\s+/, "").split("|").map(v=>v.trim())
    if (!fields[0] || fields.length>5 || fields.some(v=>v.length>255))
      throw Error("Kiểm tra dòng " + (i+1) + ". Nhập tên thuốc và tối đa 5 trường, mỗi trường tối đa 255 ký tự.")
    const [drug_name, strength="", form="", route="", count=""] = fields
    const package_count = count.replace(/^SL\s*:\s*/i,"")
    return {drug_name, strength, form, route, package_count}
  })
}

export function Photo({initial, close, onChoose}:{initial:File|"camera", close:()=>void, onChoose:(item:Item)=>void}) {
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState(initial==="camera")
  const [image, setImage] = useState<Blob | undefined>(initial==="camera" ? undefined : initial)
  const [url, setUrl] = useState("")
  const [text, setText] = useState<string | null>(null)
  const [uncertain, setUncertain] = useState<number[]>([])
  const [lines, setLines] = useState<Line[]>([])
  const [results, setResults] = useState<Result[]>([])
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (!image) return
    const path = URL.createObjectURL(image)
    setUrl(path)
    return () => URL.revokeObjectURL(path)
  }, [image])
  useEffect(() => {
    if (!camera) return
    let cancelled = false
    let stream: MediaStream | undefined
    const stop = () => stream?.getTracks().forEach(t => t.stop())
    async function open() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1920},height:{ideal:1080}},audio:false})
        if (cancelled || !video.current) stop()
        else video.current.srcObject = stream
      } catch {
        if (!cancelled) {setCamera(false); setError("Không mở được webcam. Kiểm tra quyền camera hoặc tải ảnh.")}
      }
    }
    void open()
    return () => {cancelled = true; stop()}
  }, [camera])

  function update(next:string|null) {
    setText(next)
    setLines([])
    setUncertain([])
    setResults([])
    setError("")
  }
  function choose(file:Blob) {
    setCamera(false)
    update(null)
    setImage(undefined)
    if (!["image/jpeg","image/png"].includes(file.type) || file.size > 10000000) {
      setError("Chọn tệp JPEG hoặc PNG không quá 10 MB.")
      return
    }
    setImage(file)
  }
  function snap() {
    const v = video.current
    if (!v?.videoWidth) return
    const canvas = document.createElement("canvas")
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext("2d")?.drawImage(v,0,0)
    canvas.toBlob(blob => {if (blob) choose(blob)}, "image/jpeg", .96)
  }
  async function run(action:"extract"|"check", rows?:Line[]) {

    const controller = new AbortController()
    active.current = controller
    const timeout = setTimeout(() => controller.abort(),120000)
    setBusy(action === "extract" ? "Đang đọc ảnh trên máy…" : "Đang tra cứu DAV…")
    setError("")
    setResults([])
    try {
      const medications = action==="check" ? rows ?? parseLines(text ?? "") : []
      const res = await fetch("/api/v1/demo/chat/"+action, {
        method:"POST", signal:controller.signal,
        headers:{"Content-Type": action==="extract" ? image!.type : "application/json"},
        body:action==="extract" ? image : JSON.stringify({confirmed:true, medications})
      })
      const data = await res.json()
      if (!res.ok) throw Error(typeof data.detail === "string" ? data.detail : "Kiểm tra lại từng dòng thuốc.")
      if (action==="extract") {
        update(toText(data.medications))
        setUncertain(data.medications.flatMap((row:Line,i:number) => row.uncertain ? [i+1] : []))
      } else {
        setLines(medications)
        setResults(data.results)
      }
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" ? e.message : "Không thể xử lý. Hãy thử lại hoặc nhập tay.")
    } finally {clearTimeout(timeout); setBusy("")}
  }
  return <div className="photo">
    <div className="row"><h2>{text!==null ? "Kiểm tra danh sách thuốc" : "Xem trước ảnh đơn"}</h2><button onClick={close}>Đóng ảnh và xóa nháp</button></div>
    <p>Chỉ dùng đơn giả lập. Kiểm tra từng dòng với ảnh trước khi tra cứu DAV.</p>
    <fieldset disabled={!!busy}>
      {text===null && <div className="examples">
        <button onClick={() => {setError(""); setCamera(!camera)}}>{camera ? "Tắt camera" : "Mở webcam"}</button>
        <label className="replace">Đổi ảnh<input type="file" accept="image/png,image/jpeg" onChange={e => {
          const file=e.target.files?.[0]; if (file) choose(file); e.target.value=""
        }}/></label>
      </div>}
      {camera && <><video autoPlay muted playsInline ref={video}/><button className="primary" onClick={snap}>Chụp ảnh</button></>}
      {!camera && image && <><img src={url} alt="Ảnh đơn giả lập"/>{text===null && <button className="primary" onClick={() => run("extract")}>Đọc ảnh bằng VLM</button>}</>}
      {text===null ? <button onClick={()=>update("")}>Nhập tay</button> : <>
        <label className="rxtext">Văn bản đơn thuốc
          <textarea value={text} spellCheck={false} rows={Math.max(5,Math.min(12,text.split("\n").length+1))}
            placeholder="Ví dụ: PANACTOL 500mg" onChange={e=>update(e.target.value)}/>
        </label>
        <small>Mỗi dòng một thuốc. Nhập tên kèm hàm lượng hoặc dùng mẫu “Tên thuốc | Hàm lượng | Dạng bào chế | Đường dùng | SL: số lượng và đơn vị”. Nhấn Enter để thêm dòng.</small>
        {uncertain.length>0 && <p className="missing">VLM chưa đọc rõ dòng {uncertain.join(", ")}. Hãy đối chiếu với ảnh.</p>}
        <button className="primary" disabled={!text.trim()} onClick={()=>run("check")}>Xác nhận và tra cứu DAV</button>
      </>}
      {results.map((result,i) => <div key={i} className="rxline">
        <strong>Dòng {i+1} · {[result.parsed.drug_name,result.parsed.strength,result.parsed.form, result.parsed.route, result.parsed.quantity ? `SL: ${result.parsed.quantity} ${result.parsed.unit}` : result.parsed.unit].filter(Boolean).join(" · ")}</strong>
        {result.parsed.ingredient && <small>Hoạt chất tra cứu: {result.parsed.ingredient}</small>}
        {result.warning && <p>{result.warning}</p>}
        {result.status==="NOT_FOUND" && !result.warning && <p>Chưa có kết quả khớp chính xác. Kiểm tra lại tên, hàm lượng và dạng thuốc trên ảnh.</p>}
        {!!result.choices?.length && <p>Cần xác nhận · Đối chiếu đường dùng, dạng thuốc và quy cách trước khi chọn.</p>}
        {!!result.choices?.length && <div className="choices">{result.choices.map(item => <Candidate key={item.sku} item={item} choose={selected => {
          const chosen=lines.map((r,j)=>j===i ? {...r,sku:selected.sku}:r)
          void run("check",chosen)
        }}/>)}</div>}
        {!!result.suggestions?.length && <div className="rxcompare">
          <strong>Chỉ để đối chiếu · {result.suggestions.length} quy cách</strong>
          <small>Có thể khác thành phần, hàm lượng hoặc dạng thuốc. Không dùng thay thế. Hãy kiểm tra ảnh trước khi sửa dòng này.</small>
          {result.suggestions.map(item=><div key={item.sku}>
            <Product item={item}/>
            <small>Hoạt chất: {item.ingredient || "Chưa có thông tin"}</small>
          </div>)}
        </div>}
        {result.product && <><Product item={result.product}/>
          <button onClick={() => onChoose(result.product!)}>Hỏi tiếp về thuốc này</button></>}
      </div>)}
    </fieldset>
    {busy && <p role="status">{busy}</p>}
    {error && <p role="alert">{error}</p>}
  </div>
}
