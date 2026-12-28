type Declaration = {sku:string, wholesale:number, declared_at:string, source_id:number}
export type Item = {
  reason?: string, variants?: Declaration[],
  sku: string, name: string, strength: string, form: string, packaging: string, manufacturer: string,
  unit: string, wholesale?: number | null, declared_at?: string, registration?: string, ingredient?: string, stock_status?: string
}

export function Product({ item }: { item: Item }) {
  return <div className="drug">
    {item.reason && <small className="matchReason">{item.reason}</small>}
    <strong>{item.name} · {item.strength}</strong>
    <small>{item.form} · {item.packaging}</small>
    <small>{item.manufacturer}{item.registration && " · SĐK " + item.registration}</small>
    {item.stock_status && <div className="figures">
      <div>Giá bán buôn dự kiến theo kê khai<strong>{item.wholesale == null ? "Chưa có giá" : item.wholesale.toLocaleString("vi-VN") + " ₫ / " + item.unit}</strong>
        {item.declared_at && <small>DAV · {new Date(item.declared_at).toLocaleDateString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"})}</small>}
      </div>
      <div>Tồn kho<strong>Chưa có dữ liệu</strong></div>
    </div>}
  </div>
}

export function Candidate({item, disabled, choose}:{item:Item, disabled?:boolean, choose:(row:Item)=>void}) {
  const label = <><Product item={item}/><small>Hoạt chất: {item.ingredient}</small></>
  if (!item.variants) return <button disabled={disabled} onClick={()=>choose(item)}>{label}</button>
  return <details className="declarations">
    <summary>{label}<span>{item.variants.length} bản kê khai · Xem giá và chọn</span></summary>
    {item.variants.map(v=><button key={v.sku} disabled={disabled} onClick={()=>choose({...item,sku:v.sku})}>
      DAV #{v.source_id} · {new Date(v.declared_at).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}
      <strong>{v.wholesale.toLocaleString("vi-VN")} ₫ / {item.unit}</strong>
    </button>)}
  </details>
}

