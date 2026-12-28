import {useEffect, useState} from "react"
import "./orders.css"

type Summary={id:number,status:string,confirmed_revision?:number}
type Line={id:number,drug_name:string,dosage:string,quantity:number|null,medicine_id:number|null,
  partner_id:number|null,supply_source:string,partner_cost_price:number|null,unit_price:number|null,
  line_total:number|null,extracted_json?:{drug_name:string,package_count?:string,strength?:string,route?:string}}
type Order=Summary & {revision:number,items:Line[],total_amount:number|null,reject_reason?:string,
  returns:{id:number,reason:string}[],events:{created_at:string,to_status:string}[]}
type Catalog={medicines:{id:number,brand_name:string,stock_quantity:number,listed_price:number,unit:string}[],partners:{id:number,name:string}[]}
const money=(n:number|null)=>n==null?"—":n.toLocaleString("vi-VN")+" ₫"
const labels:Record<string,string>={PENDING_PHARMACIST:"Chờ dược sĩ",PENDING_RECONFIRM:"Chờ khách xác nhận",
  APPROVED_DISPATCH:"Đã xuất hàng",SHIPPING:"Đang giao",DELIVERED:"Đã giao",CANCELLED:"Đã hủy",
  REJECTED:"Từ chối",RETURN_REQUESTED:"Chờ duyệt hoàn",RETURNED:"Đã hoàn",RETURN_REJECTED:"Không duyệt hoàn"}
const status=(o:Summary)=>o.status==="PENDING_PHARMACIST"&&o.confirmed_revision?"Chờ xuất hàng":labels[o.status]||o.status

async function request(path:string,method="GET",body?:unknown){
  const form=body instanceof FormData
  const res=await fetch("/api/v1/"+path,{method,cache:"no-store",headers:form?{}:{"Content-Type":"application/json"},
    body:form?body:JSON.stringify(body)})
  const result=await res.json().catch(()=>null)
  if(!res.ok)throw Error(result?.error?.message||result?.detail||"Không xử lý được đơn.")
  return result
}

export async function submitDraft(id:number,version:number){
  const form=new FormData()
  form.set("draft_id",String(id))
  form.set("version",String(version))
  return request("orders/from-prescription","POST",form)
}

