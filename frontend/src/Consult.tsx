import {ReviewQueue} from "./ReviewQueue"
import {ApprovedLibrary,type Publication} from "./ApprovedLibrary"
import {Monographs, type Article, type Segment} from "./Monographs"
import {useEffect,useLayoutEffect,useRef,useState} from "react"
import {ArrowUpRight,BookOpen,LoaderCircle,LockKeyhole,MoonStar,Pill,RotateCcw,SendHorizontal,ShieldPlus,Sparkles,Thermometer,X} from "lucide-react"
import "./consult.css"
import "./conversation.css"

type Citation={chunk_id:number,document_title:string,section_title:string,page_ref:string}
type Source=Citation & {source_name:string,content:string,metadata:{source_url?:string,edition:string}}
type Answer={outcome:string,subject?:string|null,topic?:keyof typeof topics|"definition",generator?:"local"|"luna",answer:string,disclaimer:string,citations:Citation[],reason?:string,intent?:string,suggestions?:{ingredient:string,score:number}[]}
type Turn={query:string,result:Answer & {focus?:string[]}}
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
  const dialog=useRef<HTMLDialogElement>(null)
  const [source,setSource]=useState<Source>()
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState("")
  async function open(){
    if(loading)return
    setSource(undefined);setError("");setLoading(true)
    dialog.current?.showModal()
    try{setSource(await request("chat/sources/"+citation.chunk_id))}
    catch(e){setError(message(e))}
    finally{setLoading(false)}
  }
  return <div className="reference">
    <button type="button" onClick={open} disabled={loading} aria-haspopup="dialog" title={citation.document_title}>
      <BookOpen size={15}/><span>[{index+1}] {citation.section_title} · {citation.page_ref}</span>
    </button>
    <dialog ref={dialog} aria-label="Nguồn trích dẫn" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
      <div className="source-heading"><strong>[{index+1}] {citation.document_title}</strong>
        <button aria-label="Đóng nguồn" onClick={()=>dialog.current?.close()}><X size={19}/></button>
      </div>
      {loading&&<p role="status">Đang mở nguồn…</p>}
      {source&&<blockquote tabIndex={0}><strong>{source.source_name} · {source.page_ref}</strong>
        <p>{source.content}</p>
        {source.metadata.source_url?.startsWith("https://api.fda.gov/")&&<a rel="noreferrer" target="_blank" href={source.metadata.source_url}>Xem nhãn gốc ↗</a>}
      </blockquote>}
      {error&&<p role="alert">{error}</p>}
    </dialog>
  </div>
}

const examples=[
  {icon:Pill,label:"Nhận biết thuốc",text:"Paracetamol là thuốc gì?"},
  {icon:Thermometer,label:"Bảo quản",text:"Bảo quản amoxicillin thế nào?"},
  {icon:ShieldPlus,label:"Thận trọng",text:"Cần lưu ý gì khi dùng insulin?"}
]

function Welcome({choose}:{choose:(q:string)=>void}){
  return <div className="luna-welcome">
    <svg className="luna-art" viewBox="0 0 184 114" aria-hidden="true">
      <defs>
        <linearGradient id="pill-mint" x2="0" y2="1"><stop stopColor="#57e1c4"/><stop offset="1" stopColor="#00877f"/></linearGradient>
        <linearGradient id="pill-pearl" x2="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#c8e6f5"/></linearGradient>
      </defs>
      <circle cx="92" cy="55" r="52" fill="#def8f3"/>
      <ellipse cx="92" cy="57" rx="80" ry="28" fill="none" stroke="#9cded7" strokeDasharray="4 5" transform="rotate(16 92 57)"/>
      <ellipse cx="92" cy="101" rx="35" ry="4" fill="#b6e4dc"/>
      <g transform="translate(92 54) rotate(-42)" strokeWidth="1.5">
        <rect x="-46" y="-21" width="92" height="42" rx="21" fill="url(#pill-pearl)" stroke="#8cbacb"/>
        <path d="M0 -21H25a21 21 0 0 1 0 42H0Z" fill="url(#pill-mint)" stroke="#00988b"/>
        <path d="M-36 -9q4 -5 11 -5h50q5 0 9 4" stroke="white" strokeWidth="4" opacity=".7" strokeLinecap="round" fill="none"/>
      </g>
      <path d="M40 9q1 12 12 13-11 1-12 13-1-12-12-13 11-1 12-13M149 50q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9" fill="#00a896"/>
      <path d="M134 83h14m-7-7v14" stroke="#4e95d2" strokeWidth="5" strokeLinecap="round"/>
      <circle cx="24" cy="67" r="4" fill="#83bce5"/>
    </svg>
    <h2>Bạn muốn hỏi về thuốc nào?</h2>
    <p>Nhập tên thuốc hoặc hoạt chất để Luna tra cứu trong tài liệu đã được dược sĩ duyệt.</p>
    <div className="luna-examples">{examples.map(({icon:Icon,label,text})=>
      <button key={label} onClick={()=>choose(text)}>
        <span><Icon size={18}/>{label}<ArrowUpRight size={16}/></span>{text}
      </button>)}</div>
  </div>
}

