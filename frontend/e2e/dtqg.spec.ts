import {test,expect} from "@playwright/test"

test("read both editions and preview Ibuprofen without publishing",async({page})=>{
  test.skip(!process.env.DTQG_WEB_URL,"Requires a local imported review database")
  await page.goto(process.env.DTQG_WEB_URL+"/consult")
  await page.getByRole("button",{name:"Dược sĩ",exact:true}).click()
  await page.getByRole("button",{name:"Duyệt nguồn"}).click()
  await page.getByLabel("Tìm hoạt chất").fill("Ibuprofen")
  await page.getByLabel("Chủ đề",{exact:true}).selectOption("effects")
  await page.getByRole("button",{name:"Tìm đoạn"}).click()
  await page.getByRole("button",{name:/IBUPROFEN · 2018 · Tác dụng phụ/}).first().click()
  for(const year of ["2018","2022"]){
    await expect(page.getByRole("heading",{name:year+" · IBUPROFEN"})).toBeVisible()
  }
  await expect(page.getByLabel(/Nội dung tiếng Việt/)).not.toHaveValue("")
  const scans=await page.getByRole("link",{name:/Trang [0-9]/}).all()
  expect(scans.length).toBeGreaterThanOrEqual(2)
  for(const link of scans){
    const response=await page.request.get(new URL(await link.getAttribute("href") as string,page.url()).href)
    expect(response.headers()["content-type"]).toBe("image/jpeg")
  }
})
