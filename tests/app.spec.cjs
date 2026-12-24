const { test, expect } = require("@playwright/test");
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
async function create(p, action, title) {
  await click(p, action);
  await p.getByLabel("Name", { exact: true }).fill(title);
  await click(p, "Create");
  await expect(p.getByRole("heading", { name: title })).toBeVisible();
}
test("demo navigation, shortcuts and filters", async ({ page: p }, info) => {
  await p.goto("/?demo");
  await expect(p.getByText("Push Pull Legs").first()).toBeVisible();
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "test-results/" + info.project.name + ".png" });
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await click(p, "View workouts");
  await click(p, "01 Push");
  await expect(p.getByText("Sets · 3")).toHaveCount(4);
  await click(p, "Plans");
  await p.getByText("New workout").click();
  await p.getByRole("dialog").getByText("Full Body").click();
  await p.getByLabel("Name", { exact: true }).fill("Leg day");
  await click(p, "Create");
  await expect(p.getByRole("heading", { name: "Leg day" })).toBeVisible();
  await click(p, "Exercises");
  await expect(p.getByText("Results (50)")).toBeVisible();
  await click(p, "Back");
  await expect(p.locator(".row").first()).toBeVisible();
  await click(p, "Profile");
  await expect(p.getByText("Alex Nowak")).toBeVisible();
});
test("Spring REST contract with CSRF, set updates and deletion", async ({
  page: p,
  context,
}) => {
  await context.addCookies([
    { name: "XSRF-TOKEN", value: "abc", url: "http://localhost:5187" },
  ]);
  const calls = [],
    writes = [];
  await p.route("**/api/**", async (route) => {
    const req = route.request(),
      method = req.method(),
      path = new URL(req.url()).pathname;
    calls.push(method + " " + path);
    const body = req.postDataJSON();
    if (method !== "GET") writes.push([req.headers()["x-xsrf-token"], body]);
    if (method === "DELETE") return route.fulfill({ status: 204 });
    let json = [];
    if (path === "/api/me") json = { givenName: "Max", authorities: ["USER"] };
    if (path === "/api/exercises")
      json = [
        {
          id: "ex",
          name: "Barbell Front Squat",
          primaryMuscleGroups: ["CHEST"],
          secondaryMuscleGroups: [],
          instructions: "Push.",
        },
      ];
    if (method === "POST")
      json = {
        ...body,
        id: path.endsWith("workouts")
          ? "w"
          : path.endsWith("exercises")
            ? "entry"
            : "p",
        position: 1,
      };
    if (method === "PUT")
      json = { ...body, id: "entry", exerciseId: "ex", position: 1 };
    return route.fulfill({ json, status: method === "POST" ? 201 : 200 });
  });
  await p.goto("/");
  await create(p, "New plan", "My plan");
  await create(p, "Add workout", "Day A");
  await click(p, "Add exercise");
  await p.getByPlaceholder("Search exercises").fill("front");
  await p.getByText("Barbell Front Squat").click();
  await click(p, "Add to workout");
  await p.getByText("Sets · 3").click();
  await p.getByLabel("Sets").fill("4");
  await p.getByLabel("Min reps").fill("8");
  await click(p, "Save sets");
  await expect(p.getByRole("alert")).toBeVisible();
  await p.getByLabel("Max reps").fill("10");
  await click(p, "Save sets");
  await expect(p.getByText("Sets · 4 × 8–10 reps")).toBeVisible();
  await click(p, "Remove Barbell Front Squat");
  await click(p, "Remove from workout");
  await expect(p.getByText("Barbell Front Squat")).toHaveCount(0);
  expect(writes.every(([csrf]) => csrf === "abc")).toBeTruthy();
  expect(writes.slice(-3, -1).map((w) => w[1])).toEqual([
    {
      exerciseId: "ex",
      setsCount: 3,
      targetMinReps: null,
      targetMaxReps: null,
    },
    { setsCount: 4, targetMinReps: 8, targetMaxReps: 10 },
  ]);
  expect(calls.slice(-2)).toEqual([
    "PUT /api/training-plans/p/workouts/w/exercises/entry/sets",
    "DELETE /api/training-plans/p/workouts/w/exercises/entry",
  ]);
});
test("no silent demo fallback", async ({ page: p }) => {
  await p.route("**/api/**", (r) => r.fulfill({ status: 401 }));
  await p.goto("/");
  await expect(p.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(p.getByRole("link", { name: "Try demo" })).toBeVisible();
});

test("add squat and reload plan", async ({ page: p }) => {
  await p.goto("/?demo");
  await click(p, "View workouts");
  await click(p, "01 Push");
  await click(p, "Add exercise");
  await p.getByText("Barbell Front Squat", { exact: false }).first().click();
  await p.getByLabel("Sets").fill("0");
  await click(p, "Add to workout");
  await expect(p.getByRole("alert")).toBeVisible();
  await p.getByLabel("Sets").fill("5");
  await click(p, "Add to workout");
  await p.getByText("Sets · 5").click();
  await p.getByLabel("Min reps").fill("12");
  await p.getByLabel("Max reps").fill("12");
  await click(p, "Save sets");
  await expect(p.getByText("Sets · 5 × 12 reps")).toBeVisible();
  await p.reload();
  await click(p, "View workouts");
  await click(p, "01 Push");
  await expect(p.getByText("Sets · 5 × 12 reps")).toBeVisible();
});
