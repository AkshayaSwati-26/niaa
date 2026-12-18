import { expect, test } from "@playwright/test";

test("primary navigation stays client-side and routes render without console errors", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  let pageLoads = 0;
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("load", () => pageLoads++);
  await page.goto("/");
  await page.getByRole("button", { name: "Skip intro" }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
  const hrefs = await page.locator("header a[href^='/'], main a[href^='/'], footer a[href^='/']").evaluateAll(anchors => [...new Set(anchors.map(anchor => (anchor as HTMLAnchorElement).getAttribute("href") || "").filter(href => href && !href.startsWith("/api/")))]);
  for (const href of hrefs) {
    const link = page.locator(`a[href=${JSON.stringify(href)}]`).first();
    if (!(await link.isVisible())) continue;
    const beforeLoads = pageLoads;
    await link.click();
    const target = new URL(href, "http://localhost");
    await expect(page).toHaveURL(new RegExp(`${target.pathname.replaceAll("/", "\\/")}(?:$|\\?|#)`));
    await expect(page.locator("main h1, main h2").first()).toBeVisible();
    expect(pageLoads).toBe(beforeLoads);
    await page.goto("/");
  }
  expect(errors).toEqual([]);
});

test("internal links never use placeholder fragments", async ({ page }) => {
  for (const path of ["/", "/shop", "/bridal", "/story", "/cart", "/account"]) {
    await page.goto(path);
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
  }
});
