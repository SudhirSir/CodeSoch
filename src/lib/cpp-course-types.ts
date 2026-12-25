export interface CppChapter {
  id: string;
  title: string;
  readMin: number;
  summary: string;
  notes: string[];
  codeTitle: string;
  codeExample: string;
  codeOutput?: string;
}

export interface CppCodingTask {
  id: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  statement: string;
  sampleInput: string;
  sampleOutput: string;
  starterCode: string;
  hint: string;
}

export interface CppMcq {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface CppUnit {
  number: number;
  code: string;
  title: string;
  subtitle: string;
  chapters: CppChapter[];
  codingTasks: CppCodingTask[];
  mcqs: CppMcq[];
}
