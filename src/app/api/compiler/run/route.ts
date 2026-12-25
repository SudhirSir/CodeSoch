import { NextResponse } from "next/server";
import vm from "vm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

const JS_BLOCKED_PATTERNS = [
  /\bprocess\b/,
  /\brequire\s*\(/,
  /\bchild_process\b/,
  /\bglobalThis\b/,
  /\bmodule\s*\./,
  /\bexports\s*\./,
  /\b__dirname\b/,
  /\b__filename\b/,
  /\bBuffer\b/,
  /\.constructor\s*\.constructor/,
  /\beval\s*\(/,
  /\bnew\s+Function\b/,
];

const COMPILER_LANGS = [
  "JAVASCRIPT",
  "PYTHON",
  "CPP",
  "C",
  "JAVA",
  "TYPESCRIPT",
  "SCALA",
  "GO",
  "CSHARP",
] as const;

type CompilerLanguage = (typeof COMPILER_LANGS)[number];

const WANDBOX_COMPILER_MAP: Record<Exclude<CompilerLanguage, "JAVASCRIPT">, string> = {
  C: "gcc-head-c",
  CPP: "gcc-head",
  JAVA: "openjdk-jdk-22+36",
  PYTHON: "cpython-3.12.16",
  TYPESCRIPT: "typescript-5.6.2",
  SCALA: "scala-3.5.1",
  GO: "go-1.24.13",
  CSHARP: "dotnetcore-8.0.402",
};

const runSchema = z.object({
  language: z.enum(COMPILER_LANGS),
  code: z.string().min(1).max(50000),
  stdin: z.string().max(10000).optional(),
});

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`compiler:${session.userId}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        status: "RATE_LIMITED",
        output: "Rate limit exceeded (max 25 runs/min). Please wait a moment.",
        error: "Too many compiler requests.",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = runSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter valid code to run." },
        { status: 400 }
      );
    }

    const { language, code, stdin = "" } = parsed.data;
    const start = Date.now();

    // 1. JavaScript runs instantaneously inside isolated Node vm.Context
    if (language === "JAVASCRIPT") {
      const logs: string[] = [];
      const errors: string[] = [];
      const safeFormat = (...args: unknown[]) =>
        args
          .map((a) => {
            if (typeof a === "string") return a;
            try {
              return JSON.stringify(a);
            } catch {
              return String(a);
            }
          })
          .join(" ");

      const sandbox: Record<string, unknown> = {
        console: {
          log: (...args: unknown[]) => logs.push(safeFormat(...args)),
          info: (...args: unknown[]) => logs.push(safeFormat(...args)),
          warn: (...args: unknown[]) => logs.push(`[warn] ${safeFormat(...args)}`),
          error: (...args: unknown[]) => errors.push(safeFormat(...args)),
        },
        input: stdin,
        readInput: () => stdin,
        lines: stdin.replace(/\r/g, "").split("\n"),
        Math,
        JSON,
        Map,
        Set,
        Array,
        Object,
        String,
        Number,
        Boolean,
        RegExp,
        Date,
        parseInt,
        parseFloat,
        isNaN,
        isFinite,
      };

      const blocked = JS_BLOCKED_PATTERNS.find((re) => re.test(code));
      if (blocked) {
        return NextResponse.json({
          status: "RUNTIME_ERROR",
          stdout: "",
          stderr: "Blocked restricted token for sandbox safety.",
          runtimeMs: 1,
          output:
            "Security Policy: Restricted runtime access (e.g. process/require/eval/constructor escape) is blocked.",
        });
      }

      try {
        // Hardened vm.Context: disables eval/Function string codegen & wasm.
        // NOTE: For untrusted public multi-tenant scale, route JS to isolated Docker/Judge0 workers.
        const context = vm.createContext(sandbox, {
          codeGeneration: { strings: false, wasm: false },
        });
        vm.runInContext(code, context, { timeout: 1500 });
        const runtimeMs = Math.max(2, Date.now() - start);
        const stdout = logs.join("\n");
        const stderr = errors.join("\n");
        return NextResponse.json({
          status: stderr ? "RUNTIME_ERROR" : "SUCCESS",
          stdout,
          stderr,
          runtimeMs,
          output:
            stdout || stderr
              ? [stdout, stderr ? `Errors:\n${stderr}` : ""]
                  .filter(Boolean)
                  .join("\n\n")
              : "(Program finished with no output. Use console.log(...) to print results.)",
        });
      } catch (err) {
        const runtimeMs = Math.max(2, Date.now() - start);
        const msg = err instanceof Error ? err.message : "Execution error";
        return NextResponse.json({
          status: "RUNTIME_ERROR",
          stdout: logs.join("\n"),
          stderr: msg,
          runtimeMs,
          output: [logs.join("\n"), `Runtime Error: ${msg}`]
            .filter(Boolean)
            .join("\n\n"),
        });
      }
    }

    // 2. All other 8 languages execute in real sandboxed Linux compilers via Wandbox
    const compiler = WANDBOX_COMPILER_MAP[language];
    // For Java, Wandbox expects the public class name to match 'prog' if public; strip 'public ' from Main cleanly if needed
    const normalizedCode =
      language === "JAVA"
        ? code.replace(/\bpublic\s+class\s+Main\b/, "class Main")
        : code;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    try {
      const res = await fetch("https://wandbox.org/api/compile.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          code: normalizedCode,
          compiler,
          stdin,
        }),
      });
      clearTimeout(timer);

      if (!res.ok) {
        const txt = await res.text();
        return NextResponse.json({
          status: "RUNTIME_ERROR",
          runtimeMs: Date.now() - start,
          output: `Compiler service returned HTTP ${res.status}.\n${txt.slice(0, 300)}`,
        });
      }

      const data = (await res.json()) as {
        status?: string;
        compiler_error?: string;
        compiler_output?: string;
        program_output?: string;
        program_error?: string;
      };

      const runtimeMs = Math.max(10, Date.now() - start);
      const compileErr = (data.compiler_error || "").trim();
      const progOut = data.program_output || "";
      const progErr = (data.program_error || "").trim();
      const exitCode = data.status ?? "0";

      if (compileErr) {
        return NextResponse.json({
          status: "COMPILE_ERROR",
          stdout: progOut,
          stderr: compileErr,
          runtimeMs,
          output: `Compilation Error:\n${compileErr}`,
        });
      }

      const parts = [
        progOut ? progOut.trimEnd() : "",
        progErr ? `Stderr:\n${progErr}` : "",
      ].filter(Boolean);

      return NextResponse.json({
        status: exitCode === "0" ? "SUCCESS" : "RUNTIME_ERROR",
        stdout: progOut,
        stderr: progErr,
        runtimeMs,
        output:
          parts.length > 0
            ? parts.join("\n\n")
            : `(Program exited with code ${exitCode} and no output.)`,
      });
    } catch (err) {
      clearTimeout(timer);
      const msg =
        err instanceof Error && err.name === "AbortError"
          ? "Compilation timed out (18s limit)."
          : err instanceof Error
          ? err.message
          : "Unable to reach compiler service.";
      return NextResponse.json({
        status: "RUNTIME_ERROR",
        runtimeMs: Date.now() - start,
        output: `Execution Error: ${msg}`,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Compiler execution failed." },
      { status: 500 }
    );
  }
}
