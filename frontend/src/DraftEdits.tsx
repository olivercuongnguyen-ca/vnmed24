import {useState} from "react"

type Props={
  original:string
  body:string
  suggestion?:string
  hints:string[][]
  onChange:(text:string)=>void
}

const tokens=(s:string)=>s.match(/[\p{L}\p{M}\p{N}_]+|\s+|[^\s]/gu)??[]

// Longest common subsequence of words, whitespace and punctuation.
function Comparison({before,after}:{before:string,after:string}){
  const a=tokens(before), b=tokens(after)
  const lengths=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
  for(let i=a.length-1;i>=0;i--){
    for(let j=b.length-1;j>=0;j--){
      lengths[i][j]=a[i]===b[j]?1+lengths[i+1][j+1]:Math.max(lengths[i+1][j],lengths[i][j+1])
    }
  }
  const left=[],right=[]
  let i=0,j=0
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i]===b[j]){
      left.push(a[i++]);right.push(b[j++])
    }else if(j===b.length||(i<a.length&&lengths[i+1][j]>=lengths[i][j+1])){
      left.push(<del key={i}>{a[i++]}</del>)
    }else{
      right.push(<ins key={j}>{b[j++]}</ins>)
    }
  }
  return <div className="edit-comparison">
    <div><strong>Trước</strong><p>{left}</p></div>
    <div><strong>Sau</strong><p>{right}</p></div>
  </div>
}

// Each hint is a five-token OCR window paired with its 2018 counterpart.
// A hint may belong to another chunk of the same section.
function correct(body:string,original:string,hints:string[][]){
  const words=Array.from(body.matchAll(/[\p{L}\p{M}\p{N}_]+|[^\s]/gu))
  const source=" "+tokens(original).filter(t=>t.trim()).join(" ").toLowerCase()+" "
  const edits=new Map<number,string>()
  let present=0
  for(const [before,after] of hints){
    if(!before||!after||!source.includes(" "+after+" "))continue
    const a=before.split(" "),b=after.split(" ")
    if(a.length!==5||b.length!==5||a.some((t,i)=>i!==2&&t!==b[i]))continue
    if(!/^\p{L}+$/u.test(a[2])||!/^\p{L}+$/u.test(b[2]))continue
    const matches=[]
    for(let i=0;i+4<words.length;i++){
      const phrase=words.slice(i,i+5).map(w=>w[0]).join(" ").toLowerCase()
      if(phrase===after)present++
      if(phrase===before)matches.push(words[i+2])
    }
    if(matches.length===1){
      const w=matches[0]
      const replacement=w[0]===w[0].toUpperCase()?b[2].toUpperCase():
        w[0][0]===w[0][0].toUpperCase()?b[2][0].toUpperCase()+b[2].slice(1):b[2]
      edits.set(w.index!,replacement)
    }
  }
  const text=body.replace(/[\p{L}\p{M}\p{N}_]+/gu,(word,index)=>edits.get(index)??word)
  return {text,present,count:edits.size}
}

export function DraftEdits({original,body,suggestion,hints,onChange}:Props){
  const [preview,setPreview]=useState(false)
  const [undo,setUndo]=useState<{before:string,after:string}>()
  const [notice,setNotice]=useState<{text:string,value:string}>()
  const fix=correct(body,original,hints)
  const format=body===original&&!!suggestion&&suggestion!==original
  const proposal=fix.count?fix.text:format?suggestion!:body
  const applicable=proposal!==body&&proposal.length<=1500
  const previous=undo?.after===body?undo.before:original
  const compareFrom=applicable?body:previous
  const compareTo=applicable?proposal:body
  function replace(next:string,notice:string){
    setUndo({before:body,after:next})
    onChange(next)
    setNotice({text:notice,value:next})
  }
  return <div className="draft-edits">
    <strong>{fix.count?"Có "+fix.count+" lỗi OCR khớp ngữ cảnh trong ô soạn":
      format?"Gợi ý trình bày từ AI":"Đối chiếu nội dung đang soạn"}</strong>
    {fix.present>0&&<p>Ô soạn đã đúng theo bản 2018 tại {fix.present} vị trí được đánh dấu. Không cần sửa lại các vị trí này.</p>}
    {format&&!fix.count&&<p>Chỉ chuẩn hóa cách trình bày. Ghi chú đối chiếu được giữ riêng.</p>}
    {!applicable&&<p>{body===suggestion?"Ô nội dung tiếng Việt đã có bản đề xuất. Chọn Xem trước / Sau để đối chiếu với bản gốc.":proposal.length>1500?"Đề xuất vượt 1.500 ký tự. Hãy biên tập thủ công.":
      "Không có thay đổi tự động phù hợp với nội dung hiện tại."}</p>}
    <div className="actions">
      <button type="button" aria-expanded={preview} disabled={compareFrom===compareTo}
        onClick={()=>setPreview(!preview)}>{preview?"Ẩn so sánh":"Xem trước / Sau"}</button>
      <button type="button" className="solid" disabled={!applicable}
        onClick={()=>{
          if(fix.count&&!preview){setPreview(true);setNotice({text:"Đọc phần tô màu, sau đó bấm áp dụng lần nữa nếu phù hợp.",value:body});return}
          replace(proposal,"Đã áp dụng vào ô soạn. Chưa lưu.")
        }}>Áp dụng chỉnh sửa AI</button>
      <button type="button" disabled={body===original||original.length>1500}
        onClick={()=>{
          if(confirm("Khôi phục nội dung ban đầu của đoạn này? Ghi chú vẫn được giữ.")){
            replace(original,"Đã khôi phục bản gốc trong ô soạn. Chưa lưu.")
          }
        }}>Khôi phục bản gốc</button>
      {undo&&undo.after===body&&<button type="button" onClick={()=>{
        onChange(undo.before);setUndo(undefined);setNotice({text:"Đã hoàn tác trong ô soạn.",value:undo.before})
      }}>Hoàn tác</button>}
    </div>
    {original.length>1500&&<small>Bản gốc quá dài để khôi phục nguyên văn. Xem ở mục Nội dung ban đầu.</small>}
    {notice?.value===body&&<p role="status">{notice.text}</p>}
    {preview&&compareFrom!==compareTo&&<>
      <small>{applicable?"Nội dung hiện tại và đề xuất":"Nội dung trước và sau khi chỉnh sửa"}</small>
      <Comparison before={compareFrom} after={compareTo}/>
    </>}
  </div>
}
