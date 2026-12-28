import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import "./style.css"
import { Workspace } from "./Workspace"
import { Medicines } from "./Medicines"
import { DemoChat } from "./DemoChat"

type Health = {
  medicines: number
  documents: number
  chunks: number
  storage: boolean
  database: boolean
}

const views = {
  buyer: ["Khách hàng", "Gửi ảnh đơn thuốc", "Xem và xác nhận báo giá", "Theo dõi giao hàng"],
  pharmacist: ["Dược sĩ", "Đối chiếu ảnh và duyệt đơn", "Nhập giá và xác nhận còn hàng", "Cập nhật giao hàng"],
}

function App() {
  const [role, choose] = useState<keyof typeof views>("buyer")
  const [data, setData] = useState<Health>()
  const [pending, setPending] = useState(true)
  const [checked, setChecked] = useState("")

  async function refresh() {
    setPending(true)
    try {
      const res = await fetch("/api/v1/health", { signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw Error()
      const response: Health = await res.json()
      if (!response.storage || !response.database) throw Error()
      setData(response)
    } catch {
      setData(undefined)
    } finally {
      setChecked(new Date().toLocaleTimeString("vi-VN"))
      setPending(false)
    }
  }
  useEffect(() => { void refresh() }, [])

  return <>
    <header><div><b><i>+</i> VNMED<span>24</span></b><small>Môi trường thử nghiệm</small></div></header>
    <main>
      <p className="label">HỆ THỐNG QUẢN LÝ ĐƠN THUỐC</p>
      <h1>Nền tảng VNMED24</h1>
      <a href="/medicines">Tra cứu thuốc từ Cục Quản lý Dược →</a>
      <p>Danh mục thuốc dùng dữ liệu DAV. Quy trình xử lý đơn bên dưới sử dụng dữ liệu giả lập.</p>
      <section>
        <div className="row">
          <h2>Trạng thái hệ thống</h2>
          <button disabled={pending} onClick={refresh}>↻　Kiểm tra lại</button>
        </div>
        <p role="status" className={data ? "ok" : "waiting"}>
          {pending ? "Đang kiểm tra…" : data ? "●  API, PostgreSQL và vùng lưu ảnh đã sẵn sàng" : "Chưa kết nối được. Kiểm tra API, cơ sở dữ liệu và vùng lưu ảnh."}
          {!pending && <time>{checked}</time>}
        </p>
        <div className="stats">
          {([["Tổng bản ghi thuốc", data?.medicines], ["Tài liệu mẫu", data?.documents], ["Đoạn kiến thức", data?.chunks]] as const)
            .map(([title, value]) => <div key={title}><strong>{value ?? "—"}</strong>{title}</div>)}
        </div>
      </section>
      <section>
        <div className="row"><h2>Quy trình dự kiến</h2>
          <div className="switch">{(Object.keys(views) as (keyof typeof views)[]).map(key =>
            <button key={key} aria-pressed={key === role} onClick={() => choose(key)}>{views[key][0]}</button>)}</div>
        </div>
        <ol>{views[role].slice(1).map(step => <li key={step}>{step}</li>)}</ol>
      </section>
      <footer>Bản khởi tạo · Chưa tiếp nhận đơn thật hoặc cung cấp tư vấn y tế.</footer>
    </main>
  </>
}

createRoot(document.getElementById("root")!).render(
  /^\/medicines(?:\/\d+)?\/?$/.test(location.pathname) ? <Medicines /> :
  new URLSearchParams(location.search).has("demo-chat") ? <DemoChat /> : (import.meta as ImportMeta & {env:{VITE_MAIN_AI?:string}}).env.VITE_MAIN_AI==="1" ? <Workspace /> : <App />
)
