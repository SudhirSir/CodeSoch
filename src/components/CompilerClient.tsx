"use client";

import { useState } from "react";
import { Play, RotateCcw, Terminal, Trash2 } from "lucide-react";
import { CodeEditor } from "./CodeEditor";
import type { Language } from "@/lib/types";

type CompilerLang =
  | "JAVASCRIPT"
  | "TYPESCRIPT"
  | "PYTHON"
  | "CPP"
  | "C"
  | "JAVA"
  | "GO"
  | "CSHARP"
  | "SCALA";

const LANGUAGE_LABELS: Record<CompilerLang, string> = {
  CPP: "C++ (GCC)",
  C: "C (GCC)",
  JAVA: "Java (OpenJDK 22)",
  PYTHON: "Python 3",
  JAVASCRIPT: "JavaScript (Node VM)",
  TYPESCRIPT: "TypeScript 5.6",
  GO: "Go 1.27",
  CSHARP: "C# (.NET / Mono)",
  SCALA: "Scala 3",
};

const TEMPLATES: Record<
  CompilerLang,
  { label: string; code: string; stdin: string }[]
> = {
  CPP: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string name;\n    cin >> name;\n    cout << "Welcome to CodeSoch, " << name << "!" << endl;\n    return 0;\n}\n`,
    },
    {
      label: "Sum Array",
      stdin: "5\n10 20 30 40 50",
      code: `#include <iostream>\nusing namespace std;\n\nint main() {\n    int n, x, sum = 0;\n    if (cin >> n) {\n        for (int i = 0; i < n; i++) {\n            cin >> x;\n            sum += x;\n        }\n        cout << "Sum = " << sum << endl;\n    }\n    return 0;\n}\n`,
    },
  ],
  C: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `#include <stdio.h>\n\nint main() {\n    char name[100];\n    if (scanf("%99s", name) == 1) {\n        printf("Welcome to CodeSoch, %s!\\n", name);\n    }\n    return 0;\n}\n`,
    },
  ],
  JAVA: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `import java.util.*;\n\nclass Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String name = sc.hasNext() ? sc.next() : "CodeSoch";\n        System.out.println("Welcome to CodeSoch, " + name + "!");\n    }\n}\n`,
    },
  ],
  PYTHON: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `name = input().strip()\nprint(f"Welcome to CodeSoch, {name}!")\n`,
    },
    {
      label: "Two Sum",
      stdin: "2 7 11 15\n9",
      code: `nums = list(map(int, input().split()))\ntarget = int(input())\nseen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen:\n        print("Indices:", [seen[target - x], i])\n        break\n    seen[x] = i\n`,
    },
  ],
  JAVASCRIPT: [
    {
      label: "Hello & Stdin",
      stdin: "Aarav\n3",
      code: `const name = lines[0] || "CodeSoch";\nconst count = Number(lines[1] || 3);\nconsole.log(\`Welcome to CodeSoch, \${name}!\`);\nfor (let i = 1; i <= count; i++) console.log("Step", i);\n`,
    },
  ],
  TYPESCRIPT: [
    {
      label: "Hello TypeScript",
      stdin: "",
      code: `function greet(name: string, year: number): string {\n  return \`Welcome to CodeSoch (\${year}), \${name}!\`;\n}\n\nconsole.log(greet("Sudhir Tutorials", 2026));\n`,
    },
  ],
  GO: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `package main\n\nimport "fmt"\n\nfunc main() {\n    var name string\n    fmt.Scan(&name)\n    fmt.Printf("Welcome to CodeSoch, %s!\\n", name)\n}\n`,
    },
  ],
  CSHARP: [
    {
      label: "Hello & Stdin",
      stdin: "CodeSoch",
      code: `using System;\n\nclass Program {\n    static void Main() {\n        string name = Console.ReadLine() ?? "CodeSoch";\n        Console.WriteLine($"Welcome to CodeSoch, {name}!");\n    }\n}\n`,
    },
  ],
  SCALA: [
    {
      label: "Hello Scala 3",
      stdin: "",
      code: `@main def hello(): Unit =\n  println("Welcome to CodeSoch from Scala 3!")\n`,
    },
  ],
};

export function CompilerClient() {
  const [language, setLanguage] = useState<CompilerLang>("CPP");
  const [code, setCode] = useState(TEMPLATES.CPP[0].code);
  const [stdin, setStdin] = useState(TEMPLATES.CPP[0].stdin);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string>("");
  const [status, setStatus] = useState<string | null>(null);
  const [runtimeMs, setRuntimeMs] = useState<number | null>(null);

  const handleLanguageChange = (nextLang: CompilerLang) => {
    setLanguage(nextLang);
    const tpl = TEMPLATES[nextLang][0];
    setCode(tpl.code);
    setStdin(tpl.stdin);
    setOutput("");
    setStatus(null);
    setRuntimeMs(null);
  };

  const handleRun = async () => {
    setRunning(true);
    setStatus(null);
    try {
      const res = await fetch("/api/compiler/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, code, stdin }),
      });
      const data = await res.json();
      setStatus(data.status || (res.ok ? "SUCCESS" : "ERROR"));
      setRuntimeMs(data.runtimeMs ?? null);
      setOutput(data.output ?? data.error ?? "");
    } catch {
      setStatus("RUNTIME_ERROR");
      setOutput("Network error while running code.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Terminal className="h-4 w-4 text-blue-600" />
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value as CompilerLang)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-600"
          >
            {(Object.keys(LANGUAGE_LABELS) as CompilerLang[]).map((k) => (
              <option key={k} value={k}>
                {LANGUAGE_LABELS[k]}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES[language].map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setCode(tpl.code);
                  setStdin(tpl.stdin);
                  setOutput("");
                  setStatus(null);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleLanguageChange(language)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? "Compiling..." : "Run Code"}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CodeEditor
            value={code}
            onChange={setCode}
            language={"JAVASCRIPT" as Language}
            heightClass="h-[460px]"
          />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Custom Stdin */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Custom Input (stdin)
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                {LANGUAGE_LABELS[language]}
              </span>
            </div>
            <textarea
              rows={5}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Enter custom input lines here..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          {/* Console Output */}
          <div className="flex flex-1 flex-col rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Console Output
                </span>
                {status && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      status === "SUCCESS"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {status}
                    {runtimeMs !== null ? ` · ${runtimeMs}ms` : ""}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setOutput("");
                  setStatus(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            </div>
            <pre className="min-h-[210px] flex-1 overflow-auto whitespace-pre-wrap rounded-lg bg-[#0d1117] p-4 font-mono text-xs leading-6 text-slate-100">
              {output || "// Output will appear here when you click Run Code."}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
