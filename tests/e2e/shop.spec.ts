// Needs: npm i -D @playwright/test && npx playwright install chromium. Not run in the build environment.
import {test,expect} from "@playwright/test"
test("homepage loads and shop opens",async({page})=>{await page.goto("/");await expect(page.getByRole("heading",{name:/Rooted in tradition, worn with grace/i})).toBeVisible();await page.goto("/shop");await expect(page.getByRole("heading",{name:/shop/i})).toBeVisible()})
test("bag drawer opens",async({page})=>{await page.goto("/shop");await page.getByRole("button",{name:/Bag/}).click();await expect(page.getByText("Your bag is empty.")).toBeVisible()})
test("track page rejects unknown order",async({page})=>{await page.goto("/track");await page.fill('input[name="number"]',"NOPE");await page.fill('input[name="phone"]',"0000");await page.getByRole("button",{name:"Track"}).click();await expect(page.getByText("No order found",{exact:false})).toBeVisible()})
