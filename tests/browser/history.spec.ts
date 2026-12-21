import { expect, test } from "@playwright/test";
import { demoReport, example } from "../../src/features/meeting/example";

for (const width of [390, 1440]) {
  test(
    "restores a saved meeting and its citations at " + width,
    async ({ page }) => {
      const url = "http://127.0.0.1:3219";
      const createdAt = "2026-01-10T12:00:00.000Z";
      let previousId = "77777777-7777-4777-8777-777777777777";
      const sentIds: string[] = [];
      await page.route("**/api/analyze", async (route) => {
        const { meetingId } = route.request().postDataJSON();
        sentIds.push(meetingId);
        if (sentIds.length === 1) {
          await route.fulfill({
            status: 503,
            json: { message: "Не удалось сохранить итоги." },
          });
        } else {
          await route.fulfill({ json: { ...demoReport, id: meetingId } });
        }
      });
      await page.route("**/api/meetings/**", async (route) => {
        const id = new URL(route.request().url()).pathname.split("/").at(-1);
        await route.fulfill({
          json: { id, createdAt, report: demoReport },
        });
      });
      await page.route(/\/api\/meetings(?:\?.*)?$/, async (route) => {
        await route.fulfill({
          json: {
            meetings: [
              {
                id: sentIds.length < 2 ? previousId : sentIds[0],
                createdAt,
                summary: demoReport.summary,
              },
            ],
            nextCursor: null,
          },
        });
      });
      expect((await page.request.get(url + "/api/meetings")).status()).toBe(
        401,
      );
      const login = await page.request.post(url + "/api/session", {
        data: { code: "test-pass" },
      });
      expect(login.ok()).toBe(true);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url);
      const desktop = width === 1440;
      const historyToggle = page.getByRole("button", {
        name: "История",
        exact: true,
      });
      const sidebar = page.getByRole("complementary", {
        name: "История встреч",
      });
      const historyLink = sidebar.getByRole("link", {
        name: new RegExp(demoReport.summary),
      });
      await expect(historyToggle).toHaveAttribute(
        "aria-expanded",
        String(desktop),
      );
      if (desktop) {
        await expect(historyLink).toBeVisible();
        await historyToggle.press("Enter");
        await expect(sidebar).toBeHidden();
        previousId = "88888888-8888-4888-8888-888888888888";
        await historyToggle.press("Enter");
        await expect(historyLink).toHaveAttribute(
          "href",
          "/?meeting=" + previousId,
        );
      } else {
        await expect(sidebar).toBeHidden();
      }
      const editor = page.getByRole("textbox", { name: "Текст встречи" });
      await editor.fill(example);
      await editor.press("Control+Enter");
      await expect(page.locator("main").getByRole("alert")).toHaveText(
        "Не удалось сохранить итоги.",
      );
      await expect(editor).toHaveValue(example);
      if (!desktop) await historyToggle.click();
      await historyLink.click();
      await page.getByRole("button", { name: "К редактору" }).click();
      await expect(editor).toHaveValue(example);
      await page.getByRole("button", { name: "Повторить" }).click();
      await expect(page.getByText("Исходный текст")).toBeVisible();
      expect(sentIds[0]).toMatch(/^[a-f0-9-]{36}$/);
      expect(sentIds).toEqual([sentIds[0], sentIds[0]]);
      await expect(page).toHaveURL(url + "/?meeting=" + sentIds[0]);
      if (desktop) {
        await expect(historyLink).toHaveAttribute("aria-current", "page");
        await expect(historyLink).toHaveAttribute(
          "href",
          "/?meeting=" + sentIds[0],
        );
      }
      await page.goBack();
      await editor.fill("Расшифровка другой встречи");
      await page.goForward();
      await expect(
        page.locator("main").getByText(demoReport.summary),
      ).toBeVisible();
      await expect(page.getByText("Исходный текст")).toHaveCount(0);
      await page.reload();
      await expect(
        page.locator("main").getByText(demoReport.summary),
      ).toBeVisible();
      await expect(page.getByText("Исходный текст")).toHaveCount(0);
      await page
        .getByRole("button", { name: "Источник" })
        .last()
        .press("Enter");
      await expect(page.locator("mark")).toHaveText("Борис проверит форму");
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
      await page.screenshot({
        path: "test-results/saved-meeting-" + width + ".png",
      });
      await page.getByRole("button", { name: "К задаче" }).press("Enter");
      await expect(
        page.getByRole("button", { name: "Источник" }).last(),
      ).toBeFocused();
      await page.getByRole("button", { name: "К редактору" }).click();
      await editor.fill("Новый черновик");
      if (!desktop) await historyToggle.click();
      await expect(historyLink).toBeVisible();
      await page.screenshot({ path: "test-results/history-" + width + ".png" });
      await historyLink.click();
      if (desktop) {
        await expect(sidebar).toBeVisible();
      } else {
        await expect(sidebar).toBeHidden();
        await expect(historyToggle).toBeFocused();
      }
      await page.getByRole("button", { name: "К редактору" }).click();
      await expect(editor).toHaveValue("Новый черновик");
      await page.getByRole("button", { name: "Выйти" }).click();
      await expect(page.getByLabel("Код доступа команды")).toBeVisible();
      await expect(historyToggle).toHaveCount(0);
      expect(
        (await page.request.get(url + "/api/meetings/" + sentIds[0])).status(),
      ).toBe(401);
      expect(sentIds).toHaveLength(2);
    },
  );
}
