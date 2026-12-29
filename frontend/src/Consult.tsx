import {ReviewQueue} from "./ReviewQueue"
import {ApprovedLibrary,type Publication} from "./ApprovedLibrary"
import {Monographs, type Article, type Segment} from "./Monographs"
import {useEffect,useState} from "react"
import "./consult.css"

type Citation={chunk_id:number,document_title:string,section_title:string,page_ref:string}
type Source=Citation & {source_name:string,content:string,metadata:{source_url?:string,edition:string}}
type Answer={outcome:string,subject?:string|null,topic?:keyof typeof topics,generator?:"local"|"luna",answer:string,disclaimer:string,citations:Citation[]}
type Turn={query:string,result:Answer}
type Draft={id:number,heading:string,page_ref:string,source_name:string,source_url?:string,volume?:number,original:string,total:number}
const topics={usage:"Công dụng",administration:"Cách dùng",warnings:"Lưu ý",contra:"Chống chỉ định",effects:"Tác dụng phụ",storage:"Bảo quản"}

async function request(path:string,data?:object,method=data?"POST":"GET"){
  const r=await fetch("/api/v1/"+path,{method,cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
  const out=await r.json().catch(()=>null)
  if(!r.ok)throw new Error(out?.error?.message||out?.detail||"Dịch vụ tạm gián đoạn.")
  return out
}
function message(e:unknown){return e instanceof Error?e.message:"Chưa thể thực hiện yêu cầu."}

function Reference({citation,index}:{citation:Citation,index:number}){
  const [source,setSource]=useState<Source>()
  const [error,setError]=useState("")
  async function toggle(){
    if(source){setSource(undefined);return}
    setError("")
    try{setSource(await request("chat/sources/"+citation.chunk_id))}catch(e){setError(message(e))}
  }
  return <div className="reference">
    <button onClick={toggle} aria-expanded={!!source}>[{index+1}] {citation.document_title} · {citation.page_ref}</button>
    {source&&<blockquote>{source.source_name} · {source.metadata.edition} · {source.page_ref}
      <p>{source.content}</p>
      {source.metadata.source_url?.startsWith("https://api.fda.gov/")&&<a rel="noreferrer" target="_blank" href={source.metadata.source_url}>Xem nhãn gốc ↗</a>}
    </blockquote>}
    {error&&<p role="alert">{error}</p>}
  </div>
}

function Conversation(){
  const [q,setQ]=useState("")
  const [history,setHistory]=useState<Turn[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const last=history[history.length-1]?.result
  const subject=last?.outcome==="ANSWERED"?(last.subject||""):""
  async function ask(text:string){
    if(busy||!text.trim())return
    setBusy(true);setError("")
    try{
      const follow=/^(?:(?:còn|vậy)\s+)?(?:bảo quản|cách dùng|công dụng|lưu ý|chống chỉ định|tác dụng phụ)(?:\s+(?:thì sao|ra sao|thế nào|như thế nào))?[?!.\s]*$/iu
      const definition=/^thuốc (?:đó|này) là (?:(?:loại )?thuốc )?gì[?!.\s]*$/iu
      const cleaned=text.trim().replace(/^(?:còn |vậy )?thuốc (?:này|đó)\s+/iu,"")
      const more=/^(?:nói rõ hơn|chi tiết hơn|giải thích thêm|nói kỹ hơn|còn thuốc (?:này|đó) thì sao)[?!.\s]*$/iu
      const natural=/^(?:có tác dụng phụ gì(?: không)?|chữa bệnh gì|dùng để làm gì|uống thế nào|cần lưu ý gì|bảo quản ra sao)[?!.\s]*$/iu
      const query=subject&&definition.test(text.trim())?subject+" là gì?":
        subject&&last?.topic&&more.test(text.trim())?subject+" "+topics[last.topic]+" nói rõ hơn":
        subject&&(follow.test(cleaned)||natural.test(cleaned))?subject+" "+cleaned:text.trim()
      const result=await request("chat/drug-qa",{query})
      setHistory(prev=>[...prev,{query:text.trim(),result}].slice(-12))
      setQ("")
    }catch(e){setError(message(e))}
    finally{setBusy(false)}
  }
  return <section className="consult">
    <div className="row"><h2>Hỏi về thuốc hoặc hoạt chất</h2>
      {history.length>0&&<button disabled={busy} onClick={()=>{setHistory([]);setQ("");setError("")}}>Hỏi lại từ đầu</button>}</div>
    <p>Chỉ sử dụng nguồn đã được dược sĩ duyệt. Tư vấn độc lập với ảnh đơn, giá và kho hàng.</p>
    {!history.length&&<div className="actions">{["Paracetamol là thuốc gì?","Bảo quản amoxicillin thế nào?","Công dụng Amlodipin"].map(v=>
      <button key={v} disabled={busy} onClick={()=>setQ(v)}>{v}</button>)}</div>}
    {history.map((t,i)=><div key={i} className="turn">
      <div className="question">{t.query}</div>
      <div className="reply"><small>{t.result.outcome==="ANSWERED"?(t.result.generator==="luna"?"Luna · Từ tài liệu đã duyệt":"Trích xuất tại chỗ · Từ tài liệu đã duyệt"):t.result.outcome==="REFER_PHARMACIST"?"Cần dược sĩ tư vấn":"Giới hạn tra cứu"}</small>
        <p>{t.result.answer}</p>
        {t.result.citations.map((c,j)=><Reference key={c.chunk_id} citation={c} index={j}/>)}
        {t.result.citations.length>0&&<small>{t.result.disclaimer}</small>}
      </div>
    </div>)}
    {subject&&<div className="actions"><small>Hỏi tiếp về {subject}</small>{Object.values(topics).map(v=>
      <button key={v} disabled={busy} onClick={()=>void ask(subject+" "+v)}>{v}</button>)}</div>}
    {subject&&last?.topic&&<button disabled={busy} onClick={()=>void ask("Nói rõ hơn")}>Nói rõ hơn</button>}
    {error&&<p className="waiting" role="alert">{error}</p>}
    <form className="actions composer" onSubmit={e=>{e.preventDefault();void ask(q)}}>
      <input aria-label="Câu hỏi tư vấn" maxLength={1000} autoComplete="off" value={q} disabled={busy}
        placeholder="Nhập tên thuốc hoặc câu hỏi…" onChange={e=>setQ(e.target.value)}/>
      <button disabled={busy||!q.trim()} className="solid">{busy?"Đang tra…":"Gửi câu hỏi"}</button>
    </form>
    <small>Không nhập thông tin cá nhân. Tin nhắn chỉ hiển thị trong phiên tư vấn này.</small>
  </section>
}

function Reviews(){
  const [q,setQ]=useState("")
  const [items,setItems]=useState<Draft[]>([])
  const [page,setPage]=useState(1)
  const [term,setTerm]=useState("")
  const [draft,setDraft]=useState<Draft>()
  const [approved,setApproved]=useState<Publication[]>([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [status,setStatus]=useState("")
  const [body,setBody]=useState("")
  const [mode,setMode]=useState<"queue"|"pages"|"articles"|"library">("queue")
  const [dual,setDual]=useState(true)
  const [selected,setSelected]=useState<{article:Article,section:Segment}>()
  const [scan,setScan]=useState<number>()
  const [selection,setSelection]=useState("")
  const total=items[0]?.total||0
  const path="knowledge"
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError("");setStatus("")
    try{await fn()}catch(e){setError(message(e))}finally{setBusy(false)}
  }
  async function refresh(){setApproved(await request(path+"/published"))}
  async function search(value:string,n=1){
    setItems(await request(path+"?q="+encodeURIComponent(value)+"&page="+n))
    setPage(n);setTerm(value)
  }
  useEffect(()=>{void run(async()=>{
    await refresh()
    const overview=await request(path+"/review-queue")
    setDual(overview.has_reviews)
    await search("")
  })},[])
  function withdraw(id:number){
    if(!confirm("Thu hồi đoạn này khỏi nguồn trả lời của chatbot?"))return
    void run(async()=>{
      await request(path+"/published/"+id,undefined,"DELETE")
      await refresh()
      setStatus("Đã thu hồi khỏi kho tri thức chuẩn.")
    })
  }
  function clearDraft(){
    setDraft(undefined);setSelected(undefined);setBody("");setSelection("");setScan(undefined)
  }
  function selectSegment(article:Article,section:Segment){
    if(body&&!confirm("Bỏ nội dung đang soạn?"))return
    clearDraft();setError("");setStatus("")
    const id=section.spans[0].id
    setScan(id);setSelected({article,section})
    setDraft({id,source_name:article.title,page_ref:section.page_ref,volume:article.volume,
              heading:section.label,original:section.body,total:1})
    requestAnimationFrame(()=>document.getElementById("review-source")?.scrollIntoView({block:"start"}))
  }
  const choose=(id:number)=>{if(!body||confirm("Bỏ phần soạn chưa lưu?"))void run(async()=>{
    const page=await request(path+"/"+id);clearDraft();setDraft(page);setScan(id)
  })}
  return <div className="source-review">
    <div className="actions chooser">{(["queue","library","articles","pages"] as const).map(m=>
      <button key={m} disabled={busy} aria-pressed={mode===m} onClick={()=>{
        if(mode!==m&&(!body||confirm("Bỏ nội dung đang soạn?"))){
          clearDraft();setMode(m);setStatus("");setError("")
          if(m==="library")void run(refresh)
        }
      }}>{m==="queue"?"Hàng chờ đối chiếu":m==="library"?"Kho tri thức chuẩn":m==="articles"?"Theo chuyên luận":"Theo trang và openFDA"}</button>)}</div>
    {mode==="library"?<ApprovedLibrary records={approved} request={request} busy={busy} withdraw={withdraw}/>:
    mode==="queue"?<ReviewQueue request={request} refresh={refresh} showLibrary={()=>{setMode("library");void run(refresh)}}/>:mode==="articles"?<Monographs request={request} onSelect={selectSegment} active={selected?.section.key} locked={busy}/>:<section>
      <div className="row"><h2>Kho nháp nội bộ</h2><small>{total.toLocaleString("vi-VN")} kết quả · {approved.length} đoạn đã duyệt</small></div>
      <p>OCR có thể sai tên, liều và thứ tự cột. Đối chiếu trực tiếp từng chuyên luận. Nhãn openFDA có thể khác dạng thuốc hoặc đường dùng tại Việt Nam.</p>
      <form className="actions" onSubmit={e=>{e.preventDefault();void run(()=>search(q))}}>
        <input aria-label="Tìm trong bản nháp" placeholder="Tìm cụm từ trên trang, ví dụ paracetamol" value={q} maxLength={100} onChange={e=>setQ(e.target.value)}/>
        <button className="solid" disabled={busy}>Tìm bản nháp</button>
      </form>
      <div className="draft-grid">{items.map(item=><button disabled={busy} key={item.id} aria-pressed={item.id===draft?.id} onClick={()=>choose(item.id)}>
        {item.volume?"":item.source_name.startsWith("openFDA")?"openFDA · ":""}{item.page_ref}
        <div>{item.heading.slice(0,60)||"Xem bản gốc"}</div></button>)}</div>
      <div className="actions"><button disabled={busy||page<=1} onClick={()=>void run(()=>search(term,page-1))}>← Trước</button>
        <small>{page} / {Math.max(1,Math.ceil(total/12))}</small>
        <button disabled={busy||page*12>=total} onClick={()=>void run(()=>search(term,page+1))}>Tiếp →</button></div>
    </section>}
    {draft&&<div id="review-source" className="split" key={selected?.section.key||draft.id}>
      <section><h2>{draft.source_name}</h2><p>{draft.page_ref}</p>
        {selected&&<><h3>{selected.section.label}</h3><div className="actions chooser">
          {selected.section.spans.map(span=><button key={span.id} aria-pressed={scan===span.id} onClick={()=>setScan(span.id)}>Trang {span.page}</button>)}
        </div></>}
        {draft.volume?<a target="_blank" rel="noreferrer" href={"/api/v1/knowledge/"+scan+"/scan"}>Mở ảnh trang gốc ↗
          <img alt="Trang Dược thư gốc" src={"/api/v1/knowledge/"+scan+"/scan"}/></a>:
          <a href={draft.source_url} target="_blank" rel="noreferrer">Đối chiếu nhãn openFDA gốc ↗</a>}
        <details open><summary>Văn bản chưa duyệt</summary>
          {draft.volume&&<p>Trang có thể chứa nhiều chuyên luận. Bôi đen đoạn thuộc đúng hoạt chất để tạo nháp, rồi so với ảnh gốc.</p>}
          <pre onMouseUp={e=>{
            const sel=window.getSelection()
            if(sel&&e.currentTarget.contains(sel.anchorNode)&&e.currentTarget.contains(sel.focusNode))
              setSelection(sel.toString().trim())
          }}>{draft.original}</pre>
          {draft.volume&&<button disabled={busy||selection.length<10||selection.length>1500}
            onClick={()=>{if(!body||confirm("Thay phần đang soạn bằng đoạn đã chọn?"))setBody(selection)}}>Dùng đoạn đã chọn ({selection.length}/1500)</button>}
        </details>
      </section>
      <section><h2>Soạn đoạn tư vấn</h2>
        <p>Chỉ ghi thông tin chung đã kiểm chứng, mỗi lần một chủ đề. Không sao chép toàn trang hoặc đưa hướng dẫn điều trị cá nhân.</p>
        {selected&&<p className="hint">Đây là gợi ý từ OCR. Kiểm tra tên, đối chiếu tất cả các trang và chỉ soạn nội dung chung phù hợp. Không sao chép liều cá nhân.</p>}
        {dual&&draft.volume?<p className="hint">Mở Hàng chờ đối chiếu để tìm hoạt chất, soạn và duyệt theo đúng đề mục.</p>:<form onSubmit={e=>{
          e.preventDefault()
          const form=e.currentTarget, data=new FormData(form)
          if(!confirm("Xác nhận đưa đoạn đã kiểm tra vào kho tư vấn local?"))return
          void run(async()=>{
            await request(path+"/"+draft.id+"/publish",{monograph:selected?.article.key,section:selected?.section.key,ingredient:data.get("ingredient"),names:String(data.get("names")).split(",").map(x=>x.trim()).filter(Boolean),topic:data.get("topic"),content:body,verified:data.has("verified")})
            form.reset();setBody("");setStatus("Đã kích hoạt đoạn được duyệt.");await refresh()
          })
        }}>
          <label>Hoạt chất<input required name="ingredient" defaultValue={selected?.article.title||""} minLength={2} maxLength={100}/></label>
          <label>Tên tương đương đã xác minh, phân cách bằng dấu phẩy<input name="names"/></label>
          <label>Chủ đề<select required name="topic" defaultValue={selected&&Object.hasOwn(topics,selected.section.topic)?selected.section.topic:""}><option value="">Chọn chủ đề phù hợp</option>{Object.entries(topics).map(([key,v])=><option key={key} value={key}>{v}</option>)}</select></label>
          <label>Nội dung tiếng Việt<textarea required rows={7} minLength={10} maxLength={1500} value={body} onChange={e=>setBody(e.target.value)}/></label>
          <label className="verify"><input key={body} type="checkbox" required name="verified"/> Tôi đã đối chiếu bản gốc, quyền sử dụng, hiệu lực, hoạt chất, dạng thuốc, đường dùng và nội dung tiếng Việt.</label>
          <button className="solid" disabled={busy||body.trim().length<10}>Duyệt và kích hoạt</button>
        </form>}
      </section>
    </div>}
    {busy&&<p role="status">Đang xử lý…</p>}
    {error&&<p className="waiting" role="alert">{error}</p>}
    {status&&<p className="ok" role="status">{status}</p>}
  </div>
}

export function Consult({staff}:{staff:boolean}){
  const [review,setReview]=useState(false)
  return <>{staff&&<div className="actions chooser">
    <button aria-pressed={!review} onClick={()=>setReview(false)}>Hỏi đáp</button>
    <button aria-pressed={review} onClick={()=>setReview(true)}>Duyệt nguồn</button></div>}
    {staff&&review?<Reviews/>:<Conversation/>}</>
}
