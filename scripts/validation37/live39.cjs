// Run only against the local demo, using a fresh browser context.
const {chromium}=require("node:module").createRequire(require("node:path").resolve("frontend/package.json"))("playwright")
const assert=require("node:assert/strict")
async function main(){
 const browser=await chromium.launch({channel:"msedge",headless:true})
 try {
  const page=await browser.newPage({viewport:{width:1280,height:780}})
  const root="http://127.0.0.1:13039"
  assert.equal((await page.request.get(root+"/session")).status(),401)
  const login=await page.request.post("http://127.0.0.1:13028/api/v1/sessions",{data:{username:"buyer_a"}})
  assert.equal(login.status(),201)
  assert.equal((await page.request.get(root+"/session")).status(),200)
  await page.goto(root+"/consult")
  async function step(q,wanted,click=false){
   const wait=page.waitForResponse(r=>r.url().endsWith("/chat/drug-qa"),{timeout:65000})
   if(click)await page.getByRole("button",{name:q,exact:true}).click()
   else{
     const input=page.getByLabel("Câu hỏi tư vấn")
     await input.fill(q)
     await input.press("Enter")
   }
   const response=await wait
   assert.equal(response.status(),200)
   const result=await response.json()
   const actual=result.citations[0]?.chunk_id||result.reason
   console.log(q,actual,result.outcome)
   assert.equal(actual,wanted)
   await page.getByText(result.answer,{exact:true}).last().waitFor()
  }
  await step("giới thiệu amykacin","DRUG_CONFIRMATION_REQUIRED")
  await page.screenshot({path:".local/confirm-39.png"})
  await step("AMIKACIN",352,true)
  await page.getByText("Hỏi lại từ đầu",{exact:true}).click()
  await step("chống chỉ định","DRUG_REQUIRED")
  await step("albimin","DRUG_CONFIRMATION_REQUIRED")
  await step("ALBUMIN",255,true)
  await step("tác dụng không mong muốn",257)
  await page.screenshot({path:".local/albumin-39.png"})
  await page.getByText("Hỏi lại từ đầu",{exact:true}).click()
  await page.setViewportSize({width:390,height:844})
  await step("chống chỉ định","DRUG_REQUIRED")
  await step("albumin",255)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exit(1)})
