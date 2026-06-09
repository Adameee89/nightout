import { createServerFn } from "@tanstack/react-start";
import { execSync } from "node:child_process";
import { resolve } from "node:path";

const API_DIR = resolve(process.cwd(), "api");

type ScrapeResult = {
  ok: boolean;
  output: string;
  error?: string;
};

export const runScraper = createServerFn({ method: "POST" })
  .handler(async (): Promise<ScrapeResult> => {
    try {
      const output = execSync("python scrape.py", {
        cwd: API_DIR,
        timeout: 300_000,
        env: {
          ...process.env,
          PYTHONUNBUFFERED: "1",
        },
        maxBuffer: 10 * 1024 * 1024,
      });
      return {
        ok: true,
        output: output.toString("utf-8"),
      };
    } catch (e: unknown) {
      const err = e as Error & { stdout?: Buffer; stderr?: Buffer };
      return {
        ok: false,
        output: (err.stdout?.toString("utf-8") ?? "") + "\n" + (err.stderr?.toString("utf-8") ?? ""),
        error: err.message ?? String(e),
      };
    }
  });
