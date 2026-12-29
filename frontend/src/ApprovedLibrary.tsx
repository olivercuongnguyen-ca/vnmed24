import {useState} from "react"

export type Publication={
  document_id:number,chunk_id:number,document_title:string,active_ingredient:string,names:string[],
  topic:string,section_title:string,content:string,source_name:string,page_ref:string,version:string,
  edition:string,source_url:string|null,approved_at:string,reviewer_id:number,review_ref:string|null
}
type Event={action:string,actor:number,at:string,before?:string,after?:string,note?:string,decision?:string}
type History={original:string|null,history:Event[]|null}
type Props={
  records:Publication[],request:(path:string,data?:object,method?:string)=>Promise<any>,
  withdraw:(id:number)=>void,busy:boolean
}
const actions:Record<string,string>={draft:"Lưu nháp",changes:"Yêu cầu sửa",published:"Ký duyệt",withdraw:"Thu hồi"}
const date=(s:string)=>new Date(s).toLocaleString("vi-VN")
const fold=(s:string)=>s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").trim()

function csvCell(value:unknown){
  const raw=Array.isArray(value)?JSON.stringify(value):String(value??"")
  // Keep spreadsheet applications from treating source text as formulas.
  const safe=/^\s*[=+\-@]/.test(raw)?"'"+raw:raw
  return '"'+safe.replaceAll('"','""')+'"'
}

function download(rows:Publication[],format:"json"|"csv"){
  if(!rows.length)return
  const keys=Object.keys(rows[0]) as (keyof Publication)[]
  const data=format==="json"?JSON.stringify(rows,null,2):
    "\uFEFF"+[keys.join(","),...rows.map(r=>keys.map(k=>csvCell(r[k])).join(","))].join("\r\n")
  const url=URL.createObjectURL(new Blob([data],{type:format==="json"?"application/json":"text/csv;charset=utf-8"}))
  const link=document.createElement("a")
  link.href=url
  link.download="vnmed24-approved-"+new Date().toISOString().slice(0,10)+"."+format
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function Log({row,request}:{row:Publication,request:Props["request"]}){
  const [data,setData]=useState<History>()
  const [error,setError]=useState("")
  return <details onToggle={async e=>{
    if(!e.currentTarget.open||data)return
    setError("")
    try{setData(await request("knowledge/published/"+row.document_id+"/history"))}
    catch(e){setError(e instanceof Error?e.message:"Không tải được lịch sử.")}
  }}>
    <summary>Lịch sử chỉnh sửa</summary>
    {error?<p role="alert">{error}</p>:!data?<p>Đang tải…</p>:<>
      {data.original&&<><strong>Bản gốc</strong><p>{data.original}</p></>}
      {!data.history?.length&&<p>Không có bản sửa lưu riêng trước khi ký.</p>}
      {data.history?.map((h,i)=><div className="revision" key={i}>
        <strong>{actions[h.action]??h.action} · {date(h.at)} · Tài khoản #{h.actor}</strong>
        {h.before!==h.after&&<><p>Trước — {h.before}</p><p>Sau — {h.after}</p></>}
        {h.note&&<p>{h.note}</p>}
        {h.decision&&<p>{h.decision==="edited"?"Dùng nội dung đã biên tập":"Giữ theo nguồn"}</p>}
      </div>)}
    </>}
  </details>
}

export function ApprovedLibrary({records,request,withdraw,busy}:Props){
  const [q,setQ]=useState("")
  const [page,setPage]=useState(1)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState("")
  const term=fold(q)
  const matches=(r:Publication)=>!term||fold([r.document_title,r.content,r.page_ref,r.source_name,...r.names].join(" ")).includes(term)
  const rows=records.filter(matches)
  const pages=Math.max(1,Math.ceil(rows.length/10))
  const current=Math.min(page,pages)
  async function exportActive(format:"csv"|"json"){
    setLoading(true);setError("")
    try{
      const fresh:Publication[]=await request("knowledge/published")
      const selected=fresh.filter(matches)
      if(!selected.length)throw new Error("Không còn nguồn đang hoạt động phù hợp.")
      download(selected,format)
    }catch(e){setError(e instanceof Error?e.message:"Không xuất được tệp.")}
    finally{setLoading(false)}
  }
  return <section className="approved-library">
    <div className="row"><h2>Kho tri thức chuẩn</h2><small>{rows.length} / {records.length} đoạn đang dùng</small></div>
    <input type="search" aria-label="Tìm nguồn đã duyệt" placeholder="Tìm theo hoạt chất, tên tương đương, nội dung hoặc trang nguồn"
      value={q} onChange={e=>{setQ(e.target.value);setPage(1)}}/>
    <div className="actions">
      {(["json","csv"] as const).map(f=><button type="button" key={f} disabled={loading||busy||!rows.length}
        onClick={()=>void exportActive(f)}>Xuất {f.toUpperCase()}</button>)}
      <small>Xuất toàn bộ kết quả tìm kiếm, không kèm ghi chú nội bộ.</small>
    </div>
    {error&&<p role="alert">{error}</p>}
    {!rows.length&&<p>{records.length?"Không có nguồn phù hợp.":"Chưa có nguồn được duyệt."}</p>}
    {rows.slice((current-1)*10,current*10).map(r=><article key={r.chunk_id}>
      <h3>{r.document_title}</h3>
      <small>{r.source_name} · {r.page_ref} · Đoạn #{r.chunk_id}</small>
      <p>{r.content}</p>
      <small>Dược sĩ #{r.reviewer_id} · {date(r.approved_at)}</small>
      <Log row={r} request={request}/>
      <button disabled={busy||loading} onClick={()=>withdraw(r.document_id)}>Thu hồi</button>
    </article>)}
    {pages>1&&<div className="actions">
      <button disabled={current<=1} onClick={()=>setPage(current-1)}>Trước</button>
      {current} / {pages}
      <button disabled={current>=pages} onClick={()=>setPage(current+1)}>Tiếp</button>
    </div>}
  </section>
}
