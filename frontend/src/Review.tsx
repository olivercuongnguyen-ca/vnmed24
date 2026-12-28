import {Orders,submitDraft} from "./Orders"
import {Consult} from "./Consult"
import {useEffect, useState} from "react"
import "./review.css"

type User={role:string,display_name:string}
type Summary={id:number,version:number,created_at:string}
type Fields={drug_name:string,strength:string,form:string,route:string,package_count:string}
type Line=Fields & {sku:string|null,uncertain:boolean}
type Draft=Summary & {lines:Line[]}
type Item={sku:string,name:string,strength:string,form:string,ingredient:string,registration:string,packaging:string,manufacturer:string,reason?:string}
type Result={status:string,choices?:Item[],product?:Item,suggestions?:Item[],warning?:string}
type Med=Item & {id:number,classification:string,packages:{sku_code:string,pack:string,unit:string,wholesale:number,declared_at:string,url:string}[]}
type Page={items:Med[],page:number,total:number}
const base="/api/v1/"
const fields:Record<keyof Fields,string>={drug_name:"Tên thuốc",strength:"Hàm lượng",form:"Dạng bào chế",route:"Đường dùng",package_count:"Số lượng và đơn vị"}
const empty:Line={drug_name:"",strength:"",form:"",route:"",package_count:"",uncertain:true,sku:null}
const fmt=(n:number)=>n.toLocaleString("vi-VN")
const stamp=(s:string)=>new Date(s).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"})
async function api(path:string,method="GET",data?:unknown){
  const isFile=data instanceof File
  const res=await fetch(base+path,{method,cache:"no-store",headers:data?{"Content-Type":isFile?data.type:"application/json"}:{},
    body:isFile?data:JSON.stringify(data)})
  const out=await res.json().catch(()=>null)
  if(!res.ok) throw new Error(out?.error?.message||out?.detail||"Không kết nối được API. Vui lòng thử lại.")
  return out
}

