import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const cookie = process.env.RANDOMIZER_FIXTURE_COOKIE;
  test.skip(!cookie, "Requires the isolated teacher fixture.");
  await context.addCookies([{ name: "sb-127-auth-token", value: cookie!, url: baseURL!, sameSite: "Lax" }]);
});

test("the four creation paths, offline AI fallback and secondary navigation fit and work with the keyboard", async ({ page }, info) => {
  await page.goto("/activities/new");
  const paths = page.getByRole("navigation", { name: "Cách tạo hoạt động" });
  await expect(paths.getByRole("link")).toHaveCount(4);
  await expect(paths.getByRole("link", { name: /Tự soạn/ })).toHaveAttribute("href", "#manual");
  await expect(paths.getByRole("link", { name: /Nhập tài liệu/ })).toHaveAttribute("href", "/activities/import");
  await expect(paths.getByRole("link", { name: /Thư viện tiếng Anh/ })).toHaveAttribute("href", "/library");
  const inferencing = process.env.AI_STUDIO_FIXTURE === "1";
  await expect(paths.getByRole("link", { name: inferencing ? /AI Activity Studio/ : /Tạo hoạt động nhanh/ }))
    .toHaveAttribute("href", inferencing ? "/activities/ai-studio" : "/activities/generate");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const management = nav.locator("summary");
  await expect(nav.getByRole("link", { name: "Kết quả" })).toBeHidden();
  await management.press("Enter");
  await expect(nav.getByRole("link", { name: "Kết quả" })).toBeVisible();
  await nav.getByRole("link", { name: "Kết quả" }).press("Escape");
  await expect(management).toBeFocused();
  await expect(nav.getByRole("link", { name: "Kết quả" })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath("creation-hub.png"), animations: "disabled" });
  if (!inferencing) {
    await page.goto("/activities/ai-studio");
    await expect(page.getByText("AI đang tắt trên môi trường này.", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Tạo hoạt động nhanh" })).toHaveAttribute("href", "/activities/generate");
  }
});

test("a temporary manual draft survives navigation and reload and clears after saving", async ({ page }) => {
  const path = "/activities/new?template=quiz";
  await page.goto(path);
  const title = page.getByLabel("Tên hoạt động", { exact: true });
  await title.fill("Bài soạn trên tab");
  const question = page.locator('textarea[name="content.0.prompt"]');
  await question.fill("Which animal can fly?");
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Hoạt động" }).click();
  await expect(page.getByRole("heading", { name: "Hoạt động của tôi" })).toBeVisible();
  await page.getByRole("link", { name: "Tạo hoạt động", exact: true }).click();
  await page.locator('#manual a[href="/activities/new?template=quiz"]').click();
  await expect(title).toHaveValue("Bài soạn trên tab");
  await page.reload();
  await expect(question).toHaveValue("Which animal can fly?");
  await page.getByRole("button", { name: "Xuất bản", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await page.reload();
  await expect(question).toHaveValue("Which animal can fly?");
  await page.getByRole("button", { name: "Lưu nháp", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã lưu thay đổi" })).toBeVisible();
  await page.goto(path);
  await expect(title).toHaveValue("");
});

test("saved activities link directly to edit and presentation, with unsaved edits held separately", async ({ page }) => {
  await page.goto("/activities");
  await page.getByRole("link", { name: "Chỉnh sửa Từ vựng lớp học" }).click();
  await expect(page.getByLabel("Tên hoạt động", { exact: true })).toHaveValue("Từ vựng lớp học");
  await page.getByLabel("Tên hoạt động", { exact: true }).fill("Tiêu đề chưa lưu");
  await page.getByRole("navigation", { name: "Điều hướng chính" }).getByRole("link", { name: "Hoạt động" }).click();
  await page.getByRole("link", { name: "Trình chiếu Từ vựng lớp học" }).click();
  await expect(page.getByRole("heading", { name: "Từ vựng lớp học" })).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: "Chỉnh sửa Từ vựng lớp học" }).click();
  await expect(page.getByLabel("Tên hoạt động", { exact: true })).toHaveValue("Tiêu đề chưa lưu");
});
