import { expect, test } from "@playwright/test";
import sharp from "sharp";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("dice renders preset, text and image faces and totals only numeric rolls", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/dice");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const kind = page.getByLabel("Kiểu xúc xắc", { exact: true });
  const roll = page.getByRole("button", { name: "Tung xúc xắc" });
  const faces = page.locator("[data-face]");
  await kind.selectOption("20");
  await page.getByLabel("Số xúc xắc").fill("3");
  await roll.click({ clickCount: 2 });
  await expect(faces).toHaveCount(3);
  const total = await faces.evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.textContent), 0));
  await expect(page.getByText(`Tổng ${total}`, { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath("virtual-dice.png"), scale: "css", caret: "initial" });
  await kind.selectOption("custom");
  await expect(roll).toBeDisabled();
  await page.getByRole("textbox", { name: /Mỗi dòng một mặt/ }).fill("Trái táo\nCon vịt");
  await roll.click();
  await expect(faces.first()).toHaveText(/Trái táo|Con vịt/);
  const image = await sharp({ create: { width: 12, height: 12, channels: 3, background: "#8ad4a8" } }).png().toBuffer();
  await kind.selectOption("photos");
  await page.locator("input[type=file]").setInputFiles(["apple", "duck"].map(name => ({ name: name + ".png", mimeType: "image/png", buffer: image })));
  await roll.click();
  await expect(page.locator(".dice-cube img")).toHaveCount(3);
  await expect.poll(() => page.locator(".dice-cube img").first().evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(12);
  await expect(page.locator(".dice-total")).toHaveCount(0);
  await page.getByText("Lịch sử tung", { exact: true }).click();
  await expect(page.locator(".classroom-score-history li")).toHaveCount(3);
});
