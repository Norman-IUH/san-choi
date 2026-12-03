import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("draws with pointer and keyboard, undoes, redoes and exports actual PNG", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/tools/whiteboard");
  const surface = page.getByLabel("Bảng vẽ", { exact: true });
  await page.getByLabel("Nền bảng", { exact: true }).selectOption("grid");
  await surface.scrollIntoViewIfNeeded();
  const box = (await surface.boundingBox())!;
  if (info.project.name === "mobile") await page.touchscreen.tap(box.x + 60, box.y + 60);
  else {
    await page.mouse.move(box.x + 60, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(box.x + 140, box.y + 120, { steps: 8 });
    await page.mouse.up();
  }
  await expect(surface).toHaveAttribute("data-marks", "1");
  await page.getByLabel("Dụng cụ", { exact: true }).selectOption("rectangle");
  await surface.press("Space");
  await surface.press("ArrowRight");
  await surface.press("ArrowDown");
  await surface.press("Space");
  await expect(surface).toHaveAttribute("data-marks", "2");
  await page.getByRole("button", { name: "Hoàn tác nét" }).click();
  await expect(surface).toHaveAttribute("data-marks", "1");
  await page.getByRole("button", { name: "Làm lại nét" }).click();
  await expect(surface).toHaveAttribute("data-marks", "2");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Xuất PNG" }).click()]);
  const chunks = [];
  for await (const chunk of (await file.createReadStream())!) chunks.push(chunk);
  expect(Buffer.concat(chunks).subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  await page.screenshot({ path: info.outputPath("interactive-whiteboard.png"), scale: "css", caret: "initial" });
});
