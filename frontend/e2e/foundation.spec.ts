import { expect, test } from "@playwright/test"

for (const width of [390, 1280]) {
  test(`VNMED24 Workspace at ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height: 850})
    await page.goto(process.env.WEB_URL || "http://127.0.0.1:3000")
    await page.getByRole("button", {name:"Khách A"}).click()
    await expect(page.getByRole("heading", {name:"Gửi ảnh đơn thuốc"})).toBeVisible()
    expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(width)
  })
}
