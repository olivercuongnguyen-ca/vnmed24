import { test, expect } from "@playwright/test"

const origin = process.env.DAV_GROUPS_WEB
test.skip(!origin, "Set DAV_GROUPS_WEB to the isolated DAV web server")
const web = origin + "/medicines"
const api = origin + "/api/v1/medicines"

test("group pagination retains every matching product", async ({request}) => {
  const stats = await (await request.get(api+"/stats")).json()
  expect(stats).toEqual({groups:17859, medicines:19132, skus:20480})
  const products = new Map<string,number>()
  const grouped = new Map<string,number>()
  for (const page of [1,2,3]) {
    const query = "?q=paracetamol&limit=100&page="+page
    const old = await (await request.get(api+query)).json()
    const groups = await (await request.get(api+"/groups"+query)).json()
    expect(old.total).toBe(268)
    expect(groups.total).toBe(251)
    for(const item of old.items)
      products.set(item.registration,(products.get(item.registration)??0)+1)
    for(const group of groups.items) {
      expect(grouped.has(group.registration)).toBe(false)
      grouped.set(group.registration,group.matched)
    }
  }
  expect(grouped).toEqual(products)
  expect((await request.get(api+"/groups/INVALID")).status()).toBe(404)
  expect((await request.get(api+"/groups?limit=0")).status()).toBe(422)
  const flags = async (reg:string) => (await (await request.get(api+"/groups/"+reg)).json())
  expect((await flags("300110029723")).price_diff).toBe(true)
  expect((await flags("001410037423")).maker_diff).toBe(true)
  expect((await flags("893100346623")).otc_signal).toBe("review")
})

test("registration lookup, eight variants and mobile navigation", async ({page}) => {
  await page.setViewportSize({width:375,height:812})
  await page.goto(web)
  await expect(page.getByText(/17.859 số đăng ký/)).toBeVisible()
  await page.getByLabel("Tìm thuốc").fill("893710257225")
  await page.getByRole("button",{name:"Tìm kiếm"}).click()
  await expect(page.locator(".results a")).toHaveCount(1)
  await page.locator(".results a").click()
  await expect(page.locator("section")).toHaveCount(8)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByText("Danh sách thuốc").click()
  await expect(page.getByLabel("Tìm thuốc")).toHaveValue("893710257225")
})

test("conflicting price stays hidden on group and original ID", async ({page,request}) => {
  await page.goto(web+"?registration=VD-31429-19")
  await expect(page.getByText(/Chờ xác minh/)).toBeVisible()
  await page.locator("section h2 a").first().click()
  await expect(page.getByText(/Chờ xác minh/)).toBeVisible()
  await expect(page.locator("main")).not.toContainText("₫")
  const item = await (await request.get(origin+"/api/v1"+new URL(page.url()).pathname)).json()
  expect(item.packages[0].wholesale).toBeNull()
})

test("matched variants precede other strengths and filters combine",async ({page})=>{
  await page.goto(web+"?q=250ml&registration=400110020323")
  await expect(page.locator("section").first()).toContainText("Khớp bộ lọc")
  await expect(page.locator("section").last()).toContainText("Cùng số đăng ký")
  await expect(page.locator(".pack").first()).toContainText("₫")
  await page.goto(web+"?q=paracetamol&form=hon+dich+uong&classification=UNKNOWN")
  await expect(page.getByText(/ACE Paediatric Drops/).first()).toBeVisible()
  await page.goto(web+"?q=zzz-no-match-123")
  await expect(page.getByText(/Không tìm thấy thuốc phù hợp/)).toBeVisible()
})

test("connection failure never substitutes demo data",async ({page})=>{
  await page.route("**/medicines/groups**",route=>route.fulfill({status:503}))
  await page.goto(web)
  await expect(page.getByRole("status")).toContainText("Không thể tải danh mục")
  await expect(page.locator(".results a")).toHaveCount(0)
})
