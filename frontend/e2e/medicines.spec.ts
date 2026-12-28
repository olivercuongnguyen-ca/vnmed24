import { expect, test } from "@playwright/test"

const origin = process.env.DAV_WEB
test.skip(!origin, "Set DAV_WEB to test a published DAV snapshot")

test("lookup via Supabase and compare detail to API", async ({ page, request }) => {
  await page.goto(origin!)
  await page.getByText("Tra cứu thuốc từ Cục Quản lý Dược").click()
  await expect(page.getByText("19.132 thuốc · 20.480 quy cách đóng gói")).toBeVisible()
  await page.getByLabel("Tìm thuốc").fill("paracetamol")
  await page.getByRole("button", {name:"Tìm kiếm"}).click()
  await expect(page.getByText("268 kết quả")).toBeVisible()
  await page.getByText("Trang sau").click()
  await expect(page.getByText("Trang 2 / 14")).toBeVisible()
  await page.getByLabel("Dạng bào chế").fill("hon dich uong")
  await page.getByRole("button", {name:"Tìm kiếm"}).click()
  await page.getByText("ACE Paediatric Drops").click()
  await expect(page.getByText("VN-23077-22")).toBeVisible()
  const id = new URL(page.url()).pathname.split("/").pop()
  const response = await request.get(origin + "/api/v1/medicines/" + id)
  const item = await response.json()
  expect(item.registration).toBe("VN-23077-22")
  await expect(page.getByText("Giá bán buôn dự kiến theo kê khai").first()).toBeVisible()
  await expect(page.getByText("Nguồn DAV #" + item.packages[0].external_id)).toBeVisible()
  await page.setViewportSize({width:375,height:800})
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.getByText("Danh sách thuốc").click()
  await expect(page.getByLabel("Dạng bào chế")).toHaveValue("hon dich uong")
  await page.getByLabel("Tìm thuốc").fill("zzz-no-match-123")
  await page.getByRole("button", {name:"Tìm kiếm"}).click()
  await expect(page.getByText(/Không tìm thấy thuốc phù hợp/)).toBeVisible()
})

test("connection failure never shows demo records", async ({page}) => {
  await page.route("**/api/v1/medicines**", route => route.fulfill({status:503}))
  await page.goto(origin + "/medicines")
  await expect(page.getByRole("status")).toContainText("Không thể tải danh mục")
  await expect(page.locator(".results a")).toHaveCount(0)
})
