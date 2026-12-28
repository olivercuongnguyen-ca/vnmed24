import { useEffect, useRef, useState } from "react"
import "./demo.css"
import { Photo } from "./Photo"

import {Candidate, Product, type Item} from "./Products"
type Mode = "name" | "ingredient"
type Turn = {
  choose_mode?: boolean, mode?: Mode,
  question: string, answer: string, product?: Item, choices?: Item[], suggestions?: Item[],
  sections?: { topic: string, status: string,
    citation?: { text: string, title: string, url: string, version: string } }[]
}

const examples = ["Giá kê khai Paracetamol?", "Giá Amoxicillin 500 mg và cách dùng?", "Bảo quản thuốc này thế nào?"]


function Icon({name}:{name:"clip"|"camera"|"document"}) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {name==="clip" && <path d="M20 11 11 20a6 6 0 0 1-8.5-8.5L12 2a4 4 0 0 1 5.7 5.7L8.2 17.2a2 2 0 0 1-2.8-2.8L14 5.8"/>}
    {name==="camera" && <><path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/></>}
    {name==="document" && <><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M12 5v6m-3-3h6M8 15h8m-8 3h5"/></>}
  </svg>
}

export function DemoChat() {
  const [photo, showPhoto] = useState<File | "camera">()
  const [dragging, drag] = useState(false)
  const [warning, warn] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [selected, select] = useState<Item>()
  const [text, edit] = useState("")
  const [busy, setBusy] = useState(false)
  const [role, choose] = useState("Khách hàng")
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = busy ? end.current : end.current?.previousElementSibling
    if (target?.matches("article")) target.scrollIntoView({block: "start"})
    else if (busy) end.current?.scrollIntoView({block: "nearest"})
  }, [turns, busy])

  useEffect(() => {
    function attach(files: FileList) {
      drag(false)
      if (busy || photo) return warn("Hãy hoàn tất thao tác hiện tại trước khi thêm ảnh khác.")
      if (files.length !== 1) return warn("Mỗi lần chỉ thêm một ảnh đơn.")
      const image = files[0]
      if (!["image/png","image/jpeg"].includes(image.type) || image.size > 10000000)
        return warn("Chọn ảnh JPG hoặc PNG tối đa 10 MB.")
      warn("")
      showPhoto(image)
    }
    function paste(e: ClipboardEvent) {
      if (!e.clipboardData?.files.length) return
      e.preventDefault()
      attach(e.clipboardData.files)
    }
    function over(e: DragEvent) {
      if (!e.dataTransfer?.types.includes("Files")) return
      e.preventDefault()
      drag(true)
    }
    function drop(e: DragEvent) {
      if (!e.dataTransfer?.files.length) return
      e.preventDefault()
      attach(e.dataTransfer.files)
    }
    function leave(e: DragEvent) { if (!e.relatedTarget) drag(false) }
    window.addEventListener("paste", paste)
    window.addEventListener("dragover", over)
    window.addEventListener("drop", drop)
    window.addEventListener("dragleave", leave)
    return () => {
      window.removeEventListener("paste", paste)
      window.removeEventListener("dragover", over)
      window.removeEventListener("drop", drop)
      window.removeEventListener("dragleave", leave)
    }
  }, [busy, photo])

  function closePhoto() { showPhoto(undefined); warn("") }
  function clear() { closePhoto(); setTurns([]); select(undefined); edit("") }

  async function ask(question: string, choice?: Item, mode?: Mode) {
    if (!question.trim() || busy) return
    setBusy(true)
    edit("")
    try {
      const res = await fetch("/api/v1/demo/chat/query", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ request_id: crypto.randomUUID(), question,
          sku: choice?.sku ?? selected?.sku, confirm_choice: !!choice, mode }),
        signal: AbortSignal.timeout(45000)
      })
      if (!res.ok) throw Error()
      const data = await res.json()
      if (data.product) select(data.product)
      else if (data.choices || data.choose_mode) select(undefined)
      setTurns(prev => [...prev, {...data, question: choice ? "Chọn " + choice.name : question}])
    } catch {
      setTurns(prev => [...prev, {question, answer: "Không kết nối được dịch vụ tra cứu. Hãy thử lại."}])
    } finally { setBusy(false) }
  }

  return <div className="demo">
    <header><div><b><i>+</i> VNMED<span>24</span></b><small>Tra cứu nội bộ · Danh mục DAV</small></div></header>
    <main>
      <div className="row"><h1>Tra cứu thuốc</h1>
        <div className="switch">{["Khách hàng", "Dược sĩ"].map(r =>
          <button key={r} disabled={busy} aria-pressed={role === r} onClick={() => {choose(r); clear()}}>{r}</button>)}</div>
      </div>
      <section aria-label="Trò chuyện với nhà thuốc">
        {dragging && <div className="dropHint" role="status">Thả ảnh đơn tại đây</div>}
        {warning && <p role="alert" className="missing">{warning}</p>}
        {photo ? <Photo initial={photo} close={closePhoto} onChoose={item => {
          select(item); closePhoto()
          setTurns(prev => [...prev, {question: "Chọn từ đơn giả lập", answer: "Đang tra cứu", product: item}])
        }}/> : <>
        <input hidden type="file" ref={file} accept="image/png,image/jpeg" aria-label="Chọn tệp ảnh đơn" onChange={e => {
          const image=e.target.files?.[0]
          if (image) {
            if (image.size>10000000 || !["image/jpeg","image/png"].includes(image.type)) warn("Chọn ảnh JPG hoặc PNG tối đa 10 MB.")
            else {warn(""); showPhoto(image)}
          }
          e.target.value=""
        }}/>
        {!!turns.length && <div className="row"><h2>Trò chuyện với nhà thuốc</h2><button disabled={busy} onClick={clear}>Xóa hội thoại</button></div>}
        <div className={turns.length ? "conversation" : "welcome"} role="log">
          {!turns.length && <div className="intro">
            <div className="sheet"><Icon name="document"/></div>
            <h2>Tra cứu từ ảnh đơn thuốc</h2>
            <p>Chỉ dùng đơn giả lập. Bạn sẽ kiểm tra danh sách thuốc trước khi tra cứu DAV.</p>
            <div className="actions">
              <button disabled={busy} className="primary" onClick={()=>file.current?.click()}><Icon name="clip"/>Tải ảnh đơn</button>
              <button disabled={busy} onClick={()=>{warn(""); showPhoto("camera")}}><Icon name="camera"/>Chụp ảnh</button>
            </div>
            <small>Kéo thả hoặc dán ảnh bằng <kbd>Ctrl + V</kbd> · JPG, PNG · Tối đa 10 MB</small>
          </div>}
          {turns.map((turn, i) => <article key={i}>
            <div className="bubble">{turn.question}</div>
            <p>{turn.answer}</p>
            {turn.product && <Product item={turn.product}/>}
            {turn.sections?.some(s => s.status === "NO_APPROVED_SOURCE") &&
              <p className="missing">Chưa có tài liệu đã duyệt về {turn.sections.filter(s => s.status === "NO_APPROVED_SOURCE").map(s => s.topic.toLowerCase()).join(", ")} cho sản phẩm này.</p>}
            {turn.sections?.filter(s => s.status !== "NO_APPROVED_SOURCE").map(s => <div className="source" key={s.topic}>
              <strong>{s.topic}</strong>
              {s.citation ? <><p>{s.citation.text}</p><a href={s.citation.url} target="_blank" rel="noreferrer">
                {s.citation.title} · {s.citation.version}</a></> :
                <p>Tra cứu tài liệu đang gián đoạn.</p>}
            </div>)}
            {i === turns.length - 1 && turn.choose_mode && <div className="examples">
              <button disabled={busy} onClick={() => ask(turn.question, undefined, "name")}>Tên thương mại</button>
              <button disabled={busy} onClick={() => ask(turn.question, undefined, "ingredient")}>Hoạt chất</button>
            </div>}
            {i === turns.length - 1 && !!turn.choices?.length && <div className="choices">
              {turn.choices.map(item => <Candidate key={item.sku} item={item} disabled={busy} choose={row=>ask(turn.question,row,turn.mode)}/>)}</div>}
            {!!turn.suggestions?.length && <div className="rxcompare">
              <strong>Chỉ để đối chiếu · {turn.suggestions.length} quy cách</strong>
              {turn.suggestions.map(item=><Product key={item.sku} item={item}/>)}
            </div>}
          </article>)}
          {busy && <p role="status">Đang tra cứu…</p>}
          <div ref={end}/>
        </div>
        {selected && <button className="context" disabled={busy} onClick={() => select(undefined)}>Đang hỏi về {selected.name} ×</button>}
        {selected && <button className="context" disabled={busy} onClick={() => ask("Thành phần")}>Thành phần</button>}
        {!turns.length && <h2 className="byText">Hoặc nhập câu hỏi</h2>}
        <form onSubmit={e => {e.preventDefault(); void ask(text)}}>
          <button type="button" className="tool" disabled={busy} aria-label="Đính kèm ảnh" title="Đính kèm ảnh" onClick={()=>file.current?.click()}><Icon name="clip"/></button>
          <button type="button" className="tool" disabled={busy} aria-label="Mở webcam" title="Mở webcam" onClick={()=>{warn("");showPhoto("camera")}}><Icon name="camera"/></button>
          <input aria-label="Câu hỏi" value={text} onChange={e => edit(e.target.value)} maxLength={500} placeholder="Nhập câu hỏi về thuốc…" />
          <button disabled={busy || !text.trim()}>Gửi</button>
        </form>
        <div className="examples">{examples.slice(0,selected ? 3 : 2).map(q => <button disabled={busy} key={q} onClick={() => ask(q)}>{q}</button>)}</div>
        </>}
      </section>
      <footer>Giá kê khai DAV không phải giá bán lẻ. Chat không nhận đặt hàng hoặc tư vấn liều cá nhân.</footer>
    </main>
  </div>
}
