import { expect, test } from "@playwright/test"

for (const width of [390, 1280]) {
  test(`VNMED24 foundation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({width, height: 850})
    await page.goto(new URL("/?health", process.env.WEB_URL || "http://127.0.0.1:3000").href)
    const status = page.getByRole("status")
    await expect(status).toContainText("đã sẵn sàng")
    await expect(page.getByText("Gửi ảnh đơn thuốc")).toBeVisible()
    await page.getByRole("button", { name: "Dược sĩ" }).click()
    await expect(page.getByText("Đối chiếu ảnh và duyệt đơn")).toBeVisible()
    await expect(page.getByText("Gửi ảnh đơn thuốc")).toHaveCount(0)
    expect(await page.locator("body").evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(width)
    await page.route("**/api/v1/health", route => route.fulfill({ status: 503 }))
    await page.getByRole("button", { name: "Kiểm tra lại" }).click()
    await expect(status).toContainText("Chưa kết nối")
    await page.unroute("**/api/v1/health")
    await page.getByRole("button", { name: "Kiểm tra lại" }).click()
    await expect(status).toContainText("đã sẵn sàng")
  })
}