export function Review(){
  const [user,setUser]=useState<User>()
  const [busy,setBusy]=useState("Đang mở phiên…")
  const [error,setError]=useState("")
  const [tab,setTab]=useState(location.pathname.startsWith("/consult")?"consult":location.pathname.startsWith("/medicines")?"dav":"rx")
  const [recent,setRecent]=useState<Summary[]>([])
  const [draft,setDraft]=useState<Draft>()
  const [file,setFile]=useState<File>()
  const [preview,setPreview]=useState("")
  const [results,setResults]=useState<Result[]>([])
  const [notice,setNotice]=useState("")
  const [dirty,setDirty]=useState(false)
  const [order,setOrder]=useState<number>()
  const staff=user?.role==="PHARMACIST"
  const rx="prescriptions"
  async function run(label:string,fn:()=>Promise<void>){
    setBusy(label); setError(""); setNotice("")
    try{await fn()}catch(e){setError(e instanceof Error?e.message:"Không thực hiện được yêu cầu.")}
    finally{setBusy("")}
  }
  const refresh=async()=>setRecent(await api(rx))
  useEffect(()=>{
    void run("Đang mở phiên…",async()=>{
      const session=await fetch(base+"me",{cache:"no-store"})
      if(session.ok){const u=await session.json();setUser(u);if(u.role==="SHIPPER")setTab("orders");else if(tab==="rx")await refresh()}
    })
  },[])
  useEffect(()=>{
    const url=file?URL.createObjectURL(file):""
    setPreview(url)
    return ()=>{if(url) URL.revokeObjectURL(url)}
  },[file])
  function changeTab(next:string){
    setTab(next);setNotice("");setError("")
    if(next==="rx"&&user)void run("Đang mở đơn…",refresh)
    history.replaceState(null,"",next==="consult"?"/consult":next==="dav"?"/medicines":"/")
  }
  function show(value?:Draft){
    setDraft(value);setResults([]);setDirty(false);setFile(undefined)
  }
  function allowLeave(){return !dirty||confirm("Bỏ các chỉnh sửa chưa lưu?")}
  function login(username:string){
    void run("Đang đăng nhập…",async()=>{
      const u=(await api("sessions","POST",{username})).user
      setUser(u)
      if(u.role==="SHIPPER")setTab("orders");else if(tab==="rx")await refresh()
    })
  }
  function update(lines:Line[]){
    if(!draft)return
    setDraft({...draft,lines});setDirty(true);setResults([]);setNotice("")
  }
  function submit(save:boolean){
    if(!draft)return
    void run(save?"Đang lưu…":"Đang đối chiếu từng dòng với DAV…",async()=>{
      const path=rx+"/"+draft.id
      const body={version:draft.version,lines:draft.lines}
      if(save){
        show(await api(path,"PUT",body));setNotice("Đã lưu bản nháp. Chưa tạo đơn bán.");await refresh()
      }else setResults(await api(path+"/check","POST",body))
    })
  }
  return <div className="review">
    <header><div><b><i>+</i> VNMED<span>24</span></b>
      <nav><button disabled={!!busy} aria-pressed={tab==="orders"} onClick={()=>allowLeave()&&changeTab("orders")}>Giao dịch</button>{user?.role!=="SHIPPER"&&<><button disabled={!!busy} aria-pressed={tab==="rx"} onClick={()=>changeTab("rx")}>Đơn thuốc</button>
        <button disabled={!!busy} aria-pressed={tab==="consult"} onClick={()=>changeTab("consult")}>Tư vấn thuốc</button>
        <button disabled={!!busy} aria-pressed={tab==="dav"} onClick={()=>changeTab("dav")}>Tra cứu DAV</button></>}</nav>
      {user?<button disabled={!!busy} onClick={()=>allowLeave()&&void run("Đang thoát…",async()=>{
        await api("sessions/current","DELETE");show();setUser(undefined);setOrder(undefined);setRecent([]);setTab("rx")
      })}>{user.display_name} · Đăng xuất</button>:<small>Thử nghiệm nội bộ</small>}
    </div></header>
    <main>
      <div className="row"><p className="label">VNMED24 / {tab==="consult"?"KHO TRI THỨC":tab==="dav"?"DANH MỤC DAV":staff?"DƯỢC SĨ":"KHÁCH HÀNG"}</p><a href="/?health">Trạng thái hệ thống ↗</a></div>
      <h1>{tab==="orders"?"Quản lý giao dịch":tab==="consult"?"Tư vấn thuốc":tab==="dav"?"Tra cứu thuốc":staff?"Đối chiếu đơn thuốc":"Gửi ảnh đơn thuốc"}</h1>
      {busy&&<p role="status" className="ok">{busy}</p>}
      {error&&<p role="alert" className="waiting">{error}</p>}
      {notice&&<p role="status" className="ok">{notice}</p>}
      {tab==="dav"?<Catalog/>:!user?<section className="welcome">
        <div><h2>Chọn tài khoản thử nghiệm</h2><p>{tab==="consult"?"Khách hàng và dược sĩ có thể đặt câu hỏi. Dược sĩ kiểm tra và duyệt nguồn trước khi sử dụng.":"Khách hàng gửi ảnh và xem bản nháp. Dược sĩ đối chiếu ảnh gốc với danh mục DAV."}</p>
          <div className="actions">{[["buyer_a","Khách A"],["buyer_b","Khách B"],["pharmacist","Dược sĩ"],["shipper","Giao hàng"]].map(([id,name])=>
            <button disabled={!!busy} className={id==="buyer_a"?"solid":""} key={id} onClick={()=>login(id)}>{name}</button>)}</div></div>
        <div className="hint">Chỉ dùng ảnh đơn giả lập.<br/>Không gửi thông tin bệnh nhân thật.</div>
      </section>:tab==="orders"?<Orders role={user.role} initial={order}/>:tab==="consult"?<Consult staff={staff}/>:<>
        <section className="queue">
          <div className="row"><h2>{staff?"Danh sách bản nháp":"Đơn của tôi"}</h2>
          <button disabled={!!busy} onClick={()=>void run("Đang tải…",refresh)}>↻ Làm mới</button></div>
          <div className="actions">{!staff&&<button disabled={!!busy} aria-pressed={!draft} onClick={()=>{show();setError("");setNotice("")}}>＋ Gửi ảnh mới</button>}
          {recent.map(r=><button key={r.id} disabled={!!busy} aria-pressed={draft?.id===r.id}
            onClick={()=>allowLeave()&&void run("Đang mở…",async()=>show(await api(rx+"/"+r.id)))}>#{r.id} · {stamp(r.created_at)} · v{r.version}</button>)}
          {staff&&!recent.length&&<p>Chưa có ảnh từ khách hàng.</p>}</div>
        </section>
        {!staff&&!draft&&<section className="upload">
          <h2>Ảnh đơn giả lập</h2><p>Chụp đủ một trang, thẳng và rõ nét. JPEG hoặc PNG, tối đa 10 MB.</p>
          <input aria-label="Chọn ảnh đơn" type="file" accept="image/png,image/jpeg" disabled={!!busy} onChange={e=>{
            const f=e.target.files?.[0];setError("");setFile(undefined)
            if(f&&(!["image/png","image/jpeg"].includes(f.type)||f.size>10000000))setError("Chọn ảnh JPEG hoặc PNG tối đa 10 MB.")
            else setFile(f)
          }}/>
          {preview&&<img src={preview} alt="Xem trước đơn"/>}
          <button className="solid" disabled={!file||!!busy} onClick={()=>void run("Đang đọc ảnh bằng VLM và OCR…",async()=>{
            show(await api(rx,"POST",file));setNotice("Đã gửi bản nháp để dược sĩ kiểm tra.");await refresh()
          })}>Gửi ảnh và đọc đơn</button>
        </section>}
        {draft&&!staff&&<section><button className="solid" disabled={!!busy} onClick={()=>void run("Đang chuyển dược sĩ…",async()=>{
          const item=await submitDraft(draft.id,draft.version)
          setOrder(item.id);changeTab("orders")
        })}>Gửi nháp #{draft.id} để duyệt</button></section>}
        {draft&&<div className="split">
          <section className="source"><div className="row"><h2>Ảnh gốc #{draft.id}</h2><a href={base+rx+"/"+draft.id+"/image"} target="_blank" rel="noreferrer">Phóng to ↗</a></div>
            <img alt="Ảnh đơn thuốc" src={base+rx+"/"+draft.id+"/image"}/><small>Bản nháp v{draft.version} · {stamp(draft.created_at)}</small></section>
          <div><div className="row"><h2>{draft.lines.length} dòng thuốc</h2><small>{dirty?"Chưa lưu":"Bản nháp · Chưa bán"}</small></div>
          {draft.lines.map((line,i)=>{
            const result=results[i]
            const choices=result?.product?[result.product]:result?.choices||[]
            return <section className="line" key={i}>
              <div className="row"><h3>Thuốc {i+1}</h3>
              {line.uncertain&&<small className="flag">AI chưa đọc rõ</small>}
              {staff&&<button disabled={!!busy||draft.lines.length===1} onClick={()=>update(draft.lines.filter((_,j)=>i!==j))}>Bỏ dòng</button>}</div>
              <div className="fields">{(Object.keys(fields) as (keyof Fields)[]).map(k=><label key={k}>{fields[k]}
                <input value={line[k]} readOnly={!staff} disabled={!!busy} placeholder="Chưa rõ" maxLength={k==="package_count"?32:255}
                  onChange={e=>update(draft.lines.map((l,j)=>j===i?{...l,[k]:e.target.value,sku:null}:l))}/></label>)}</div>
              {line.sku&&<div className="row"><small>Đã chọn {line.sku}</small>{staff&&<button disabled={!!busy} onClick={()=>update(draft.lines.map((l,j)=>j===i?{...l,sku:null}:l))}>Bỏ chọn</button>}</div>}
              {result&&<div className="matches">
                <h3>{result.status==="MATCHED"?"Khớp DAV":result.status==="NOT_FOUND"?"Chưa khớp DAV":"Cần đối chiếu"}</h3>
                {result.warning&&<p>{result.warning}</p>}
                {choices.length>0&&<label>Quy cách DAV
                  <select disabled={!!busy} value={line.sku||""} onChange={e=>{
                    setDraft({...draft,lines:draft.lines.map((l,j)=>i===j?{...l,sku:e.target.value||null}:l)})
                    setDirty(true)
                  }}><option value="">Chọn sau khi so với ảnh</option>{choices.map(c=><option key={c.sku} value={c.sku}>{c.name} · {c.strength} · {c.form} · {c.packaging} · {c.registration}</option>)}</select></label>}
                {choices.filter(c=>c.sku===line.sku||choices.length===1).map(c=><p key={c.sku}>{c.name} · {c.ingredient} · {c.strength} · {c.form} · {c.packaging} · {c.manufacturer} · {c.registration}</p>)}
                {result.suggestions?.map(c=><p key={c.sku}>Chỉ tham khảo · {c.name} {c.strength} · {c.form} · {c.reason} · {c.registration}</p>)}
              </div>}
            </section>
          })}
          {staff&&<div className="actions tools"><button disabled={!!busy||draft.lines.length>=30} onClick={()=>update([...draft.lines,empty])}>＋ Thêm dòng</button>
            <button disabled={!!busy} onClick={()=>submit(false)}>Đối chiếu DAV</button>
            <button className="solid" disabled={!dirty||!!busy} onClick={()=>submit(true)}>Lưu bản nháp</button></div>}
          </div>
        </div>}
      </>}
      <footer>Môi trường local · Chỉ dùng dữ liệu giả lập · Chưa tạo đơn bán hàng.</footer>
    </main>
  </div>
}

function Catalog(){
  const [q,setQ]=useState("")
  const [query,setQuery]=useState("")
  const [stats,setStats]=useState<{medicines:number,skus:number}>()
  const [page,setPage]=useState<Page>()
  const [selected,setSelected]=useState<Med>()
  const [error,setError]=useState("")
  const [busy,setBusy]=useState(false)
  async function load(text:string,num=1,id?:number){
    setBusy(true);setError("");setSelected(undefined)
    try{
      if(id)setSelected(await api("medicines/"+id))
      else{
        setPage(undefined)
        const [s,p]=await Promise.all([api("medicines/stats"),api("medicines?q="+encodeURIComponent(text)+"&limit=10&page="+num)])
        setStats(s);setPage(p);setQuery(text)
      }
    }catch{setError("Không thể tải danh mục. Hãy thử lại.")}
    finally{setBusy(false)}
  }
  useEffect(()=>{void load("")},[])
  return <>
    <section>
      <form className="actions" onSubmit={e=>{e.preventDefault();void load(q.trim())}}>
        <input placeholder="Tên thuốc, hoạt chất hoặc số đăng ký" aria-label="Từ khóa DAV" value={q} maxLength={150} onChange={e=>setQ(e.target.value)}/>
        <button disabled={busy} className="solid">Tìm thuốc</button>
      </form>
      {stats&&<p>{fmt(stats.medicines)} thuốc · {fmt(stats.skus)} quy cách · Danh mục kê khai DAV, không phản ánh tồn kho.</p>}
    </section>
    {error&&<p className="waiting" role="alert">{error}</p>}
    {busy&&<p role="status">Đang tra cứu…</p>}
    {page&&<section className="catalog">
      <div className="row"><h2>{fmt(page.total)} kết quả</h2><small>Trang {page.page} / {Math.max(1,Math.ceil(page.total/10))}</small></div>
      {page.items.map(m=><article key={m.id}>
        <div className="row"><div><h3>{m.name} · {m.strength}</h3><p>{m.ingredient} · {m.form}</p>
          <small>SĐK {m.registration} · {m.manufacturer}</small></div>
          <button disabled={busy} onClick={()=>selected?.id===m.id?setSelected(undefined):void load(query,page.page,m.id)}>{selected?.id===m.id?"Thu gọn":"Xem quy cách"}</button></div>
        {selected?.id===m.id&&<div className="matches">{selected.packages.map(p=><p key={p.sku_code}>
          {p.pack} · Giá bán buôn dự kiến theo kê khai <b>{fmt(Number(p.wholesale))} đ/{p.unit}</b> · {new Date(p.declared_at).toLocaleDateString("vi-VN")}{" "}
          {/^https?:\/\//.test(p.url)&&<a href={p.url} target="_blank" rel="noreferrer">Nguồn DAV ↗</a>}
        </p>)}</div>}
      </article>)}
      <div className="actions"><button disabled={busy||page.page===1} onClick={()=>void load(query,page.page-1)}>← Trước</button>
      <button disabled={busy||page.page*10>=page.total} onClick={()=>void load(query,page.page+1)}>Tiếp →</button></div>
    </section>}
  </>
}
