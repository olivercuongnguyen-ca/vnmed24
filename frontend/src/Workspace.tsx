import {useEffect, useRef, useState, type FormEvent} from "react"
import "./workspace.css"

type User={email:string,role:"PHARMACIST"|"BUYER"}
type Rx={id:number,state:string,revision:number,edit_version:number,reason?:string,draft?:Line[],lines?:Line[],original?:{status:string,warnings:string[],data:{medications:unknown[]}},history?:unknown[]}
type Line={drug_name:string,strength:string,form:string,route:string,package_count:string,instructions:string,sku?:string|null}
type Product={sku:string,name:string,strength:string,form:string,packaging:string,registration:string,reason?:string,variants?:{sku:string}[]}
type Result={warning?:string,product?:Product,choices?:Product[],suggestions?:Product[]}
type Doc={id:number,title:string,version:string,edit_version:number,source_url:string,license:string,approved_at?:string,withdrawn_at?:string,normalized_ingredient:string,form:string,strength:string,sections:{topic:string,excerpt:string,body:string}[]}
type Reply={answer:string,reason_code:string,citations:{citation_id:string,title:string,source_url:string,source_version:string,excerpt:string}[]}
const labels={drug_name:"Tên thuốc",strength:"Hàm lượng",form:"Dạng bào chế",route:"Đường dùng",package_count:"SL và đơn vị",instructions:"Hướng dẫn trên đơn"}
const blank:Line={drug_name:"",strength:"",form:"",route:"",package_count:"",instructions:""}
const state:Record<string,string>={READING:"Đang đọc ảnh",REVIEW:"Chờ dược sĩ",APPROVED:"Đã duyệt",NEEDS_INFO:"Cần bổ sung",REJECTED:"Đã từ chối"}
let token=sessionStorage.getItem("vnmed-session")||""
async function api(path:string,method="GET",body?:unknown) {
  const image=body instanceof Blob
  const r=await fetch("/api/v1/"+path,{method,cache:"no-store",headers:{Authorization:"Bearer "+token,
    "Content-Type":image?body.type:"application/json"},body:image?body:JSON.stringify(body)})
  if(!r.ok){
    if(r.status===401 && token){sessionStorage.removeItem("vnmed-session");location.reload()}
    const message=(await r.json().catch(()=>null))?.detail
    throw Error(typeof message==="string"?message:"Không thể xử lý. Kiểm tra dữ liệu và thử lại.")
  }
  return r.headers.get("content-type")?.startsWith("image/")?r.blob():r.json()
}
function useAction(){
  const [error,setError]=useState(""),[busy,setBusy]=useState(false)
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError("")
    try{await fn()}catch(e){setError(e instanceof Error?e.message:"Lỗi kết nối")}finally{setBusy(false)}
  }
  return {run,busy,notice:error?<p role="alert">{error}</p>:busy?<p role="status">Đang xử lý…</p>:null}
}
export function Workspace(){
  const [user,setUser]=useState<User>(),[tab,setTab]=useState("Đơn thuốc")
  const [health,setHealth]=useState<{embedding:boolean,vlm:boolean,approved:number,generator:string}>()
  const {run,busy,notice}=useAction()
  useEffect(()=>{if(token)void run(async()=>setUser(await api("auth/me")))},[])
  useEffect(()=>{api("health/ai").then(setHealth).catch(()=>setHealth(undefined))},[user,tab])
  const staff=user?.role==="PHARMACIST"
  function login(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const body=Object.fromEntries(new FormData(e.currentTarget))
    void run(async()=>{
      const u=await api("auth/login","POST",body)
      token=u.token;sessionStorage.setItem("vnmed-session",token);setUser(u)
    })
  }
  return <div className="oms">
    <header><div><b><i>+</i> VNMED<span>24</span></b><a href="/medicines">Tra cứu DAV ↗</a>
      {user&&<><small>{staff?"Dược sĩ":"Khách hàng"} · {user.email}</small>
        <button onClick={()=>void run(async()=>{await api("auth/logout","POST");sessionStorage.removeItem("vnmed-session");location.reload()})}>Đăng xuất</button></>}
    </div></header>
    <main>
      {!user?<section className="signin"><p className="label">QUẢN LÝ ĐƠN THUỐC</p><h1>Đăng nhập</h1>
        <form onSubmit={login}><label>Email<input required name="email" type="email" autoComplete="username"/></label>
        <label>Mật khẩu<input required name="password" type="password" autoComplete="current-password"/></label>
        <button disabled={busy} className="primary">Đăng nhập</button></form></section>:
        <><nav>{["Đơn thuốc","Hỏi đáp",...(staff?["Nguồn kiến thức"]:[])].map(t=>
          <button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</nav>
          {tab==="Đơn thuốc"?<Orders staff={staff}/>:tab==="Hỏi đáp"?<Chat/>:<Knowledge/>}</>}
      {notice}
      <footer>Thử nghiệm · Chỉ dùng đơn giả lập, không nhập thông tin bệnh nhân.<br/>
      {health?`Đọc ảnh ${health.vlm?"sẵn sàng":"gián đoạn"} · BGE-M3 ${health.embedding?"sẵn sàng":"gián đoạn"} · ${health.approved} nguồn đã duyệt · ${health.generator}`:"Đang kiểm tra kết nối AI"}</footer>
    </main>
  </div>
}

function Upload({send}:{send:(f:Blob)=>Promise<void>}){
  const [file,select]=useState<Blob>(),[url,setUrl]=useState(""),[camera,setCamera]=useState(false)
  const video=useRef<HTMLVideoElement>(null)
  const {run,busy,notice}=useAction()
  useEffect(()=>{
    function paste(e:ClipboardEvent){const f=e.clipboardData?.files[0];if(f)select(f)}
    window.addEventListener("paste",paste);return ()=>window.removeEventListener("paste",paste)
  },[])
  useEffect(()=>{if(file){const u=URL.createObjectURL(file);setUrl(u);return ()=>URL.revokeObjectURL(u)}},[file])
  useEffect(()=>{
    if(!camera)return
    let stop=false,stream:MediaStream|undefined
    void run(async()=>{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}})
      if(stop)stream.getTracks().forEach(t=>t.stop())
      else if(video.current)video.current.srcObject=stream
    })
    return ()=>{stop=true;stream?.getTracks().forEach(t=>t.stop())}
  },[camera])
  return <div className="drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();select(e.dataTransfer.files[0])}}>
    <label>Tải, kéo thả hoặc dán ảnh đơn giả lập · JPEG/PNG tối đa 10 MB
    <input type="file" accept="image/png,image/jpeg" onChange={e=>select(e.target.files?.[0])}/></label>
    <button onClick={()=>setCamera(!camera)}>{camera?"Tắt camera":"Mở camera"}</button>
    {camera&&<><video autoPlay playsInline muted ref={video}/><button onClick={()=>{
      const v=video.current;if(!v?.videoWidth)return
      const canvas=document.createElement("canvas");canvas.width=v.videoWidth;canvas.height=v.videoHeight
      canvas.getContext("2d")?.drawImage(v,0,0)
      canvas.toBlob(b=>{if(b){select(b);setCamera(false)}},"image/jpeg",.96)
    }}>Chụp ảnh</button></>}
    {file&&<><img src={url} alt="Xem trước"/><button className="primary" disabled={busy} onClick={()=>void run(async()=>{await send(file);select(undefined)})}>Gửi ảnh đơn</button></>}
    {notice}</div>
}

