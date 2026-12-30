// Replay actual sandbox responses. Verify the UI submits exactly the corresponding requests.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const req=require('node:module').createRequire(path.resolve('frontend/package.json'))
const records=fs.readFileSync('.local/dialog39.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse)
async function run(){
 const files=req('esbuild').buildSync({
    stdin:{resolveDir:path.resolve("frontend"),loader:"tsx",contents:`
      import {createRoot} from "react-dom/client"
      import {Consult} from "./src/Consult"
      createRoot(document.getElementById("root")).render(<Consult staff={false}/>)
    `},jsx:"automatic",bundle:true,write:false,outdir:'dist'}).outputFiles
 const browser=await req('playwright').chromium.launch({channel:'msedge',headless:true})
 try{
  for(const width of [390,1280]){
   let sent=[]
   const page=await browser.newPage({viewport:{width,height:780}})
   page.setDefaultTimeout(5000)
   await page.route('**/*',async route=>{
     const request=route.request()
     if(request.url()==='http://localhost/')return route.fulfill({contentType:'text/html',body:'<div id="root" class="review"></div>'})
     if(!request.url().endsWith('/chat/drug-qa'))return route.abort()
     const row=records[sent.length]
     sent.push(request.postDataJSON())
     await route.fulfill({json:row.result})
   })
   await page.goto('http://localhost/')
   for(const f of files)if(f.path.endsWith('.css'))await page.addStyleTag({content:f.text})
   await page.addScriptTag({content:files.find(f=>f.path.endsWith('.js')).text})
   async function step(value,click=false){
     const index=sent.length
     if(click)await page.getByRole('button',{name:value,exact:true}).click()
     else{
      const input=page.getByLabel("Câu hỏi tư vấn")
      await input.fill(value)
      await input.press('Enter')
     }
     await page.getByText(records[index].result.answer,{exact:true}).last().waitFor()
     assert.deepEqual(sent[index],records[index].request)
   }
   const reset=()=>page.getByText('Hỏi lại từ đầu',{exact:true}).click()
   await step("giới thiệu amykacin")
   await step("AMIKACIN",true)
   await reset()
   await step("chống chỉ định")
   await step("albimin")
   await step("ALBUMIN",true)
   await step("tác dụng không mong muốn")
   await reset()
   await step("chống chỉ định")
   await step("albumin")
   assert.equal(sent.length,8)
   console.log(width,'PASS',sent.length)
   await page.close()
  }
 }finally{await browser.close()}
}
records.splice(6,0,records[2])
assert.deepEqual(records.map(v=>v.result.citations[0]?.chunk_id||0),[0,352,0,0,255,257,0,255])
run().catch(err=>{console.error(err);process.exit(1)})
