import { test, expect } from "@playwright/test";
import { example } from "../../src/features/meeting/example";
test("protected API, login and logout", async ({ page }) => {
  const url = "http://127.0.0.1:3219";
  const analyze = () =>
    page.request.post(url + "/api/analyze", { data: { text: example } });
  expect((await analyze()).status()).toBe(401);
  await page.goto(url);
  const code = page.getByLabel("Код доступа команды");
  await code.fill("incorrect");
  await code.press("Enter");
  await expect(page.getByText("Неверный код доступа.")).toBeVisible();
  await code.fill("test-pass");
  await code.press("Enter");
  await expect(
    page.getByRole("textbox", { name: "Текст встречи" }),
  ).toBeVisible();
  expect((await analyze()).status()).toBe(200);
  await page.getByLabel("Выйти").click();
  await expect(code).toBeVisible();
  expect((await analyze()).status()).toBe(401);
});
for (const width of [1440, 390]) {
  test("document and citation " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const editor = page.getByRole("textbox");
    await expect(editor).toBeEditable();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "test-results/editor-" + width + ".png" });
    await page.getByText("Вставить пример").click();
    await expect(editor).toHaveValue(example);
    await editor.press("Control+Enter");
    await expect(page.locator("li")).toHaveCount(2);
    await expect(page.locator("li").first()).not.toContainText("пятницу");
    await page.screenshot({ path: "test-results/result-" + width + ".png" });
    await page.getByRole("button", { name: "Источник" }).last().press("Enter");
    await expect(page.locator("mark")).toHaveText("Борис проверит форму");
    await expect(page.locator("mark")).toBeFocused();
    await page.getByText("К задаче").press("Enter");
    await expect(page.locator("details")).not.toHaveAttribute("open", "");
    await expect(
      page.getByRole("button", { name: "Источник" }).last(),
    ).toBeFocused();
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
    await page.getByText("Новая встреча").click();
    await expect(editor).toHaveValue("");
  });
}
test("validation, loading, failure, retry and empty list", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/analyze", async (route) => {
    requests++;
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (requests === 1)
      await route.fulfill({ status: 502, json: { message: "Ошибка сервера" } });
    else
      await route.fulfill({ json: { summary: "Обсудили отчёт.", tasks: [] } });
  });
  await page.goto("/");
  const editor = page.getByRole("textbox");
  await editor.fill("   ");
  await page.getByRole("button", { name: "Подвести итоги" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "Введите",
  );
  expect(requests).toBe(0);
  await editor.fill("Обсудили отчёт.");
  await editor.press("Control+Enter");
  await editor.press("Control+Enter");
  await expect(page.getByText("Подводим итоги…")).toBeDisabled();
  await expect(page.locator("main").getByRole("alert")).toHaveText(
    "Ошибка сервера",
  );
  await expect(editor).toHaveValue("Обсудили отчёт.");
  await page.getByText("Повторить").press("Enter");
  await expect(
    page.getByText("На встрече задачи не обсуждались."),
  ).toBeVisible();
  expect(requests).toBe(2);
});

test("expired session preserves the draft through login", async ({ page }) => {
  const url = "http://127.0.0.1:3219";
  const login = await page.request.post(url + "/api/session", {
    data: { code: "test-pass" },
  });
  expect(login.ok()).toBe(true);
  await page.goto(url);
  const code = page.getByLabel("Код доступа команды");
  const editor = page.getByRole("textbox", { name: "Текст встречи" });
  await editor.fill(example);
  const logout = await page.request.delete(url + "/api/session");
  expect(logout.ok()).toBe(true);
  await editor.press("Control+Enter");
  await expect(code).toBeVisible();
  await code.fill("test-pass");
  await code.press("Enter");
  await expect(editor).toHaveValue(example);
  await editor.press("Control+Enter");
  await expect(page.locator("li")).toHaveCount(2);
});

test("keyboard submission is blocked during logout", async ({ page }) => {
  const url = "http://127.0.0.1:3219";
  const login = await page.request.post(url + "/api/session", {
    data: { code: "test-pass" },
  });
  expect(login.ok()).toBe(true);
  await page.goto(url);
  const code = page.getByLabel("Код доступа команды");
  const editor = page.getByRole("textbox", { name: "Текст встречи" });
  await editor.fill(example);
  let analyses = 0;
  await page.route("**/api/analyze", async (route) => {
    analyses++;
    await route.fulfill({ status: 401, json: { message: "Expired" } });
  });
  let finishLogout!: () => void;
  const pending = new Promise<void>((resolve) => {
    finishLogout = resolve;
  });
  await page.route("**/api/session", async (route) => {
    await pending;
    await route.fulfill({ json: { ok: true } });
  });
  await page.getByLabel("Выйти").click();
  await expect(editor).not.toBeEditable();
  await editor.press("Control+Enter");
  finishLogout();
  await expect(code).toBeVisible();
  expect(analyses).toBe(0);
});
