import {test,expect} from "@playwright/test"

test("buyer, pharmacist, shipper, return and cancellation", async ({browser})=>{
  test.setTimeout(120000)
  const url=process.env.WEB_URL || "http://127.0.0.1:3000"
  async function login(name:string){
    const p=await browser.newPage({viewport:{width:390,height:840}})
    await p.goto(url)
    await p.getByRole("button",{name,exact:true}).click()
    await p.getByRole("button",{name:"Giao dịch",exact:true}).click()
    await expect(p.locator(".oms")).toBeVisible()
    return p
  }
  const a=await login("Khách A"), p=await login("Dược sĩ"), s=await login("Giao hàng")
  const file=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")
  async function submit(){
    await a.getByLabel("Tệp đơn thuốc").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:file})
    const created=a.waitForResponse(r=>r.url().endsWith("/orders/from-prescription"))
    await a.getByRole("button",{name:"Gửi duyệt"}).click()
    const response=await created
    expect(response.status()).toBe(201)
    const result=await response.json()
    await expect(a.locator(".oms article")).toHaveAttribute("data-id",String(result.id))
    await expect(a.locator(".oms article")).toContainText("Chờ dược sĩ")
    return (await a.locator(".oms article").getAttribute("data-id"))!
  }
  const id=await submit()
  async function refresh(page:typeof a, num=id){
    await page.getByText("Làm mới", {exact:true}).click()
    await page.locator('[data-order="'+num+'"]').click()
    if(page!==s)await expect(page.locator(".oms article")).toHaveAttribute("data-id",num)
  }
  await refresh(p)
  await expect(p.getByLabel("Thuốc nội bộ").first()).toBeVisible()
  for (const input of await p.getByLabel("Số lượng").all()) await input.fill("1")
  for (const el of await p.getByLabel("Thuốc nội bộ").all()) await el.selectOption({index:1})
  await p.getByText("Duyệt và gửi báo giá").click()
  await expect(p.locator(".oms article")).toContainText("Chờ khách")
  await refresh(a)
  await a.getByText("Xác nhận báo giá").click()
  await expect(a.locator(".oms article")).toContainText("Chờ xuất")
  await refresh(p)
  await p.getByText("Xuất hàng",{exact:true}).click()
  await expect(p.locator(".oms article")).toContainText("Đã xuất")
  await refresh(s)
  await s.getByText("Bắt đầu giao").click()
  await s.getByText("Đã giao xong").click()
  await expect(s.locator('[data-order="'+id+'"]')).toHaveCount(0)
  await refresh(a)
  await a.getByLabel("Lý do").fill("Hoàn đơn thử")
  await a.getByText("Yêu cầu hoàn").click()
  await expect(a.locator(".oms article")).toContainText("Chờ duyệt hoàn")
  await refresh(p)
  await p.getByText("Duyệt hoàn", {exact:true}).click()
  await expect(p.locator(".oms article")).toContainText("Đã hoàn")
  const next=await submit()
  await a.getByText("Hủy đơn").click()
  await expect(a.locator(".oms article")).toContainText("Đã hủy")
  const last=await submit()
  expect(last).not.toBe(next)
  await refresh(p,last)
  await p.getByLabel("Lý do").fill("Ảnh không rõ")
  await p.getByText("Từ chối đơn").click()
  await expect(p.locator(".oms article")).toContainText("Ảnh không rõ")
  for (const page of [a,p,s]){
    expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(390)
    await page.close()
  }
})

test("submit the current image draft without uploading again", async ({page})=>{
  test.skip(!process.env.SYNTHETIC_RX,"requires the local model and synthetic image")
  test.setTimeout(140000)
  await page.goto(process.env.WEB_URL!)
  await page.getByRole("button",{name:"Khách A"}).click()
  await page.getByLabel("Chọn ảnh đơn").setInputFiles(process.env.SYNTHETIC_RX!)
  await page.getByText("Gửi ảnh và đọc đơn").click()
  const submit=page.getByRole("button",{name:/Gửi nháp #/})
  await expect(submit).toBeVisible({timeout:125000})
  const response=page.waitForResponse(r=>r.url().endsWith("/orders/from-prescription"))
  await submit.click()
  const created=await response
  expect(created.status()).toBe(201)
  const payload=await created.json()
  expect(payload.draft_id).toBeTruthy()
  await expect(page.locator(".oms article")).toHaveAttribute("data-id",String(payload.id))
})