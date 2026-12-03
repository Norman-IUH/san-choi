import { expect, test } from "@playwright/test";

test.use({ trace: "off" });
test.skip(!process.env.RANDOMIZER_FIXTURE_COOKIE, "Dùng fixture loopback.");

test("scoreboard receives teams without roster, scores, awards, undoes and resets", async ({ page, context, baseURL }, info) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: process.env.RANDOMIZER_FIXTURE_COOKIE!, url: baseURL!, sameSite: "Lax" }]);
  if (page.viewportSize()!.width <= 760) {
    let hydrate!: () => void;
    const scriptsReady = new Promise<void>(resolve => { hydrate = resolve; });
    await page.route(url => url.pathname.startsWith("/_next/") && url.pathname.endsWith(".js"), async route => {
      await scriptsReady;
      await route.continue();
    });
    try {
      await page.goto("/teaching/randomizer/teams", { waitUntil: "commit" });
      await page.getByText("Danh sách tham gia", { exact: true }).tap();
      await expect(page.locator(".wheel-participants")).toHaveAttribute("open", "");
    } finally { hydrate(); }
  } else await page.goto("/teaching/randomizer/teams");
  await page.getByRole("textbox", { name: "Tên người tham gia, mỗi dòng một tên" }).fill("Học sinh Mẫu\nÁnh\nBình");
  await page.getByRole("button", { name: "Thêm tên", exact: true }).click();
  await page.getByRole("button", { name: "Chia nhóm", exact: true }).click();
  await page.getByRole("button", { name: "Chuyển sang bảng điểm" }).click();
  await expect(page).toHaveURL("/teaching/tools/scoreboard");
  await expect(page.getByRole("heading", { name: /Đội 1/ })).toBeVisible();
  await expect(page.getByText("Học sinh Mẫu", { exact: false })).toHaveCount(0);
  await page.getByLabel("Tên đội mới").fill("Đội Hoa");
  await page.getByRole("button", { name: "Thêm đội" }).click();
  await page.getByLabel("Bước điểm").fill("3");
  await page.getByLabel("Mục tiêu điểm").fill("3");
  await page.getByRole("button", { name: "Cộng điểm Đội Hoa" }).click();
  await expect(page.getByRole("status")).toContainText("Đạt mục tiêu 3 điểm");
  await expect(page.getByRole("list", { name: "Xếp hạng đội" }).getByRole("listitem").first()).toContainText("Đội Hoa");
  await page.screenshot({ path: info.outputPath("team-scoreboard.png"), scale: "css", caret: "initial" });
  await page.getByRole("button", { name: "Trừ điểm Đội Hoa" }).click();
  await expect(page.getByRole("status")).toHaveCount(0);
  await page.getByRole("button", { name: "Hoàn tác điểm" }).click();
  await expect(page.getByRole("status")).toContainText("Đạt mục tiêu");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại điểm" }).click();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hoàn tác điểm" })).toBeDisabled();
});
