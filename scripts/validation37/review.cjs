// Offline component smoke test with a synthetic draft. Never calls the demo.
const {createRequire}=require("node:module")
const req=createRequire(require("node:path").resolve("frontend/package.json"))
const {chromium}=req("playwright")
const assert=require("node:assert/strict")
async function main(){
  const js=req("esbuild").buildSync({
    stdin:{resolveDir:require("node:path").resolve("frontend"),loader:"tsx",contents:`
      import {createRoot} from "react-dom/client"
      import {ReviewQueue} from "./src/ReviewQueue"
      const item={id:123,title:"DEMO",topic:"usage",part:1,edition:"2018",revision:1,
        state:"draft",comparison:"MATCHED",history:[],publishable:true,source:{
        title:"DEMO",edition:"2018",flags:[],spans:[{id:1,page:1}],body:"Demo content"},
        alternatives:[],suggested_notes:{"":"Synthetic check"},original:"Demo content",content:"sdfd11212213"}
      async function request(url,data){
        if(url.endsWith("quality"))return data.content===item.content?["Chuỗi bất thường"]:[]
        if(url.includes("review-queue"))return {total:1,items:[item],page:1,pending:1,approved:0}
        if(url.endsWith("123"))return item
        throw Error("Unexpected request")
      }
      createRoot(document.getElementById("root")).render(<ReviewQueue request={request}/>)
    `},jsx:"automatic",bundle:true,write:false,loader:{".css":"empty"}
  }).outputFiles[0].text
  const browser=await chromium.launch({channel:"msedge",headless:true})
  try{
    const page=await browser.newPage({offline:true})
    page.setDefaultTimeout(5000)
    await page.setContent('<div id="root"></div>')
    await page.addScriptTag({content:js})
    await page.getByRole("button",{name:/DEMO/}).click()
    await page.getByText("Chuỗi bất thường").waitFor()
    const sign=page.getByRole("button",{name:/Ký duyệt và kích hoạt/})
    const check=page.locator(".verify input")
    assert.equal(await sign.isEnabled(),false)
    assert.equal(await page.getByText("Lưu nháp",{exact:true}).isEnabled(),true)
    await check.check()
    assert.equal(await sign.isEnabled(),true)
    await page.locator("textarea").first().fill("Synthetic revised content")
    assert.equal(await check.isChecked(),false)
    await page.getByText("Chuỗi bất thường").waitFor({state:"hidden"})
    await page.waitForFunction(()=>!document.querySelector(".verify input").disabled)
    assert.equal(await sign.isEnabled(),false)
    console.log("PASS warning, draft, verification reset, clearance")
  }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exit(1)})
