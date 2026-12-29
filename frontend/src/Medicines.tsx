import { useEffect, useState } from "react"
import "./medicines.css"

type Medicine = {
  id: number, name: string, strength: string, ingredient: string, form: string,
  registration: string, country: string, manufacturer: string, classification: string
}
type Package = {
  sku_code: string, pack: string, unit: string, wholesale: number | null,
  declared_at: string, url: string, external_id: number
}
type Group = {
  registration:string, products:number, skus:number, names:string[], matched:number,
  strength?:string, form?:string, manufacturer?:string,
  maker_diff:boolean, price_diff:boolean, otc_signal:string, category:string|null
}
type Variant = Medicine & {matched:boolean, packages:Package[]}
type Result = { items: (Medicine|Group)[], total: number, page: number, limit: number }
const format = (n: number) => n.toLocaleString("vi-VN")
const base = "/api/v1/medicines"

function useCatalog<T>(path: string | null) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState("")
  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    setData(undefined)
    setError("")
    fetch(base + path, { signal: controller.signal }).then(async res => {
      if (!res.ok) throw Error(res.status === 404 ? "Không tìm thấy thuốc." : "")
      const result = await res.json()
      if (!controller.signal.aborted) setData(result)
    }).catch(e => {
      if (!controller.signal.aborted)
        setError(e.message === "Không tìm thấy thuốc." ? e.message : "Không thể tải danh mục. Vui lòng thử lại.")
    })
    return () => controller.abort()
  }, [path])
  return { data, error }
}

function Detail({ id }: { id: string }) {
  const { data: item, error } = useCatalog<Medicine & {packages: Package[]}>("/" + id)
  return <>
    <a href={"/medicines" + location.search}>{new URLSearchParams(location.search).has("registration") ? "← Nhóm thuốc" : "← Danh sách thuốc"}</a>
    {!item ? <p role="status">{error || "Đang tải thông tin…"}</p> : <>
      <h1>{item.name}</h1>
      <p>{item.ingredient} · {item.strength}</p>
      <section><h2>Thông tin đăng ký</h2>
        <dl>{[["Số đăng ký", item.registration], ["Dạng bào chế", item.form],
          ["Nhà sản xuất", item.manufacturer], ["Nước sản xuất", item.country],
          ["Phân loại", item.classification === "OTC" ? "Không kê đơn (OTC)" : "Chưa xác định"]]
          .map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v || "Chưa có thông tin"}</dd></div>)}</dl>
      </section>
      <h2>Quy cách và giá kê khai</h2>
      {item.packages.map(p => <section key={p.sku_code}>
        <h2>{p.pack}</h2>
        <Price item={p}/>
      </section>)}
    </>}
  </>
}

