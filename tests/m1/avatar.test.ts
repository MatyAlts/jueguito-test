import { chromium } from "@playwright/test";
import { it } from "vitest";
import { checkAvatarRegression } from "../helpers/avatar-regression";

it("keeps the name readable and the gaze specific to each actor", async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    const measurements = await checkAvatarRegression(page, process.env.VECINOS_VITE_ORIGIN || "http://localhost:5173");
    console.log("Avatar render observations", measurements);
  } finally {
    await browser.close();
  }
}, 45_000);
