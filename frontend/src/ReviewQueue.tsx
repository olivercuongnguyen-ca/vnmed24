import {useEffect,useState} from "react"
import {DraftEdits} from "./DraftEdits"
import {CheckCircle2,Circle} from "lucide-react"
import "./reviewQueue.css"

type Source={article:string,key:string,title:string,edition:string,label:string,spans:{id:number,page:number}[],body:string,flags:string[]}
const verdicts:Record<string,string>={AI_REVIEWED:"Đọc lại",NEEDS_DECISION:"Cần quyết định",REFERENCE_ONLY:"Chỉ tham khảo"}
type Assessment={verdict:string,reasons:string[],suggestion?:string,model:string,evidence:{difference?:string[],ocr?:string[][]}}
type Row={verdict?:string,id:number,title:string,topic:string,part:number,state:string,comparison:string,edition:string,legacy_id?:number,position:number}
type Queue={stats?:Record<string,number>,items:Row[],total:number,pending:number,approved:number,page:number,next_id:number|null}
type Decision=""|"source"|"edited"
type Item=Row & {ai?:Assessment,history:{action:string,before?:string,after?:string,note?:string,reference?:string,decision?:Decision}[],content:string,original:string,revision:number,source:Source,alternatives:Source[],publishable:boolean,needs_decision:boolean,suggested_notes:Record<string,string>}
type Props={request:(path:string,data?:object,method?:string)=>Promise<any>,refresh:()=>Promise<void>,showLibrary:()=>void}
const topics:Record<string,string>={usage:"Công dụng",contra:"Chống chỉ định",effects:"Tác dụng phụ",warnings:"Lưu ý",storage:"Bảo quản",administration:"Cách dùng",identity:"Nhận dạng",form:"Dạng thuốc",mechanism:"Dược lực học",kinetics:"Dược động học",pregnancy:"Mang thai",nursing:"Cho con bú",interactions:"Tương tác",overdose:"Quá liều",management:"Xử trí ADR",incompatible:"Tương kỵ"}
const statuses:Record<string,string>={MATCHED:"Trùng văn bản",DIFFERENT:"Khác văn bản",ONLY_2018:"Chỉ bản 2018",ONLY_2022:"Chỉ bản 2022",AMBIGUOUS:"Chưa rõ liên kết",OCR_ERROR:"Kiểm tra OCR",WRONG_TOPIC:"Gán sai chủ đề",LEGACY:"Đã ngừng sử dụng"}
const states:Record<string,string>={draft:"Nháp",changes:"Cần sửa"}

function Panel({src,other,pending}:{src?:Source,other?:Source,pending?:boolean}){
  if(!src)return <section>{pending?"Có nhiều đoạn phù hợp. Chọn nguồn đối chiếu để xem nội dung.":"Chưa tìm được đoạn tương ứng. Cần kiểm tra thủ công."}</section>
  const lines=new Set(other?.body.split("\n").map(s=>s.trim()))
  return <section style={{minWidth:0}}>
    <h3>{src.edition} · {src.title}</h3>
    <p>{src.label} · {src.edition==="2018"?"Văn bản PDF":"Bản OCR"}</p>
    <div className="actions">{src.spans.map(p=><a key={p.id} target="_blank" rel="noreferrer" href={"/api/v1/knowledge/"+p.id+"/scan"}>Trang {p.page} ↗</a>)}</div>
    {!!src.flags.length&&<p className="waiting">{src.flags.join(" · ")}</p>}
    <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:300,overflow:"auto"}}>{src.body.split("\n").map((s,i)=>
      <span key={i} style={{background:other&&!lines.has(s.trim())?"#fff0c5":undefined}}>{s+"\n"}</span>)}</pre>
  </section>
}

function initialDraft(data:Item){
  const last=data.history[data.history.length-1]
  const ref=data.alternatives.length===1?data.alternatives[0].key:
    data.alternatives.find(a=>a.key===last?.reference)?.key||""
  const fresh=data.publishable&&data.state!=="published"&&data.content===data.original&&
    data.history.every(h=>h.action==="changes"&&h.before===h.after)
  const body=(fresh&&data.ai?.suggestion)||data.content
  const note=last?.note||data.suggested_notes[ref]||""
  const decision:Decision=data.state==="draft"&&last?.reference===ref?last.decision||"":""
  return {body,note,ref,decision}
}