function Orders({staff}:{staff:boolean}){
  const [list,setList]=useState<Rx[]>([]),[rx,setRx]=useState<Rx>()
  const {run,notice}=useAction()
  async function refresh(id?:number){
    setList(await api("prescriptions"))
    if(id)setRx(await api("prescriptions/"+id))
  }
  useEffect(()=>{void run(()=>refresh())},[])
  useEffect(()=>{if(rx?.state==="READING"){const id=setTimeout(()=>void run(()=>refresh(rx.id)),4000);return ()=>clearTimeout(id)}},[rx])
  const path="prescriptions/"+rx?.id
  return <><section><div className="row"><h2>{staff?"Hàng đợi duyệt":"Đơn của tôi"}</h2>
    <button onClick={()=>void run(()=>refresh(rx?.id))}>Làm mới</button></div>
    {!staff&&<Upload send={async f=>refresh((await api("prescriptions","POST",f)).id)}/>}
    <div className="queue">{list.map(r=><button key={r.id} aria-pressed={rx?.id===r.id} onClick={()=>void run(()=>refresh(r.id))}>#{r.id} · {state[r.state]}</button>)}</div>
    {notice}</section>
    {rx&&<section key={[rx.id,rx.state,rx.revision,rx.edit_version].join("-")}><h2>Đơn #{rx.id} · {state[rx.state]}</h2>
      <p>Phiên bản {rx.revision} {rx.reason&&" · "+rx.reason}</p>
      {staff&&rx.state==="READING"&&<button onClick={()=>void run(async()=>{
        await api(path+"/manual","POST",{revision:rx.revision,edit_version:rx.edit_version});await refresh(rx.id)
      })}>Dừng chờ và nhập tay</button>}
      {!staff&&rx.state==="NEEDS_INFO"&&<Upload send={async f=>{
        await api(path+"/attachments?revision="+rx.revision+"&edit_version="+rx.edit_version,"POST",f);await refresh(rx.id)
      }}/>}
      {rx.lines?.map((l,i)=><p key={i}>{[l.drug_name,l.strength,l.form,l.route,l.package_count,l.instructions].filter(Boolean).join(" · ")}</p>)}
      {staff&&rx.state!=="READING"&&<Review rx={rx} reload={()=>refresh(rx.id)}/>}
    </section>}</>
}

function Review({rx,reload}:{rx:Rx,reload:()=>Promise<void>}){
  const {run,notice,busy}=useAction()
  const [img,setImg]=useState(""),[lines,setLines]=useState<Line[]>(rx.draft?.length?rx.draft:[blank])
  const [found,setFound]=useState<Result[]>([]),[reason,setReason]=useState(""),[dirty,mark]=useState(false)
  const path="prescriptions/"+rx.id+"/"
  const v={revision:rx.revision,edit_version:rx.edit_version}
  useEffect(()=>{
    let url="",closed=false
    void run(async()=>{const blob=await api(path+"image?revision="+rx.revision)
      if(!closed){url=URL.createObjectURL(blob);setImg(url)}})
    return ()=>{closed=true;if(url)URL.revokeObjectURL(url)}
  },[])
  function update(next:Line[]){setLines(next);mark(true);setFound([])}
  function change(i:number,line:Line){update(lines.map((l,j)=>j===i?line:l))}
  function submit(action:string){void run(async()=>{
    if(action==="check"){setFound(await api(path+action,"POST",{...v,lines}));return}
    const body=action==="draft"?{...v,lines}:action==="approve"?v:{...v,reason}
    await api(path+action,action==="draft"?"PATCH":"POST",body)
    await reload()
  })}
  return <><div className="review"><div>{img&&<img src={img} alt="Ảnh đơn gốc"/>}
    <details><summary>Trích xuất gốc · {rx.original?.status||"Nhập tay"}</summary><pre>{JSON.stringify(rx.original,null,2)}</pre></details>
    <details><summary>Lịch sử chỉnh sửa</summary><pre>{JSON.stringify(rx.history,null,2)}</pre></details></div>
    {rx.state==="REVIEW"&&<fieldset disabled={busy}>
      <p>Đối chiếu từng dòng với ảnh. Để trống trường không rõ. Chọn đúng quy cách trước khi lưu và duyệt.</p>
      {lines.map((l,i)=>{
        const r=found[i]
        const options=r?.product?[r.product]:r?.choices||[]
        return <div className="entry" key={i}>
          <strong>Dòng {i+1} · {l.sku?"Đã chọn DAV":"Chưa chọn"}</strong>
          <div className="fields">{(Object.keys(labels) as (keyof typeof labels)[]).map(k=>
            <label key={k}>{labels[k]}<input value={l[k]} onChange={e=>change(i,{...l,[k]:e.target.value,sku:k==="instructions"?l.sku:null})}/></label>)}</div>
          <button onClick={()=>update(lines.filter((_,j)=>i!==j))}>Bỏ dòng</button>
          {r&&<p>{r.warning||(!options.length?"Chưa khớp DAV. Kiểm tra lại tên và hàm lượng.":"Chọn bản ghi DAV")}</p>}
          {options.map(p=><button className="pick" key={p.sku} onClick={()=>change(i,{...l,drug_name:p.name,strength:p.strength,form:p.form,sku:p.sku})}>
            {p.name} · {p.strength} · {p.form} · {p.packaging} · {p.registration}<br/>{p.reason}</button>)}
          {r?.suggestions?.map(p=><p key={p.sku}>Chỉ đối chiếu · {p.name} · {p.strength} · {p.form} · {p.reason}</p>)}
        </div>})}
      <button onClick={()=>update([...lines,blank])}>Thêm dòng</button>
      <button onClick={()=>submit("check")}>Đối chiếu DAV</button>
      <button disabled={!lines.length} onClick={()=>submit("draft")}>Lưu nháp</button>
      <button className="primary" disabled={!img||dirty||!lines.length||lines.some(l=>!l.sku)} onClick={()=>submit("approve")}>Duyệt đơn</button>
      <label>Lý do yêu cầu bổ sung hoặc từ chối<textarea value={reason} onChange={e=>setReason(e.target.value)}/></label>
      <button disabled={!reason.trim()} onClick={()=>submit("request-info")}>Yêu cầu bổ sung</button>
      <button disabled={!reason.trim()} onClick={()=>submit("reject")}>Từ chối</button>
    </fieldset>}</div>{notice}</>
}

function Chat(){
  const {run,busy,notice}=useAction()
  const [orders,setOrders]=useState<Rx[]>([]),[id,choose]=useState(""),[q,ask]=useState(""),[answer,show]=useState<Reply>()
  useEffect(()=>{void run(async()=>setOrders((await api("prescriptions")).filter((r:Rx)=>r.state==="APPROVED")))},[])
  return <section><h2>Hỏi đáp có nguồn</h2>
    <p>Tra cứu công dụng hoặc bảo quản. Khi chọn đơn, chỉ các thuốc đã được duyệt trong đơn đó được dùng để trả lời.</p>
    <fieldset disabled={busy}><label>Phạm vi<select value={id} onChange={e=>{choose(e.target.value);show(undefined)}}>
      <option value="">Tra cứu chung</option>{orders.map(r=><option key={r.id} value={r.id}>Đơn #{r.id} · phiên bản {r.revision}</option>)}
    </select></label>
    <label>Câu hỏi<textarea placeholder="Paracetamol có công dụng gì?" value={q} onChange={e=>{ask(e.target.value);show(undefined)}}/></label>
    <button className="primary" disabled={!q.trim()} onClick={()=>void run(async()=>show(await api("chat/query","POST",{request_id:crypto.randomUUID(),question:q,prescription_id:id?Number(id):undefined})))}>
      Gửi câu hỏi</button></fieldset>{notice}
    {answer&&<article><p>{answer.answer}</p>{answer.citations.map(c=><details key={c.citation_id}><summary>{c.citation_id} · {c.title}</summary>
      <p>{c.excerpt}</p><a target="_blank" rel="noreferrer" href={c.source_url}>{c.source_version} ↗</a></details>)}</article>}
  </section>
}

function Knowledge(){
  const [docs,setDocs]=useState<Doc[]>([]),[id,select]=useState(0)
  const {run,busy,notice}=useAction()
  const load=async()=>setDocs(await api("knowledge"))
  useEffect(()=>{void run(load)},[])
  const d=docs.find(x=>x.id===id)
  return <section><h2>Nguồn kiến thức</h2>
    <select aria-label="Tài liệu" disabled={busy} value={id} onChange={e=>select(Number(e.target.value))}>
      <option value="">Chọn tài liệu ({docs.length})</option>{docs.map(x=><option key={x.id} value={x.id}>
        {x.withdrawn_at?"Đã thu hồi":x.approved_at?"Đã duyệt":"Nháp"} · {x.normalized_ingredient} · {x.strength}</option>)}
    </select>
    {d&&<form key={d.id+"-"+d.edit_version} onSubmit={e=>{
      e.preventDefault()
      const f=new FormData(e.currentTarget)
      void run(async()=>{
        await api("knowledge/"+d.id+"/approve","POST",{edit_version:d.edit_version,verified:f.has("verify"),
          medicine_id:Number(f.get("dav")),sections:Object.fromEntries(d.sections.map(s=>[s.topic,f.get(s.topic)]))})
        await load()
      })
    }}>
      <h3>{d.title} · {d.form}</h3><a href={d.source_url} target="_blank" rel="noreferrer">{d.license} · {d.version} ↗</a>
      <fieldset disabled={busy||!!d.approved_at}>
        {d.sections.map(s=><div key={s.topic}><details><summary>Đối chiếu trích đoạn gốc · {s.topic}</summary><p>{s.excerpt}</p></details>
          <label>{s.topic==="usage"?"Công dụng":"Bảo quản"} · Nội dung tiếng Việt<textarea required rows={5} name={s.topic} defaultValue={s.body}/></label></div>)}
        <DavSelect key={id} ingredient={d.normalized_ingredient}/>
        <label><input type="checkbox" name="verify" required/> Tôi đã đối chiếu nguồn, giấy phép, hoạt chất, hàm lượng và dạng thuốc của sản phẩm DAV.</label>
        <button className="primary">Duyệt và lập chỉ mục</button>
      </fieldset>
      {d.approved_at&&!d.withdrawn_at&&<button type="button" disabled={busy} onClick={()=>void run(async()=>{
        await api("knowledge/"+id+"/withdraw?edit_version="+d.edit_version,"POST");await load()
      })}>Thu hồi tài liệu</button>}
    </form>}{notice}</section>
}

function DavSelect({ingredient}:{ingredient:string}){
  const [text,search]=useState(ingredient),[items,setItems]=useState<{id:number,name:string,strength:string,form:string,registration:string}[]>([])
  const {run,notice}=useAction()
  return <><label>Tìm thuốc DAV<input value={text} onChange={e=>{search(e.target.value);setItems([])}}/></label>
    <button type="button" onClick={()=>void run(async()=>setItems((await api("medicines?q="+encodeURIComponent(text)+"&limit=100")).items))}>Tìm trong DAV</button>
    <select required aria-label="Liên kết thuốc DAV" name="dav" defaultValue=""><option value="">Chọn sản phẩm DAV</option>
      {items.map(x=><option key={x.id} value={x.id}>{x.name} · {x.strength} · {x.form} · {x.registration}</option>)}
    </select>{notice}</>
}