function Price({item:p}:{item:Package}) {
  if (p.wholesale === null) return <p className="warning">Chờ xác minh · Giá kê khai chưa thống nhất</p>
  return <>
    <p>Giá bán buôn dự kiến theo kê khai<br/><strong>{format(p.wholesale)} ₫ / {p.unit}</strong></p>
    <small>Kê khai ngày {new Date(p.declared_at).toLocaleDateString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"})} · </small>
    {/^https?:\/\//i.test(p.url) ? <a target="_blank" rel="noreferrer" href={p.url}>Nguồn DAV #{p.external_id} ↗</a>
      : <small>Nguồn DAV #{p.external_id}</small>}
  </>
}

function Warnings({group:g}:{group:Omit<Group,"names"|"matched">}) {
  const labels = [g.category==="G01" && "Khác cách ghi",g.maker_diff && "Khác thông tin nhà sản xuất",
    g.price_diff && "Chênh lệch giá cùng quy cách",g.otc_signal==="review" && "Cần xác minh đăng ký"]
  return <div className="warning">{labels.filter(Boolean).join(" · ")}</div>
}

function GroupDetail({registration}:{registration:string}) {
  const params = new URLSearchParams(location.search)
  params.delete("registration")
  const {data:g,error} = useCatalog<Omit<Group,"names"|"matched"> & {items:Variant[]}>(
    "/groups/"+encodeURIComponent(registration)+"?"+params)
  return <>
    <a href={"/medicines?"+params}>← Danh sách thuốc</a>
    {!g ? <p role="status">{error || "Đang tải thông tin…"}</p> : <>
      <h1>SĐK {g.registration}</h1>
      <p>{g.products} sản phẩm · {g.skus} quy cách · Hạn đăng ký chưa xác minh</p>
      <Warnings group={g}/>
      {g.items.map(m => <section key={m.id}>
        {g.items.some(v=>!v.matched) && <em>{m.matched?"Khớp bộ lọc":"Cùng số đăng ký"}</em>}
        <h2><a href={"/medicines/"+m.id+location.search}>{m.name}</a> · {m.strength}</h2>
        <p>{m.ingredient} · {m.form}</p>
        <p>{m.manufacturer} · {m.country}</p>
        <small>{m.classification==="OTC"?"Không kê đơn (OTC)":"Phân loại chưa xác định"}</small>
        {m.packages.map(p=><div key={p.sku_code} className="pack"><b>{p.pack}</b><Price item={p}/></div>)}
      </section>)}
    </>}
  </>
}

function Listing() {
  const params = new URLSearchParams(location.search)
  const {data: stats, error: statsError} = useCatalog<{medicines:number, skus:number, groups?:number}>("/stats")
  const grouped = stats?.groups !== undefined
  const {data, error} = useCatalog<Result>(stats ? (grouped?"/groups":"")+location.search : null)
  const link = (page: number) => {
    const next = new URLSearchParams(params)
    next.set("page", String(page))
    return "?" + next
  }
  return <>
    <p className="label">CỤC QUẢN LÝ DƯỢC · DAV</p>
    <h1>Tra cứu thuốc</h1>
    <p>{stats ? (stats.groups!==undefined ? format(stats.groups)+" số đăng ký · ":"") + format(stats.medicines) + " thuốc · " + format(stats.skus) + " quy cách đóng gói" : !statsError && "Đang tải thống kê…"}</p>
    <section><form action="/medicines" onSubmit={event => {
      event.preventDefault()
      const query = new URLSearchParams()
      new FormData(event.currentTarget).forEach((value,key) => {
        if (String(value).trim()) query.set(key, String(value).trim())
      })
      location.assign("/medicines?" + query)
    }}>
      <label className="wide">Tìm thuốc
        <input type="search" name="q" defaultValue={params.get("q") || ""} maxLength={150}
          placeholder="Tên thuốc, hoạt chất, số đăng ký hoặc nhà sản xuất"/>
      </label>
      {[["ingredient","Hoạt chất",150],["form","Dạng bào chế",120],["country","Nước sản xuất",100]].map(([key,label,max]) =>
        <label key={key}>{label}<input name={String(key)} maxLength={Number(max)} defaultValue={params.get(String(key)) || ""}/></label>)}
      <label>Phân loại<select name="classification" defaultValue={params.get("classification") || ""}>
        <option value="">Tất cả</option><option value="OTC">Không kê đơn</option><option value="UNKNOWN">Chưa xác định</option>
      </select></label>
      <div className="wide"><button>Tìm kiếm</button> <a href="/medicines">Xóa bộ lọc</a></div>
    </form></section>
    {!data ? <p role="status">{statsError || error || "Đang tải danh mục…"}</p> : <>
      <h2>{format(data.total)} kết quả</h2>
      {!data.items.length && <p>Không tìm thấy thuốc phù hợp. Hãy thử đổi từ khóa hoặc xóa bộ lọc.</p>}
      <div className="results">{data.items.map(m => "products" in m ?
        <a key={m.registration} href={"?"+new URLSearchParams([...params,["registration",m.registration]])}>
          <div><strong>{m.names.join(" / ")}</strong>
            {m.products===1 && <><div>{m.strength} · {m.form}</div><small>{m.manufacturer}</small></>}
            <Warnings group={m}/></div>
          <div>SĐK {m.registration}<div>{m.products} sản phẩm · {m.skus} quy cách</div>
            {m.matched<m.products && <small>{m.matched} sản phẩm khớp bộ lọc</small>}</div>
        </a> :
        <a key={m.id} href={"/medicines/" + m.id + location.search}>
          <div><strong>{m.name}</strong> {m.classification === "OTC" && <em>OTC</em>}
            <div>{m.ingredient} · {m.strength}</div><small>{m.form}</small></div>
          <div><span>{m.registration}</span><div>{m.manufacturer}</div><small>{m.country}</small></div>
        </a>)}</div>
      {data.total > 0 && <nav className="row">
        {data.page > 1 && <a href={link(data.page-1)}>← Trang trước</a>}
        <small>Trang {data.page} / {Math.ceil(data.total/data.limit)}</small>
        {data.page*data.limit < data.total && <a href={link(data.page+1)}>Trang sau →</a>}
      </nav>}
    </>}
  </>
}

export function Medicines() {
  const id = location.pathname.split("/")[2]
  const registration = new URLSearchParams(location.search).get("registration")
  return <div className="dav">
    <header><div><a href="/"><b><i>+</i> VNMED<span>24</span></b></a><small>Danh mục thuốc Việt Nam</small></div></header>
    <main>{id ? <Detail id={id}/> : registration ? <GroupDetail registration={registration}/> : <Listing/>}</main>
  </div>
}
