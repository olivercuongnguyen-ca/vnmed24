import {useEffect,useState} from "react"

type Span={id:number,page:number,start:number,end:number}
export type Segment={key:string,label:string,topic:string,spans:Span[],body:string,page_ref:string}
type Entry={edition:string,key:string,title:string,inn:string,volume:number,first_page:number,last_page:number,flags:string[],topics:string[]}
export type Article=Entry & {sections:Segment[]}
type Results={items:Entry[],total:number,topics:Record<string,string>}

type Props={
  request:(path:string)=>Promise<any>
  onSelect:(article:Article,section:Segment)=>void
  active?:string
  locked:boolean
}

export function Monographs({request,onSelect,active,locked}:Props){
  const [query,setQuery]=useState("")
  const [edition,setEdition]=useState("2018")
  const [topic,setTopic]=useState("")
  const [flagged,setFlagged]=useState(false)
  const [page,setPage]=useState(1)
  const [results,setResults]=useState<Results>({items:[],topics:{},total:0})
  const [article,setArticle]=useState<Article>()
  const [error,setError]=useState("")
  const [busy,setBusy]=useState(false)
  const path="knowledge/monographs"
  const disabled=busy||locked
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError("")
    try{await fn()}catch(e){setError(e instanceof Error?e.message:"Không tải được chuyên luận.")}
    finally{setBusy(false)}
  }
  function find(n:number,term=query,category=topic,check=flagged,year=edition){
    void run(async()=>{
      const params=new URLSearchParams({edition:year,q:term,topic:category,flagged:String(check),page:String(n)})
      const data=await request(path+"?"+params)
      setResults(data);setArticle(undefined);setPage(n)
    })
  }
  useEffect(()=>{find(1)},[])
  function open(key:string){
    void run(async()=>{setArticle(await request(path+"/"+key))})
  }
  return <section className="monos">
    <div className="row"><h2>Chuyên luận Dược thư {edition}</h2><small>{results.total} kết quả · Bản nháp</small></div>
    <p>Tìm theo tên chuyên luận hoặc tên chung quốc tế. Kiểm tra lại tên và ranh giới đề mục trên trang gốc trước khi soạn.</p>
    <select aria-label="Phiên bản" value={edition} onChange={e=>{setEdition(e.target.value);find(1,query,topic,flagged,e.target.value)}}><option>2018</option><option>2022</option></select>
    <form className="mono-filters" onSubmit={e=>{e.preventDefault();find(1)}}>
      <input placeholder="Ví dụ Paracetamol hoặc Acetaminophen" aria-label="Tìm chuyên luận" maxLength={100} value={query} onChange={e=>setQuery(e.target.value)}/>
      <select aria-label="Lọc chủ đề" value={topic} disabled={disabled} onChange={e=>{setTopic(e.target.value);find(1,query,e.target.value)}}>
        <option value="">Tất cả chủ đề</option>
        {Object.entries(results.topics).map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select>
      <button className="solid" disabled={disabled}>Tìm chuyên luận</button>
    </form>
    <label className="verify"><input type="checkbox" checked={flagged} disabled={disabled} onChange={e=>{setFlagged(e.target.checked);find(1,query,topic,e.target.checked)}}/> Chỉ hiện chuyên luận có cảnh báo OCR</label>
    {error&&<p className="waiting" role="alert">{error}</p>}
    {busy&&<p role="status">Đang tải…</p>}
    {!busy&&!results.total&&<p>Không tìm thấy chuyên luận. Thử tìm trong bản nháp theo trang.</p>}
    {!article&&<>
      <div className="draft-grid">{results.items.map(item=>
        <button key={item.key} disabled={disabled} onClick={()=>open(item.key)}>
          {item.title}<div>{item.edition} · PDF {item.first_page}–{item.last_page}</div>
          <div>{item.flags.length?"Cần kiểm tra OCR":item.topics.length+" chủ đề"}</div>
        </button>)}</div>
      <div className="actions"><button disabled={disabled||page===1} onClick={()=>find(page-1)}>← Trước</button>
        <small>{page} / {Math.max(1,Math.ceil(results.total/12))}</small>
        <button disabled={disabled||page*12>=results.total} onClick={()=>find(page+1)}>Tiếp →</button></div>
    </>}
    {article&&<article>
      <div className="row"><h3>{article.title}</h3><button onClick={()=>setArticle(undefined)}>← Kết quả tìm kiếm</button></div>
      <p>Tên quốc tế · {article.inn||"Chưa rõ"}<br/>{article.edition} · PDF {article.first_page}–{article.last_page}</p>
      {article.flags.length>0&&<p className="waiting">{article.flags.join(" • ")}</p>}
      <div className="actions">{article.sections.map(s=><button className={topic===s.topic?"topic-hit":""} key={s.key} disabled={disabled} aria-pressed={active===s.key}
        onClick={()=>onSelect(article,s)}>{s.label} · {s.spans.map(p=>p.page).join(", ")}</button>)}</div>
    </article>}
  </section>
}