export function ReviewQueue({request,refresh,showLibrary}:Props){
  const [filters,setFilters]=useState({q:"",topic:"",comparison:"",state:"",verdict:""})
  const [applied,setApplied]=useState(filters)
  const [page,setPage]=useState(1)
  const [result,setResult]=useState<Queue>({items:[],total:0,pending:0,approved:0,page:1,next_id:null})
  const [item,setItem]=useState<Item>()
  const [body,setBody]=useState("")
  const [ref,setRef]=useState("")
  const [note,setNote]=useState("")
  const [decision,setDecision]=useState<Decision>("")
  const [verified,setVerified]=useState(false)
  const [quality,setQuality]=useState<{item:Item,body:string,warnings:string[]}>()
  const [qualityError,setQualityError]=useState(false)
  const [retry,setRetry]=useState(0)
  const initial=item&&initialDraft(item)
  const dirty=initial&&(initial.body!==body||initial.note!==note||initial.ref!==ref||initial.decision!==decision)
  const proposed=item?.suggested_notes[ref]||""
  function changeBody(value:string){
    setBody(value);setDecision("");setVerified(false);setMsg("");setError("")
  }
  function changeReference(next:string){
    if(!item||next===ref)return
    if(note&&note!==proposed&&!confirm("Đổi nguồn sẽ thay ghi chú hiện tại bằng gợi ý cho nguồn mới. Tiếp tục?"))return
    setRef(next);setNote(item.suggested_notes[next]||"");setDecision("")
    setVerified(false);setMsg("");setError("")
  }
  function changeNote(value:string){
    setNote(value);setDecision("");setVerified(false);setMsg("");setError("")
  }
  function chooseDecision(value:Decision){
    if(value===decision)return
    setDecision(value);setVerified(false);setMsg("");setError("")
  }
  const [busy,setBusy]=useState(false)
  const [msg,setMsg]=useState("")
  const [error,setError]=useState("")
  const alt=item?.alternatives.find(a=>a.key===ref)
  const needsSource=!!item?.alternatives.length&&!alt
  const canReview=item?.publishable&&item.state!=="published"&&item.ai?.verdict!=="REFERENCE_ONLY"
  const current=quality?.item===item&&quality?.body===body?quality:undefined
  useEffect(()=>{
    setQuality(undefined);setQualityError(false)
    if(!item||!canReview||body.trim().length<10||body.length>1500)return
    let live=true
    const timer=setTimeout(()=>{
      request("knowledge/drafts/"+item.id+"/quality",{content:body})
        .then(warnings=>{if(live)setQuality({item,body,warnings})})
        .catch(()=>{if(live)setQualityError(true)})
    },350)
    return ()=>{live=false;clearTimeout(timer)}
  },[item,body,canReview,request,retry])
  const blocker=needsSource?"Chọn một nguồn đối chiếu để điền ghi chú.":
    body.trim().length<10||body.length>1500?"Nội dung tiếng Việt cần từ 10 đến 1.500 ký tự.":
    !current?(qualityError?"Chưa kiểm tra được nội dung. Bạn vẫn có thể lưu nháp.":"Đang kiểm tra chất lượng đoạn…"):
    !note.trim()?"Điền kết quả đối chiếu hoặc dùng ghi chú đề xuất.":
    note.length>1000?"Rút gọn ghi chú còn tối đa 1.000 ký tự.":
    item?.needs_decision&&!decision?"Chọn cách xử lý trước khi ký.":""
  const base="knowledge/"
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError("");setMsg("")
    try{await fn()}catch(e){setError(e instanceof Error?e.message:"Không thể tải dữ liệu")}
    finally{setBusy(false)}
  }
  async function load(n:number,params=applied,resume?:number){
    const query=new URLSearchParams({...params,page:String(n)})
    if(resume!==undefined)query.set("resume",String(resume))
    const data:Queue=await request(base+"review-queue?"+query)
    setResult(data);setPage(data.page);setApplied(params)
    return data
  }
  useEffect(()=>{void run(async()=>{await load(1)})},[])
  async function open(id:number){
    const data:Item=await request(base+"drafts/"+id)
    const start=initialDraft(data)
    setItem(data);setBody(start.body);setNote(start.note);setRef(start.ref);setDecision(start.decision);setVerified(false)
  }
  async function save(changes:boolean){
    if(!item)return
    await request(base+"drafts/"+item.id,{content:body,revision:item.revision,changes,resolution:note,reference:ref,decision},"PUT")
    await open(item.id);await load(page);setMsg(changes?"Đã yêu cầu sửa.":"Đã lưu nháp.")
  }
  async function publish(){
    if(!item||busy||!canReview||blocker||!verified)return
    const s=item.source
    await request(base+s.spans[0].id+"/publish",{ingredient:s.title,topic:item.topic,content:body,verified,
      monograph:s.article,section:s.key,review_id:item.id,revision:item.revision,resolution:note,reference:ref,decision,
      quality_checked:!!current?.warnings.length&&verified})
    const position=result.items.find(r=>r.id===item.id)?.position??1
    setItem(undefined)
    setMsg("Đã duyệt "+s.title+" và đưa vào kho tri thức chuẩn.")
    const next=await load(page,applied,position-1)
    if(next.next_id!=null)await open(next.next_id)
    else setMsg("Đã duyệt "+s.title+". Không còn đoạn có thể ký trong bộ lọc này.")
    document.getElementById("queue-result")?.scrollIntoView({block:"start"})
    await refresh()
  }
  const ai=item?.ai
  const primary=item?.source.edition==="2018"
  return <div className="review-queue">
    <div id="queue-result">
      {msg&&<p role="status" className="ok">{msg}</p>}
      {!item&&error&&<p role="alert" className="waiting">{error}</p>}
    </div>
    {!item?<section><div className="row"><h2>Đối chiếu Dược thư</h2><small>{result.total} đoạn trong danh sách</small></div>
    <div className="actions chooser">
      {Object.entries({"":"Chưa duyệt",...verdicts}).map(([v,label])=>
        <button key={v} disabled={busy} aria-pressed={filters.verdict===v} onClick={()=>{
          const params={...filters,verdict:v};setFilters(params);void run(async()=>{await load(1,params)})
        }}>{label} {v?(result.stats?.[v]||0):result.pending}</button>)}
      <button type="button" disabled={busy} onClick={showLibrary}>Đã duyệt {result.approved}</button>
    </div>
    <form className="actions" onSubmit={e=>{e.preventDefault();void run(async()=>{await load(1,filters)})}}>
      <input aria-label="Tìm hoạt chất" placeholder="Ví dụ Ibuprofen" value={filters.q} onChange={e=>setFilters({...filters,q:e.target.value})}/>
      {([["topic","Chủ đề",topics],["comparison","Đối chiếu",statuses],["state","Trạng thái",states]] as const).map(([k,label,opts])=>
        <select key={k} aria-label={label} value={filters[k]} onChange={e=>setFilters({...filters,[k]:e.target.value})}>
          <option value="">{label}</option>{Object.entries(opts).map(([v,t])=><option key={v} value={v}>{t}</option>)}
        </select>)}
      <button className="solid" disabled={busy}>Tìm đoạn</button>
    </form>
    <div className="draft-grid">{result.items.map(r=><button key={r.id} disabled={busy} onClick={()=>void run(()=>open(r.id))}>
      {r.title} · {r.edition} · {topics[r.topic]} {r.legacy_id?"#"+r.legacy_id:"· "+r.part}
      <div>{r.verdict?verdicts[r.verdict]+" · ":""}{statuses[r.comparison]} · {states[r.state]}</div></button>)}</div>
    {!busy&&!result.total&&<p>Không còn đoạn phù hợp trong hàng chờ.</p>}
    <div className="actions"><button disabled={busy||page<=1} onClick={()=>void run(async()=>{await load(page-1)})}>Trước</button>
      {page} / {Math.max(1,Math.ceil(result.total/20))}
      <button disabled={busy||page*20>=result.total} onClick={()=>void run(async()=>{await load(page+1)})}>Tiếp</button></div></section>:
    <>
      <div className="row"><button disabled={busy} onClick={()=>{if(!dirty||confirm("Bỏ nội dung chưa lưu?")){setItem(undefined);setMsg("");setError("")}}}>← Hàng chờ</button>
        <small>{result.total} đoạn trong danh sách · Đã duyệt {result.approved}</small>
        <strong>{statuses[item.comparison]} · {states[item.state]}</strong></div>
      {item.alternatives.length>1&&<select disabled={busy} aria-label="Nguồn đối chiếu" value={ref} onChange={e=>changeReference(e.target.value)}>
        <option value="">Chọn đoạn đối chiếu</option>{item.alternatives.map(a=><option key={a.key} value={a.key}>{a.title} · {a.label} · {a.spans[0].page}</option>)}</select>}
      {ai&&<section className="ai-review">
        <h3>Sơ duyệt tự động · {verdicts[ai.verdict]}</h3>
        <ul>{ai.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul>
        {ai.evidence.difference&&<details open><summary>Điểm khác đầu tiên trong đề mục</summary>
          {ai.evidence.difference.map((line,i)=><p key={i}><b>{(i===0)===primary?"2018":"2022"}</b> … {line} …</p>)}
        </details>}
        {!!ai.evidence.ocr?.length&&<details open><summary>Cụm từ OCR cần đối chiếu với ảnh 2022</summary>
          {ai.evidence.ocr.map(([before,after],i)=><p key={i}>OCR “{before}” · Bản 2018 “{after}”</p>)}
        </details>}
        <small>Kết quả dựa trên nguồn gốc, không đánh giá phần sửa của dược sĩ.</small>
      </section>}
      <p>Màu vàng đánh dấu dòng khác nhau, kể cả khác cách xuống dòng. Mở từng trang để kiểm tra bản gốc.</p>
      <div className="split" id="compare-pages"><Panel src={primary?item.source:alt} other={primary?alt:item.source} pending={needsSource}/><Panel src={primary?alt:item.source} other={primary?item.source:alt} pending={needsSource}/></div>
      <section><h2>{item.source.title} · {topics[item.topic]} · {item.legacy_id?"Bản cũ #"+item.legacy_id:"Đoạn "+item.part}</h2>
        {!canReview&&<p className="waiting">Chỉ đối chiếu. Để xuất bản, chọn đoạn thuộc chủ đề tư vấn trong hàng chờ.</p>}
        <details open={!!item.legacy_id||item.original.length>1500}><summary>Nội dung ban đầu</summary><p>{item.original}</p></details>
        <form onSubmit={e=>{e.preventDefault();void run(publish)}}>
          <fieldset disabled={busy||item.state==="published"}>
          {canReview&&<DraftEdits
            key={item.id+"-"+item.revision} body={body} original={item.original}
            suggestion={ai?.suggestion} hints={primary?ai?.evidence.ocr??[]:[]}
            onChange={changeBody}/>}
          <label>Nội dung tiếng Việt · {body.length}/1500
            <textarea rows={8} value={body} maxLength={1500} required minLength={10} onChange={e=>changeBody(e.target.value)}/>
          </label>
          {canReview&&current&&current.warnings.length>0&&<div className="waiting" role="alert">
            <strong>Kiểm tra trước khi ký</strong>
            <ul>{current.warnings.map(w=><li key={w}>{w}</li>)}</ul>
            Chỉ xác nhận bên dưới sau khi đối chiếu lại các cảnh báo với bản gốc.
          </div>}
          {canReview&&qualityError&&<button type="button" onClick={()=>setRetry(n=>n+1)}>Kiểm tra lại nội dung</button>}
          <div className="actions">
            <button type="button" onClick={()=>void run(()=>save(false))}>Lưu nháp</button>
            <button type="button" onClick={()=>void run(()=>save(true))}>Yêu cầu sửa</button>
          </div>
          {msg&&<p className="ok">{msg}</p>}
          {canReview&&<>
            {item.alternatives.length>1&&<div className="source-picker" role="group" aria-label="Chọn đoạn đối chiếu">
              <strong>Chọn nguồn đối chiếu</strong>
              <p>Có {item.alternatives.length} đoạn cùng chủ đề. Chọn đoạn phù hợp để xem bản gốc và nhận ghi chú.</p>
              <div>{item.alternatives.map((a,i)=>
                <button key={a.key} type="button" aria-pressed={ref===a.key} onClick={()=>changeReference(a.key)}>
                  {ref===a.key?<CheckCircle2 size={19}/>:<Circle size={19}/>}
                  <span><strong>{a.edition} · Trang {a.spans[0].page} · Đoạn {i+1}</strong>
                  <small>{a.body.trim().replace(/\s+/g," ").slice(0,120)}{a.body.trim().length>120?"…":""}</small></span>
                </button>)}</div>
              {alt&&<div className="actions">
                <a href="#compare-pages">Xem hai bản cạnh nhau</a>
                {alt.spans.map(p=><a key={p.id} target="_blank" rel="noreferrer" href={"/api/v1/knowledge/"+p.id+"/scan"}>Mở ảnh gốc trang {p.page} ↗</a>)}
              </div>}
            </div>}
            <label>Kết quả đối chiếu và cách xử lý khác biệt
              <textarea rows={5} maxLength={1000} placeholder={needsSource?"Chọn nguồn đối chiếu để nhận gợi ý":"Nhập kết quả đối chiếu"} value={note} onChange={e=>changeNote(e.target.value)}/>
            </label>
            {proposed&&note===proposed?<small>Ghi chú được điền sẵn. Bạn có thể sửa nếu cần.</small>:
              proposed&&<button type="button" onClick={()=>{
                if(!note.trim()||confirm("Thay ghi chú đang soạn bằng ghi chú đề xuất?"))changeNote(proposed)
              }}>Dùng ghi chú đề xuất</button>}
            {item.needs_decision&&<div className="draft-edits" role="group" aria-label="Cách xử lý khác biệt">
              <strong>Chọn cách xử lý trước khi ký</strong>
              <div className="actions chooser">
                <button type="button" disabled={needsSource} aria-pressed={decision==="source"} onClick={()=>chooseDecision("source")}>{decision==="source"&&<CheckCircle2 size={17}/>}Giữ theo bản {item.source.edition}</button>
                <button type="button" disabled={needsSource} aria-pressed={decision==="edited"} onClick={()=>chooseDecision("edited")}>{decision==="edited"&&<CheckCircle2 size={17}/>}Dùng nội dung đã biên tập</button>
              </div>
              <small>Lựa chọn chỉ ghi nhận quyết định. Hệ thống sẽ dùng đúng nội dung trong ô tiếng Việt. Nếu chưa đủ căn cứ, chọn Yêu cầu sửa.</small>
            </div>}
            <label className="verify"><input type="checkbox" checked={verified} disabled={!!blocker} onChange={e=>setVerified(e.target.checked)} required/>Tôi đã kiểm tra bản gốc, quyền sử dụng, hoạt chất, dạng thuốc, đường dùng và đã xử lý mọi khác biệt.</label>
            <p aria-live="polite" id="sign-reason" className={blocker||!verified?"waiting":"ok"}>
              {blocker||(!verified?"Đánh dấu xác nhận sau khi kiểm tra xong để mở nút ký.":"Đã đủ các bước để ký duyệt.")}
            </p>
            <button type="submit" className="solid" aria-describedby="sign-reason" disabled={!!blocker||!verified}>Ký duyệt và kích hoạt</button>
          </>}
          {error&&<p role="alert" className="waiting">{error}</p>}
          </fieldset>
        </form>
      </section>
    </>}
  </div>
}
