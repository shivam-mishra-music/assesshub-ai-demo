import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/#requirement");
  await expect(page.getByRole("checkbox", { name: /Use live AI/ })).not.toBeChecked();
});

test("guided discovery can revisit a completed answer", async ({ page }) => {
  await page.getByText("Ask me questions instead").click();
  await page.getByRole("textbox").fill("Store associate");
  await page.getByText("Next question").click();
  await expect(page.getByText(/Question 2 of 5/)).toBeVisible();
  await page.getByText("Previous question").click();
  await expect(page.getByRole("textbox")).toHaveValue("Store associate");
});

test("AI opt-in survives refresh and can be revoked", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start with AI" }).click();
  await expect(page.getByRole("checkbox")).toBeChecked();
  await page.getByRole("button", { name: /Product questions/ }).click();
  await page.getByLabel("Your question").fill("What do recruiters see afterwards?");
  const response = page.waitForResponse((r) => r.url().endsWith("/questions"));
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  expect((await (await response).json()).questions[0].method).toBe("ai");
  await page.reload();
  const toggle = page.getByRole("checkbox");
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await page.reload();
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.goto("/");
  await page.getByRole("link", { name: "Continue with built-in rules" }).click();
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.goto("/");
  await page.getByRole("button", { name: /Banking/ }).click();
  await expect(toggle).toBeVisible();
  await expect(toggle).not.toBeChecked();
});

test("complete the six stages and restore the simulated handover", async ({ page }) => {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const fits = async () => expect(await page.locator("body").evaluate((b) => b.scrollWidth <= window.innerWidth)).toBe(true);
  await fits();
  await page.getByRole("button", { name: /Demo Retail/ }).click();
  await click("Recommend an assessment");
  await click("Take the sample");
  await click("Start");
  for (let i = 1; i <= 6; i++) {
    await expect(page.getByText(`Question ${i} of 6`)).toBeVisible();
    await page.locator("fieldset label").first().click();
    await click(i === 6 ? "Review" : "Next");
  }
  await click("Submit answers");
  await click("Open the employer report");
  await expect(page.getByText("Now you're the recruiter")).toBeVisible();
  await fits();
  await click("Ask about AssessHub");
  await page.getByLabel("Your question").fill("Where is candidate data stored?");
  await click("Ask");
  await expect(page.getByText(/There is no approved answer/)).toBeVisible();
  await click("Go to the next step");
  await page.getByText("Explore a trial").click();
  await click("Save the handover");
  await expect(page.getByText("Handover saved")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Handover saved")).toBeVisible();
  await expect(page.getByText(/Where is candidate data stored/)).toBeVisible();
  await fits();
});

test("landing page previews aggregate scores and opens the selected employer", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.getByRole("heading", {level: 1})).toContainText("Frontline hiring");
  await page.screenshot({path: info.outputPath("home.png"), fullPage:true});
  await page.getByRole("button", {name:"Open sample employer report"}).click();
  await expect(page.getByRole("dialog")).toContainText("4 / 6");
  await page.getByLabel("Close report").click();
  await page.getByRole("button", { name: /Banking/ }).click();
  await expect(page.getByText("Relationship executive", {exact:true})).toBeVisible();
  await page.getByLabel("AssessHub home").click();
  await page.getByRole("link", {name:"Start demo", exact:true}).click();
  await expect(page.getByRole("heading", {level: 1})).toContainText("Who do you need to hire");
});

test("motion follows the visitor's preference", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const heading = page.getByRole("heading", {level: 1});
  await expect(heading).toHaveCSS("animation-name", "rise");
  await expect(page.locator(".preview .meter div").first()).toHaveCSS("animation-name", "draw-bar");
  await page.getByRole("button", {name: "Open sample employer report"}).click();
  await expect(page.getByRole("dialog")).toHaveCSS("animation-name", "settle");
  await page.keyboard.press("Escape");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(heading).toHaveCSS("animation-name", "none");
  await expect(page.locator(".preview .meter div").first()).toHaveCSS("animation-name", "none");
});
