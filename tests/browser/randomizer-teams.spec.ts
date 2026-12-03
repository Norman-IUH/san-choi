import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("team generator balances, honors locks, swaps and exports real CSV", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  await page.goto("/teaching/randomizer/teams");
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Minh\nMinh\nÁnh\nBình\nLan");
  await page.getByRole("button", { name: "Thêm tên", exact: true }).click();
  if (page.viewportSize()!.width <= 760) await page.getByText("Danh sách tham gia", { exact: true }).tap();
  await page.getByRole("button", { name: "Chia nhóm", exact: true }).click();
  const members = page.locator("[data-team-member]");
  await expect(members).toHaveCount(5);
  const firstTeam = page.getByRole("region", { name: "Đội 1", exact: true });
  const secondTeam = page.getByRole("region", { name: "Đội 2", exact: true });
  const first = (await firstTeam.locator("[data-team-member]").first().getAttribute("data-team-member"))!;
  const second = (await secondTeam.locator("[data-team-member]").first().getAttribute("data-team-member"))!;
  await page.getByLabel("Thành viên thứ nhất").selectOption(first);
  await page.getByLabel("Đổi với").selectOption(second);
  await page.getByRole("button", { name: "Đổi thành viên" }).click();
  await expect(firstTeam.locator(`[data-team-member="${second}"]`)).toBeVisible();
  await firstTeam.getByText("Tùy chỉnh đội").click();
  await firstTeam.getByLabel("Khóa đội").check();
  const locked = await firstTeam.locator("[data-team-member]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-team-member")));
  await page.getByRole("button", { name: "Chia lại", exact: true }).click();
  expect(await firstTeam.locator("[data-team-member]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-team-member")))).toEqual(locked);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Tải CSV" }).click()]);
  expect(file.suggestedFilename()).toBe("san-choi-chia-nhom.csv");
  const stream = await file.createReadStream();
  const chunks = [];
  for await (const chunk of stream!) chunks.push(chunk);
  const csv = Buffer.concat(chunks).toString("utf8");
  expect(csv.split("\r\n")).toHaveLength(6);
  expect(csv).toContain("Ánh");
  await page.screenshot({ path: info.outputPath("teams.png"), scale: "css", caret: "initial" });
});
