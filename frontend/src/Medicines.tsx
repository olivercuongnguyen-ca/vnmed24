import { useEffect, useState } from "react"
import "./medicines.css"

type Medicine = {
  id: number, name: string, strength: string, ingredient: string, form: string,
  registration: string, country: string, manufacturer: string, classification: string
}
type Package = {
  sku_code: string, pack: string, unit: string, wholesale: number,
  declared_at: string, url: string, external_id: number
}
type Result = { items: Medicine[], total: number, page: number, limit: number }
const format = (n: number) => n.toLocaleString("vi-VN")
const base = "/api/v1/medicines"

function useCatalog<T>(path: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState("")
  useEffect(() => {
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
    <a href={"/medicines" + location.search}>← Danh sách thuốc</a>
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
        <p>Giá bán buôn dự kiến theo kê khai<br/>
          <strong>{format(p.wholesale)} ₫ / {p.unit}</strong></p>
        <small>Kê khai ngày {new Date(p.declared_at).toLocaleDateString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"})} · </small>
        {/^https?:\/\//i.test(p.url) ? <a target="_blank" rel="noreferrer" href={p.url}>Nguồn DAV #{p.external_id} ↗</a>
          : <small>Nguồn DAV #{p.external_id}</small>}
      </section>)}
    </>}
  </>
}

function Listing() {
  const params = new URLSearchParams(location.search)
  const {data: stats, error: statsError} = useCatalog<{medicines:number, skus:number}>("/stats")
  const {data, error} = useCatalog<Result>(location.search)
  const link = (page: number) => {
    const next = new URLSearchParams(params)
    next.set("page", String(page))
    return "?" + next
  }
  return <>
    <p className="label">CỤC QUẢN LÝ DƯỢC · DAV</p>
    <h1>Tra cứu thuốc</h1>
    <p>{stats ? format(stats.medicines) + " thuốc · " + format(stats.skus) + " quy cách đóng gói" : statsError || "Đang tải thống kê…"}</p>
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
    {!data ? <p role="status">{error || "Đang tải danh mục…"}</p> : <>
      <h2>{format(data.total)} kết quả</h2>
      {!data.items.length && <p>Không tìm thấy thuốc phù hợp. Hãy thử đổi từ khóa hoặc xóa bộ lọc.</p>}
      <div className="results">{data.items.map(m =>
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
  return <div className="dav">
    <header><div><a href="/"><b><i>+</i> VNMED<span>24</span></b></a><small>Danh mục thuốc Việt Nam</small></div></header>
    <main>{id ? <Detail id={id}/> : <Listing/>}</main>
  </div>
}
