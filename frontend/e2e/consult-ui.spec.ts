import {test,expect} from "@playwright/test"

const base=process.env.DTQG_WEB_URL
test.skip(!base,"Requires local review demo")

for(const [width,height] of [[375,667],[440,956],[1280,800]]){
  test("Consult layout and actions "+width,async({page})=>{
    await page.setViewportSize({width,height})
    const staff=width!==440
    const login=await page.request.post(base+"/api/v1/sessions",{data:{username:staff?"pharmacist":"buyer_a"}})
    expect(login.ok()).toBeTruthy()
    await page.goto(base+"/consult")
    const input=page.getByLabel("Câu hỏi tư vấn")
    const send=page.getByLabel("Gửi câu hỏi")
    const tabs=page.getByRole("button",{name:"Duyệt nguồn",exact:true})
    await expect(input).toBeInViewport()
    await expect(tabs).toHaveCount(staff?1:0)
    await expect(send).toBeDisabled()
    await page.getByText("Paracetamol là thuốc gì?").click()
    await expect(input).toBeFocused()
    await expect(input).toHaveValue("Paracetamol là thuốc gì?")
    const requests:Record<string,string>[]=[]
    let release!:()=>void
    const gate=new Promise<void>(resolve=>{release=resolve})
    await page.route("**/chat/drug-qa",async route=>{
      requests.push(route.request().postDataJSON())
      await gate
      if(requests.length===1)return route.fulfill({status:503,json:{detail:"Lỗi thử nghiệm"}})
      await route.fulfill({json:{outcome:"ANSWERED",subject:"Mẫu",topic:"usage",generator:"luna",
        answer:"Nội dung giả lập. ".repeat(46),disclaimer:"Dữ liệu kiểm thử",
        citations:[{chunk_id:1,document_title:"Mẫu",section_title:"Công dụng",page_ref:"Trang 1"}]}})
    })
    await input.press("Enter")
    await expect(page.getByText("Luna đang tra cứu…")).toBeVisible()
    await expect(send).toBeDisabled()
    release()
    await expect(page.getByRole("alert")).toContainText("Lỗi thử nghiệm")
    await expect(input).toHaveValue("Paracetamol là thuốc gì?")
    await send.click()
    await expect(page.locator(".reply>strong")).toHaveText("Luna")
    await page.getByText("Nói rõ hơn").click()
    await expect(page.locator(".turn .reference")).toHaveCount(2)
    expect(requests[2]).toMatchObject({previous_subject:"Mẫu",previous_topic:"usage"})
    await expect(page.locator(".turn").last().locator(".reply>strong")).toBeInViewport()
    await page.route("**/chat/sources/1",r=>r.fulfill({json:{source_name:"Mẫu",page_ref:"Trang 1",content:"Trích đoạn. ".repeat(200),metadata:{}}}))
    await page.locator(".reference>button").last().click()
    const modal=page.getByRole("dialog")
    await expect(modal.locator("blockquote")).toBeVisible()
    await expect(modal.getByLabel("Đóng nguồn")).toBeInViewport()
    await page.keyboard.press("Escape")
    await expect(modal).toBeHidden()
    await expect(input).toBeInViewport()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByText("Hỏi lại từ đầu",{exact:true}).click()
    await expect(page.locator(".turn")).toHaveCount(0)
    if(staff){
      await tabs.click()
      await expect(page.getByText("Hàng chờ đối chiếu",{exact:true}).first()).toBeVisible()
    }
  })
}