function Conversation(){
  const [q,setQ]=useState("")
  const [history,setHistory]=useState<Turn[]>([])
  const [pending,setPending]=useState("")
  const [error,setError]=useState("")
  const list=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const busy=!!pending
  const tail=history[history.length-1]
  const waiting=["DRUG_REQUIRED","DRUG_CONFIRMATION_REQUIRED","AMBIGUOUS_PRODUCT"].includes(tail?.result.reason||"")
  const last=waiting?undefined:[...history].reverse().find(turn=>turn.result.outcome==="ANSWERED")?.result
  const subject=last?.subject||""
  useLayoutEffect(()=>{
    const log=list.current
    if(!log)return
    function scrollLatest(){
      if(!log)return
      const reply=log.querySelector<HTMLElement>(".turn:last-child .reply")
      log.scrollTop=reply?Math.min(log.scrollHeight,reply.offsetTop-10):log.scrollHeight
    }
    scrollLatest()
    const observer=new ResizeObserver(scrollLatest)
    observer.observe(log)
    return ()=>observer.disconnect()
  },[history,pending,error])
  function reset(){
    setHistory([]);setQ("");setError("");input.current?.focus()
  }
  async function ask(text:string,confirmed?:string){
    const query=text.trim()
    if(busy||!query)return
    setPending(query);setError("");setQ("")
    try{
      const context=waiting?{pending_topic:tail.result.intent}:subject&&last?.topic?{previous_subject:subject,previous_topic:last.topic,previous_focus:last.focus?.length?last.focus:undefined}:{}
      const result=await request("chat/drug-qa",{query:confirmed?tail.query:query,...context,confirmed_ingredient:confirmed})
      setHistory(prev=>[...prev,{query,result}].slice(-12))
    }catch(e){setError(message(e));setQ(query)}
    finally{setPending("")}
  }
  return <section className="consult" aria-label="Hội thoại tư vấn thuốc">
    <div className="luna-bar">
      <span className="luna-avatar"><MoonStar size={21}/></span>
      <div><strong>Luna</strong><span>Trợ lý tra cứu thuốc</span></div>
      {(history.length>0||busy||error)&&<button disabled={busy} onClick={reset}><RotateCcw size={15}/>Hỏi lại từ đầu</button>}
    </div>
    <div className="luna-log" ref={list} role="log" aria-label="Tin nhắn" tabIndex={0}>
      {!history.length&&!busy&&<Welcome choose={text=>{setQ(text);input.current?.focus()}}/>}
      {history.map(({query,result},i)=><div key={i+"-"+query} className="turn">
        <div className="question">{query}</div>
        <div className="reply">
          <strong><MoonStar size={16}/>{result.outcome==="ANSWERED"?"Luna":result.outcome==="REFER_PHARMACIST"?"Cần dược sĩ tư vấn":"Luna · Thông báo"}</strong>
          <p>{result.answer}</p>
          {i===history.length-1&&!!result.suggestions?.length&&<div className="luna-follow" aria-label="Xác nhận tên thuốc">
            {result.suggestions?.map(s=><button key={s.ingredient} disabled={busy}
              onClick={()=>void ask(s.ingredient,s.ingredient)}>{s.ingredient}</button>)}
            <button disabled={busy} onClick={()=>{setQ("");input.current?.focus()}}>Nhập lại tên</button>
          </div>}
          {result.citations.length>0&&<div className="luna-sources">{result.citations.map((c,j)=>
            <Reference key={c.chunk_id} citation={c} index={j}/>)}</div>}
          {result.citations.length>0&&<small>{result.disclaimer}</small>}
        </div>
      </div>)}
      {busy&&<div className="turn"><div className="question">{pending}</div>
        <div className="reply" role="status"><strong><LoaderCircle className="spin" size={17}/>Luna đang tra cứu…</strong></div>
      </div>}
      {error&&<div role="alert">{error} Bạn có thể gửi lại câu hỏi.</div>}
    </div>
    <div className="luna-bottom">
      {subject&&!busy&&<div className="luna-follow" aria-label={"Hỏi tiếp về "+subject}>
        {last?.topic&&<button onClick={()=>void ask("Nói rõ hơn")}><Sparkles size={14}/>Nói rõ hơn</button>}
        {Object.values(topics).map(v=><button key={v} onClick={()=>void ask(subject+" "+v)}>{v}</button>)}
      </div>}
      <form className="composer" onSubmit={e=>{e.preventDefault();void ask(q)}}>
        <input aria-label="Câu hỏi tư vấn" ref={input} maxLength={1000} autoComplete="off" enterKeyHint="send"
          value={q} readOnly={busy} placeholder="Nhập tên thuốc hoặc câu hỏi…" onChange={e=>setQ(e.target.value)}/>
        <button aria-label="Gửi câu hỏi" disabled={busy||!q.trim()}><SendHorizontal size={20}/></button>
      </form>
      <small><LockKeyhole size={12}/>Không nhập thông tin cá nhân hoặc đơn thuốc thật.</small>
    </div>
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