export function Orders({role,initial}:{role:string,initial?:number}){
  const staff=role==="PHARMACIST",ship=role==="SHIPPER"
  const base=staff?"pharmacist/orders":"orders"
  const [list,setList]=useState<Summary[]>([])
  const [selected,setSelected]=useState<Order>()
  const [delivery,setDelivery]=useState<Summary>()
  const [catalog,setCatalog]=useState<Catalog>({medicines:[],partners:[]})
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [reason,setReason]=useState("")
  const [file,setFile]=useState<File>()
  const [dirty,setDirty]=useState(false)
  async function run(action:()=>Promise<void>){
    setBusy(true);setError("")
    try{await action()}catch(e){setError(e instanceof Error?e.message:"Không kết nối được.")}
    finally{setBusy(false)}
  }
  async function refresh(id?:number){
    const data:Summary[]=await request(ship?"orders/delivery/queue":base)
    setList(data)
    const row=data.find(x=>x.id===id)
    setDelivery(ship?row:undefined)
    setSelected(!ship&&row?await request(base+"/"+row.id):undefined)
    setReason("");setDirty(false)
  }
  useEffect(()=>{void run(async()=>{
    if(staff)setCatalog(await request("pharmacist/catalog"))
    await refresh(initial)
  })},[])
  function select(id?:number){
    if(!dirty||confirm("Bỏ chỉnh sửa báo giá chưa lưu?"))void run(()=>refresh(id))
  }
  const o=selected
  const path=base+"/"+o?.id
  const canEdit=o&&["PENDING_PHARMACIST","PENDING_RECONFIRM"].includes(o.status)
  function act(url:string,body:unknown,method="POST"){
    void run(async()=>{await request(url,method,body);await refresh(o?.id??delivery?.id)})
  }
  function change(id:number,update:Partial<Line>){
    if(o){setDirty(true);setSelected({...o,items:o.items.map(i=>i.id===id?{...i,...update}:i)})}
  }
  return <div className="oms">
    {error&&<p role="alert" className="waiting">{error}</p>}
    <fieldset disabled={busy}>
      {role==="BUYER"&&<section><h2>Gửi đơn trực tiếp</h2>
        <p>Chỉ dùng chứng từ giả lập. JPEG, PNG, WebP hoặc PDF tối đa 10 trang.</p>
        <div className="actions"><input type="file" aria-label="Tệp đơn thuốc" accept="image/jpeg,image/png,image/webp,application/pdf"
          onChange={e=>setFile(e.target.files?.[0])}/>
        <button className="solid" disabled={!file} onClick={()=>void run(async()=>{
          if(!file)return
          const data=new FormData();data.set("file",file)
          const order=await request("orders/from-prescription","POST",data)
          await refresh(order.id)
        })}>Gửi duyệt</button></div></section>}
      <section><div className="row"><h2>{ship?"Hàng chờ giao":"Danh sách đơn"} · {list.length}</h2>
        <button onClick={()=>select(o?.id??delivery?.id)}>Làm mới</button></div>
        <div className="actions">{list.map(row=><button key={row.id} data-order={row.id}
          aria-pressed={row.id===(o?.id??delivery?.id)} onClick={()=>select(row.id)}>#{row.id} · {status(row)}</button>)}</div>
        {!list.length&&<p>Chưa có đơn trong danh sách.</p>}</section>
      {ship&&delivery&&<section><h2>Đơn #{delivery.id}</h2>
        <button className="solid" onClick={()=>act("orders/"+delivery.id+"/delivery-status",
          {status:delivery.status==="SHIPPING"?"DELIVERED":"SHIPPING"})}>
          {delivery.status==="SHIPPING"?"Đã giao xong":"Bắt đầu giao"}</button></section>}
      {o&&<article data-id={o.id}>
        <section><div className="row"><h2>Đơn #{o.id} · {status(o)}</h2><small>Phiên bản {o.revision}</small></div>
          {staff&&<a href={"/api/v1/"+path+"/document"} target="_blank" rel="noreferrer">Xem chứng từ gốc ↗</a>}
          {o.reject_reason&&<p>{o.reject_reason}</p>}
          {o.items.map((i,index)=><div key={i.id} className="orderline">
            <div className="row"><b>{index+1}. {i.drug_name||"Chưa rõ tên"} · {i.dosage} × {i.quantity??"?"}</b>
              <strong>{dirty?"Chưa lưu":money(i.line_total)}</strong></div>
            {staff&&i.extracted_json&&<p>Gốc · {i.extracted_json.drug_name} {i.extracted_json.strength} {i.extracted_json.package_count} {i.extracted_json.route}</p>}
            {staff&&canEdit?<div className="orderfields">
              <label>Nguồn<select value={i.supply_source} onChange={e=>change(i.id,{supply_source:e.target.value,medicine_id:null,partner_id:null,unit_price:null})}>
                <option value="INTERNAL">Kho nội bộ</option><option value="PARTNER">Đối tác</option></select></label>
              {i.supply_source==="INTERNAL"?<label>Thuốc nội bộ<select value={i.medicine_id??""} onChange={e=>change(i.id,{medicine_id:Number(e.target.value)||null,drug_name:catalog.medicines.find(m=>m.id===Number(e.target.value))?.brand_name||i.drug_name})}>
                <option value="">Chọn thuốc sau đối chiếu</option>{catalog.medicines.map(m=><option key={m.id} value={m.id}>{m.brand_name} · {money(m.listed_price)}/{m.unit} · còn {m.stock_quantity}</option>)}</select></label>:<>
                <label>Tên thuốc<input value={i.drug_name} onChange={e=>change(i.id,{drug_name:e.target.value})}/></label>
                <label>Đối tác<select value={i.partner_id??""} onChange={e=>change(i.id,{partner_id:Number(e.target.value)||null})}><option value="">Chọn đối tác</option>
                {catalog.partners.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
                <label>Giá vốn<input type="number" min="1" value={i.partner_cost_price??""} onChange={e=>change(i.id,{partner_cost_price:Number(e.target.value)})}/></label>
                <label>Giá bán<input type="number" min="1" value={i.unit_price??""} onChange={e=>change(i.id,{unit_price:Number(e.target.value)})}/></label></>}
              <label>Hàm lượng, cách dùng<input value={i.dosage??""} onChange={e=>change(i.id,{dosage:e.target.value})}/></label>
              <label>Số lượng<input type="number" min="1" value={i.quantity??""} onChange={e=>change(i.id,{quantity:Number(e.target.value)||null})}/></label>
            </div>:<p>Đơn giá {money(i.unit_price)}</p>}
          </div>)}
          <div className="row"><b>Tổng báo giá</b><strong>{dirty?"Cần duyệt lại":money(o.total_amount)}</strong></div>
          {o.returns.map(r=><p key={r.id}>Lý do hoàn · {r.reason}</p>)}
          {((staff&&canEdit)||(!staff&&o.status==="DELIVERED"))&&<label>Lý do<input value={reason} onChange={e=>setReason(e.target.value)}/></label>}
          <div className="actions">
            {staff&&canEdit&&<>
              <button className="solid" onClick={()=>act(path+"/items",{expected_revision:o.revision,publish:true,
                items:o.items.map(i=>({item_id:i.id,medicine_id:i.medicine_id,drug_name:i.drug_name||undefined,dosage:i.dosage,
                  supply_source:i.supply_source,quantity:i.quantity,partner_id:i.partner_id,partner_cost_price:i.partner_cost_price,unit_price:i.unit_price}))},"PATCH")}>Duyệt và gửi báo giá</button>
              {o.confirmed_revision&&<button disabled={dirty} onClick={()=>act(path+"/dispatch",{expected_revision:o.revision})}>Xuất hàng</button>}
              <button disabled={!reason.trim()} onClick={()=>act(path+"/reject",{reason})}>Từ chối đơn</button></>}
            {staff&&o.status==="RETURN_REQUESTED"&&["APPROVED","REJECTED"].map(decision=><button key={decision}
              onClick={()=>act("pharmacist/returns/"+o.returns[0].id+"/decision",{decision})}>{decision==="APPROVED"?"Duyệt hoàn":"Từ chối hoàn"}</button>)}
            {!staff&&o.status==="PENDING_RECONFIRM"&&<button className="solid" onClick={()=>act(path+"/confirm",
              {expected_revision:o.revision,idempotency_key:o.id+"-"+o.revision})}>Xác nhận báo giá</button>}
            {!staff&&(canEdit||o.status==="APPROVED_DISPATCH")&&<button onClick={()=>act(path+"/cancel",{})}>Hủy đơn</button>}
            {!staff&&o.status==="DELIVERED"&&<button disabled={!reason.trim()} onClick={()=>act(path+"/returns",{reason})}>Yêu cầu hoàn</button>}
          </div>
        </section>
        <section><h2>Lịch sử</h2>{o.events.map(e=><p key={e.created_at}>{new Date(e.created_at).toLocaleString("vi-VN")} · {labels[e.to_status]}</p>)}</section>
      </article>}
    </fieldset></div>
}
