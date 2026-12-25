import { CPP_UNITS_1_TO_3 } from "./cpp-units-1-3";
import { CPP_UNITS_4_TO_6 } from "./cpp-units-4-6";
import type { CppUnit } from "./cpp-course-types";

export const CPP_COURSE_UNITS: CppUnit[] = [
  ...CPP_UNITS_1_TO_3,
  ...CPP_UNITS_4_TO_6,
];

export type { CppUnit, CppChapter, CppCodingTask, CppMcq } from "./cpp-course-types";
