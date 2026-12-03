import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("duck race can pause, resume, finish, replay and exclude the winner", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/randomizer");
  await page.getByRole("link", { name: "Mở đua vịt" }).click();
  const start = page.getByRole("button", { name: "Bắt đầu cuộc đua" });
  const podium = page.locator("[data-racer-id]");
  await expect(start).toBeDisabled();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Minh\nMinh\nÁnh");
  await page.getByRole("button", { name: "Thêm tên", exact: true }).click();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByLabel("Thời lượng (giây)").fill("5");
  await page.clock.install();
  await start.click({ clickCount: 2 });
  const stage = page.locator(".classroom-race");
  await expect(stage).toHaveAttribute("data-phase", "countdown");
  await page.getByRole("button", { name: "Tạm dừng" }).click();
  await page.clock.fastForward(20_000);
  await expect(stage).toHaveAttribute("data-phase", "paused");
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.clock.fastForward(4_000);
  await expect(stage).toHaveAttribute("data-phase", "running");
  await page.screenshot({ path: info.outputPath("duck-running.png"), scale: "css", caret: "initial" });
  await page.clock.fastForward(5_000);
  await expect(podium).toHaveCount(3);
  const order = await podium.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-racer-id")));
  await page.screenshot({ path: info.outputPath("duck-podium.png"), scale: "css", caret: "initial" });
  await page.getByRole("button", { name: "Chơi lại cuộc đua" }).click();
  await page.clock.fastForward(9_000);
  await expect(podium).toHaveCount(3);
  expect(await podium.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-racer-id")))).toEqual(order);
  await page.getByRole("button", { name: "Loại người thắng khỏi lượt sau" }).click();
  await expect(page.getByRole("button", { name: "Chơi lại cuộc đua" })).toBeDisabled();
  await start.click();
  await page.getByRole("button", { name: "Hủy cuộc đua" }).click();
  await expect(stage).toHaveAttribute("data-phase", "canceled");
  await expect(podium).toHaveCount(0);
});

test("horse race changes between individual and team modes and awards one place per team", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/randomizer");
  await page.getByRole("link", { name: "Mở đua ngựa" }).click();
  await expect(page).toHaveURL("/teaching/randomizer/horse");
  await expect(page.getByRole("heading", { name: "Đua ngựa", exact: true })).toBeVisible();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByLabel("Lớp học", { exact: true }).selectOption("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  await page.getByRole("button", { name: "Dùng danh sách lớp" }).click();
  await expect(page.getByText("Đã tải 2 học sinh.")).toBeVisible();
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Ánh\nBình");
  await page.getByRole("button", { name: "Thêm tên", exact: true }).press("Enter");
  await expect(page.getByText("4 người sẵn sàng")).toBeVisible();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  const start = page.getByRole("button", { name: "Bắt đầu cuộc đua" });
  await page.getByLabel("Thi đấu").selectOption("teams");
  await page.getByLabel("Số đội").fill("5");
  await expect(start).toBeDisabled();
  await page.getByLabel("Số đội").fill("2");
  await page.getByLabel("Thời lượng (giây)").fill("5");
  await page.clock.install();
  await start.click();
  await page.clock.fastForward(4000);
  await expect(page.locator(".classroom-race")).toHaveAttribute("data-phase", "running");
  await page.screenshot({ path: info.outputPath("horse-running.png"), scale: "css", caret: "initial" });
  await page.clock.fastForward(5000);
  const podium = page.locator("[data-racer-id]");
  await expect(podium).toHaveCount(2);
  await expect(podium.filter({ hasText: "Đội 1" })).toHaveCount(1);
  await expect(podium.filter({ hasText: "Đội 2" })).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("horse-podium.png"), scale: "css", caret: "initial" });
  await page.getByLabel("Thi đấu").selectOption("individual");
  await start.click();
  await page.clock.fastForward(9000);
  await expect(podium).toHaveCount(3);
  await expect(podium.filter({ hasText: "Đội" })).toHaveCount(0);
});

for (const kind of ["duck", "horse"]) {
  test(`${kind} renders 20 fixed lanes through countdown, race and replay`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
    await page.goto("/teaching/randomizer/" + kind);
    await expect(page.locator(".classroom-race")).toBeVisible();
    const names = page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" });
    if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).click();
    await names.fill(Array.from({ length: 20 }, (_, i) => `Học sinh mẫu ${i + 1}`).join("\n"));
    await page.getByRole("button", { name: "Thêm tên", exact: true }).click();
    if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).click();
    await page.getByLabel("Thời lượng (giây)").fill("5");
    await page.clock.install();
    await page.getByRole("button", { name: "Bắt đầu cuộc đua" }).press("Enter");
    const lanes = page.locator("[data-lane-racer]");
    await expect(lanes).toHaveCount(20);
    const laneIds = () => lanes.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-lane-racer")));
    const roster = await laneIds();
    expect(new Set(roster).size).toBe(20);
    if (info.project.name === "desktop") {
      for (const width of [1366, 1920]) {
        await page.setViewportSize({ width, height: width === 1366 ? 768 : 1080 });
        await page.getByRole("button", { name: "Toàn màn hình", exact: true }).click();
        await expect(lanes.first()).toBeInViewport({ ratio: 1 });
        await expect(lanes.last()).toBeInViewport({ ratio: 1 });
        await page.screenshot({ path: info.outputPath(`${kind}-${width}.png`), scale: "css" });
        await page.getByRole("button", { name: "Thoát toàn màn hình", exact: true }).click();
      }
    }
    for (const jump of [3400, 1300, 1000, 2600]) {
      await page.clock.fastForward(jump);
      expect(await laneIds()).toEqual(roster);
    }
    const podium = page.locator("[data-racer-id]");
    await expect(podium).toHaveCount(3);
    const winners = await podium.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-racer-id")));
    await page.getByRole("button", { name: "Chơi lại cuộc đua" }).click();
    await page.clock.fastForward(9000);
    await expect(podium).toHaveCount(3);
    expect(await laneIds()).toEqual(roster);
    expect(await podium.evaluateAll(nodes => nodes.map(node => node.getAttribute("data-racer-id")))).toEqual(winners);
  });
}
