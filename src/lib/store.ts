import fs from "fs";
import path from "path";
import crypto from "crypto";
import { hashPassword } from "./auth";
import { SDE_SHEET_PROBLEMS } from "./sde-sheet";
import { runProctorAIPipeline } from "./proctor-ai";
import type {
  AuditLog,
  College,
  Course,
  DatabaseState,
  ExamAttempt,
  ExamConfig,
  Problem,
  ProctorViolation,
  PublicUser,
  Role,
  Submission,
  TenantModule,
  User,
  ViolationSeverity,
  ViolationType,
} from "./types";

const DATA_FILE = path.join(process.cwd(), ".codesoch-data.json");

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function nowIso(offsetMin = 0): string {
  return new Date(Date.now() + offsetMin * 60_000).toISOString();
}

function buildSeedState(): DatabaseState {
  const colleges: College[] = [
    {
      id: "col_nitd",
      name: "NIT Delhi — Institute of Technology",
      slug: "nit-delhi",
      domain: "nit-delhi.edu",
      city: "New Delhi",
      status: "ACTIVE",
      plan: "ENTERPRISE",
      enabledModules: ["ACADEMIC", "TPC"],
      maxStudents: 5000,
      activeStudents: 3842,
      ssoEnabled: true,
      createdAt: nowIso(-14400),
    },
    {
      id: "col_dtu",
      name: "Delhi Technological University (TPC)",
      slug: "dtu",
      domain: "dtu.ac.in",
      city: "New Delhi",
      status: "ACTIVE",
      plan: "ENTERPRISE",
      enabledModules: ["TPC"],
      maxStudents: 8000,
      activeStudents: 6410,
      ssoEnabled: true,
      createdAt: nowIso(-10080),
    },
    {
      id: "col_bits",
      name: "Sudhir Academy of Computing (Academic)",
      slug: "sudhir-academy",
      domain: "sudhiracademy.in",
      city: "Ludhiana",
      status: "TRIAL",
      plan: "GROWTH",
      enabledModules: ["ACADEMIC"],
      maxStudents: 1500,
      activeStudents: 618,
      ssoEnabled: false,
      createdAt: nowIso(-2880),
    },
    {
      id: "col_techsprint",
      name: "TechSprint Systems (Hiring OA)",
      slug: "techsprint",
      domain: "techsprint.io",
      city: "Bengaluru",
      status: "ACTIVE",
      plan: "ENTERPRISE",
      enabledModules: ["CORPORATE_OA"],
      maxStudents: 2500,
      activeStudents: 412,
      ssoEnabled: true,
      createdAt: nowIso(-1800),
    },
  ];

  // Shared demo password hashes (scrypt) — password for all demo accounts is "CodeSoch@2026"
  const demoPass = hashPassword("CodeSoch@2026");

  const users: User[] = [
    {
      id: "usr_super",
      email: "admin@sudhirtutorials.in",
      passwordHash: demoPass,
      name: "Sudhir Singh",
      role: "SUPER_ADMIN",
      collegeId: null,
      phone: "+91 99142 87998",
      designation: "Founder & Super Administrator",
      department: "Platform Operations",
      address: "Ludhiana, Punjab, India",
      isActive: true,
      lastLoginAt: nowIso(-15),
      createdAt: nowIso(-20000),
    },
    {
      id: "usr_cadmin_nitd",
      email: "dean@nit-delhi.edu",
      passwordHash: demoPass,
      name: "Dr. Meera Nair",
      role: "COLLEGE_ADMIN",
      collegeId: "col_nitd",
      phone: "+91 98101 22334",
      employeeId: "NITD-ADM-01",
      designation: "Dean (Academics)",
      qualification: "Ph.D. Computer Science",
      department: "Administration",
      isActive: true,
      lastLoginAt: nowIso(-45),
      createdAt: nowIso(-14000),
    },
    {
      id: "usr_fac_sharma",
      email: "prof.sharma@nit-delhi.edu",
      passwordHash: demoPass,
      name: "Prof. Rajesh Sharma",
      role: "FACULTY",
      collegeId: "col_nitd",
      phone: "+91 98102 44556",
      employeeId: "NITD-CS-104",
      designation: "Associate Professor",
      qualification: "M.Tech (IIT Delhi)",
      specialization: "DSA & Distributed Systems",
      department: "Computer Science",
      joiningDate: "2019-07-15",
      isActive: true,
      lastLoginAt: nowIso(-20),
      createdAt: nowIso(-12000),
    },
    {
      id: "usr_stu_aarav",
      email: "aarav.verma@nit-delhi.edu",
      passwordHash: demoPass,
      name: "Aarav Verma",
      role: "STUDENT",
      collegeId: "col_nitd",
      phone: "+91 98765 43210",
      rollNumber: "2024CSE041",
      fatherName: "Rajeev Verma",
      course: "B.Tech",
      department: "Computer Science",
      batch: "2022-2026",
      semester: 5,
      cgpa: "8.62",
      gender: "Male",
      dob: "2004-03-18",
      address: "Model Town, Ludhiana",
      isActive: true,
      lastLoginAt: nowIso(-5),
      createdAt: nowIso(-9000),
    },
    {
      id: "usr_stu_ananya",
      email: "ananya.singh@nit-delhi.edu",
      passwordHash: demoPass,
      name: "Ananya Singh",
      role: "STUDENT",
      collegeId: "col_nitd",
      phone: "+91 98765 11223",
      rollNumber: "2024CSE019",
      fatherName: "Vikram Singh",
      course: "B.Tech",
      department: "Computer Science",
      batch: "2022-2026",
      semester: 5,
      cgpa: "9.14",
      gender: "Female",
      dob: "2004-08-09",
      address: "Sector 14, Rohini, New Delhi",
      isActive: true,
      lastLoginAt: nowIso(-8),
      createdAt: nowIso(-9000),
    },
    {
      id: "usr_stu_rohan",
      email: "rohan.mehta@nit-delhi.edu",
      passwordHash: demoPass,
      name: "Rohan Mehta",
      role: "STUDENT",
      collegeId: "col_nitd",
      phone: "+91 98765 77889",
      rollNumber: "2024CSE077",
      fatherName: "Sandeep Mehta",
      course: "B.Tech",
      department: "Computer Science",
      batch: "2022-2026",
      semester: 5,
      cgpa: "7.45",
      gender: "Male",
      dob: "2004-11-22",
      address: "Sarabha Nagar, Ludhiana",
      isActive: true,
      lastLoginAt: nowIso(-12),
      createdAt: nowIso(-9000),
    },
    {
      id: "usr_stu_priya",
      email: "priya.patel@dtu.ac.in",
      passwordHash: demoPass,
      name: "Priya Patel",
      role: "STUDENT",
      collegeId: "col_dtu",
      phone: "+91 98990 33445",
      rollNumber: "2024DTU108",
      fatherName: "Mahesh Patel",
      course: "B.Tech",
      department: "Software Engineering",
      batch: "2023-2027",
      semester: 3,
      cgpa: "8.88",
      gender: "Female",
      isActive: true,
      lastLoginAt: nowIso(-120),
      createdAt: nowIso(-6000),
    },
    {
      id: "usr_stu_kabir",
      email: "kabir.sharma@sudhiracademy.in",
      passwordHash: demoPass,
      name: "Kabir Sharma",
      role: "STUDENT",
      collegeId: "col_bits",
      phone: "+91 99141 66778",
      rollNumber: "2024SA014",
      fatherName: "Anil Sharma",
      course: "BCA",
      department: "Computer Science",
      batch: "2023-2026",
      semester: 4,
      cgpa: "8.20",
      gender: "Male",
      isActive: true,
      lastLoginAt: nowIso(-95),
      createdAt: nowIso(-2000),
    },
    {
      id: "usr_hr_techsprint",
      email: "hr@techsprint.io",
      passwordHash: demoPass,
      name: "Neha Kapoor",
      role: "FACULTY",
      collegeId: "col_techsprint",
      phone: "+91 98114 55667",
      employeeId: "TS-HR-09",
      designation: "Senior Technical Recruiter",
      department: "Talent Acquisition",
      isActive: true,
      lastLoginAt: nowIso(-40),
      createdAt: nowIso(-1500),
    },
  ];

  const courses: Course[] = [
    {
      id: "crs_dsa",
      collegeId: null,
      title: "Data Structures & Algorithms Foundations",
      slug: "dsa-foundations",
      description:
        "Master arrays, hash maps, sliding windows, stacks, queues, trees, and graphs with interview-grade problem sets.",
      level: "Beginner",
      durationHrs: 24,
      lessons: [
        {
          id: "les_1",
          courseId: "crs_dsa",
          title: "Big-O Complexity & Space Trade-offs",
          orderIndex: 1,
          durationMin: 18,
          contentMd:
            "Every scalable program starts with understanding time and space growth.\n\n• O(1): Constant lookup (Hash Map key access, array index)\n• O(log n): Halving search space (Binary Search)\n• O(n): Single pass scan (Two Pointers, Sliding Window)\n• O(n log n): Optimal comparison sorting (Merge Sort, Timsort)\n• O(n²): Nested loops — avoid when n ≥ 10⁴!",
          starterCode: `function sumArray(nums) {\n  // O(n) time, O(1) extra space\n  let total = 0;\n  for (const x of nums) total += x;\n  return total;\n}\nconsole.log(sumArray([2, 7, 11, 15]));`,
        },
        {
          id: "les_2",
          courseId: "crs_dsa",
          title: "Hash Maps & Frequency Counting",
          orderIndex: 2,
          durationMin: 22,
          contentMd:
            "Hash Maps convert quadratic O(n²) pair searches into linear O(n) single-pass solutions.\n\nKey pattern:\n1. Store seen values or indices as keys.\n2. Check for the complement (target - current) before inserting.\n3. Watch for duplicate keys and off-by-one indices.",
          starterCode: `function twoSum(nums, target) {\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (map.has(need)) return [map.get(need), i];\n    map.set(nums[i], i);\n  }\n  return [];\n}\nconsole.log(twoSum([2, 7, 11, 15], 9));`,
        },
        {
          id: "les_3",
          courseId: "crs_dsa",
          title: "Stacks & Valid Parentheses Pattern",
          orderIndex: 3,
          durationMin: 20,
          contentMd:
            "Stacks enforce LIFO (Last-In, First-Out) order — ideal for nested syntax, expression parsing, monotonic windows, and DFS.\n\nRule of thumb: whenever the most recent unresolved item must match first, reach for a stack.",
          starterCode: `function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else stack.push(ch);\n  }\n  return stack.length === 0;\n}\nconsole.log(isValid("({[]})"));`,
        },
      ],
    },
    {
      id: "crs_sys",
      collegeId: null,
      title: "System Design & Scalable Web Engineering",
      slug: "system-design-web",
      description:
        "Learn caching, rate limiting, message queues, database sharding, and how platforms like CodeSoch handle 10,000+ concurrent users.",
      level: "Intermediate",
      durationHrs: 16,
      lessons: [
        {
          id: "les_4",
          courseId: "crs_sys",
          title: "Handling 10,000+ Concurrent Exam Starts",
          orderIndex: 1,
          durationMin: 25,
          contentMd:
            "When 10,000 students click 'Start Exam' at 10:00 AM sharp, naive architectures collapse due to DB connection exhaustion.\n\nSolution stack:\n• Edge CDN caching for static bundles & problem text\n• Stateless API pods autoscaled behind an L7 load balancer\n• Redis session lookups + distributed rate limiters\n• PgBouncer transaction pooling in front of PostgreSQL",
          starterCode: `// Simple token bucket rate limiter concept\nclass RateLimiter {\n  constructor(maxTokens) { this.tokens = maxTokens; }\n  allow() {\n    if (this.tokens <= 0) return false;\n    this.tokens--;\n    return true;\n  }\n}\nconst rl = new RateLimiter(3);\nconsole.log(rl.allow(), rl.allow(), rl.allow(), rl.allow());`,
        },
      ],
    },
  ];

  const problems: Problem[] = [
    {
      id: "prob_twosum",
      collegeId: null,
      title: "Two Sum",
      slug: "two-sum",
      difficulty: "EASY",
      category: "Arrays & Hashing",
      description:
        "Given an array of integers `nums` and an integer `target`, return the indices of the two numbers such that they add up to `target`.\n\nAssume each input has exactly one solution, and you may not use the same element twice. Return the answer as a JSON array `[i, j]`.",
      constraints:
        "2 ≤ nums.length ≤ 10⁴\n-10⁹ ≤ nums[i], target ≤ 10⁹\nExactly one valid answer exists.",
      starterJs: `// Implement solve(nums, target) and return [i, j]\nfunction solve(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n`,
      starterPy: `def solve(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        need = target - num\n        if need in seen:\n            return [seen[need], i]\n        seen[num] = i\n    return []\n`,
      starterCpp: `#include <vector>\n#include <unordered_map>\nusing namespace std;\n\nvector<int> solve(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < nums.size(); i++) {\n        int need = target - nums[i];\n        if (seen.count(need)) return {seen[need], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}\n`,
      starterJava: `import java.util.*;\n\nclass Solution {\n    public int[] solve(int[] nums, int target) {\n        Map<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n            seen.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}\n`,
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      testCases: [
        { id: "tc_1", input: "[[2,7,11,15], 9]", expected: "[0,1]", isHidden: false },
        { id: "tc_2", input: "[[3,2,4], 6]", expected: "[1,2]", isHidden: false },
        { id: "tc_3", input: "[[3,3], 6]", expected: "[0,1]", isHidden: true },
        { id: "tc_4", input: "[[-1,-2,-3,-4,-5], -8]", expected: "[2,4]", isHidden: true },
      ],
    },
    {
      id: "prob_parens",
      collegeId: null,
      title: "Valid Parentheses",
      slug: "valid-parentheses",
      difficulty: "EASY",
      category: "Stacks",
      description:
        "Given a string `s` containing only `'('`, `')'`, `'{'`, `'}'`, `'['` and `']'`, determine if the input string is valid.\n\nA string is valid if open brackets are closed by the same type of bracket in the correct order.",
      constraints: "1 ≤ s.length ≤ 10⁴\ns consists of parentheses only.",
      starterJs: `// Implement solve(s) and return true or false\nfunction solve(s) {\n  const stack = [];\n  const map = { ")": "(", "}": "{", "]": "[" };\n  for (const ch of s) {\n    if (ch in map) {\n      if (stack.pop() !== map[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}\n`,
      starterPy: `def solve(s):\n    stack = []\n    pairs = {')': '(', '}': '{', ']': '['}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return len(stack) == 0\n`,
      starterCpp: `#include <stack>\n#include <string>\nusing namespace std;\n\nbool solve(string s) {\n    stack<char> st;\n    for (char ch : s) {\n        if (ch == '(' || ch == '{' || ch == '[') st.push(ch);\n        else {\n            if (st.empty()) return false;\n            char t = st.top(); st.pop();\n            if ((ch == ')' && t != '(') || (ch == '}' && t != '{') || (ch == ']' && t != '[')) return false;\n        }\n    }\n    return st.empty();\n}\n`,
      starterJava: `import java.util.*;\n\nclass Solution {\n    public boolean solve(String s) {\n        Deque<Character> st = new ArrayDeque<>();\n        for (char ch : s.toCharArray()) {\n            if (ch == '(' || ch == '{' || ch == '[') st.push(ch);\n            else {\n                if (st.isEmpty()) return false;\n                char t = st.pop();\n                if ((ch == ')' && t != '(') || (ch == '}' && t != '{') || (ch == ']' && t != '[')) return false;\n            }\n        }\n        return st.isEmpty();\n    }\n}\n`,
      timeLimitMs: 1500,
      memoryLimitMb: 128,
      testCases: [
        { id: "tc_p1", input: '["()[]{}"]', expected: "true", isHidden: false },
        { id: "tc_p2", input: '["(]"]', expected: "false", isHidden: false },
        { id: "tc_p3", input: '["({[]})"]', expected: "true", isHidden: true },
        { id: "tc_p4", input: '["((("]', expected: "false", isHidden: true },
      ],
    },
    {
      id: "prob_subarray",
      collegeId: null,
      title: "Maximum Subarray Sum (Kadane)",
      slug: "maximum-subarray",
      difficulty: "MEDIUM",
      category: "Dynamic Programming",
      description:
        "Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.",
      constraints: "1 ≤ nums.length ≤ 10⁵\n-10⁴ ≤ nums[i] ≤ 10⁴",
      starterJs: `// Implement solve(nums) and return the maximum subarray sum\nfunction solve(nums) {\n  let best = nums[0];\n  let curr = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}\n`,
      starterPy: `def solve(nums):\n    best = curr = nums[0]\n    for x in nums[1:]:\n        curr = max(x, curr + x)\n        best = max(best, curr)\n    return best\n`,
      starterCpp: `#include <vector>\n#include <algorithm>\nusing namespace std;\n\nint solve(vector<int>& nums) {\n    int best = nums[0], curr = nums[0];\n    for (int i = 1; i < nums.size(); i++) {\n        curr = max(nums[i], curr + nums[i]);\n        best = max(best, curr);\n    }\n    return best;\n}\n`,
      starterJava: `class Solution {\n    public int solve(int[] nums) {\n        int best = nums[0], curr = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            curr = Math.max(nums[i], curr + nums[i]);\n            best = Math.max(best, curr);\n        }\n        return best;\n    }\n}\n`,
      timeLimitMs: 2000,
      memoryLimitMb: 256,
      testCases: [
        { id: "tc_m1", input: "[[-2,1,-3,4,-1,2,1,-5,4]]", expected: "6", isHidden: false },
        { id: "tc_m2", input: "[[1]]", expected: "1", isHidden: false },
        { id: "tc_m3", input: "[[5,4,-1,7,8]]", expected: "23", isHidden: true },
        { id: "tc_m4", input: "[[-3,-2,-5,-1]]", expected: "-1", isHidden: true },
      ],
    },
    {
      id: "prob_palindrome",
      collegeId: null,
      title: "Valid Palindrome Check",
      slug: "valid-palindrome",
      difficulty: "EASY",
      category: "Two Pointers",
      description:
        "Given a string `s`, return `true` if it is a palindrome after converting all uppercase letters to lowercase and removing all non-alphanumeric characters.",
      constraints: "1 ≤ s.length ≤ 2 × 10⁵",
      starterJs: `// Implement solve(s) and return true or false\nfunction solve(s) {\n  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, "");\n  let l = 0, r = clean.length - 1;\n  while (l < r) {\n    if (clean[l] !== clean[r]) return false;\n    l++; r--;\n  }\n  return true;\n}\n`,
      starterPy: `import re\ndef solve(s):\n    clean = re.sub(r'[^a-z0-9]', '', s.lower())\n    return clean == clean[::-1]\n`,
      starterCpp: `#include <string>\n#include <cctype>\nusing namespace std;\n\nbool solve(string s) {\n    int l = 0, r = (int)s.size() - 1;\n    while (l < r) {\n        while (l < r && !isalnum(s[l])) l++;\n        while (l < r && !isalnum(s[r])) r--;\n        if (tolower(s[l]) != tolower(s[r])) return false;\n        l++; r--;\n    }\n    return true;\n}\n`,
      starterJava: `class Solution {\n    public boolean solve(String s) {\n        int l = 0, r = s.length() - 1;\n        while (l < r) {\n            while (l < r && !Character.isLetterOrDigit(s.charAt(l))) l++;\n            while (l < r && !Character.isLetterOrDigit(s.charAt(r))) r--;\n            if (Character.toLowerCase(s.charAt(l)) != Character.toLowerCase(s.charAt(r))) return false;\n            l++; r--;\n        }\n        return true;\n    }\n}\n`,
      timeLimitMs: 1500,
      memoryLimitMb: 128,
      testCases: [
        { id: "tc_pl1", input: '["A man, a plan, a canal: Panama"]', expected: "true", isHidden: false },
        { id: "tc_pl2", input: '["race a car"]', expected: "false", isHidden: false },
        { id: "tc_pl3", input: '[" "]', expected: "true", isHidden: true },
      ],
    },
  ];

  const exams: ExamConfig[] = [
    {
      id: "exm_dsa_mid",
      collegeId: "col_nitd",
      creatorId: "usr_fac_sharma",
      creatorName: "Prof. Rajesh Sharma",
      title: "DSA Mid-Semester Proctored Practical",
      courseCode: "CS-301",
      description:
        "Strict anti-cheat practical exam covering Hashing, Stacks, and Kadane's Algorithm. Fullscreen, clipboard lock, extension scan, and single-monitor enforcement are active.",
      durationMin: 60,
      maxStrikes: 3,
      requireFullscreen: true,
      blockCopyPaste: true,
      detectExtensions: true,
      detectScreenShare: true,
      requireSingleMonitor: true,
      status: "LIVE",
      problemIds: ["prob_twosum", "prob_parens", "prob_subarray"],
      startsAt: nowIso(-30),
      endsAt: nowIso(180),
      createdAt: nowIso(-1440),
    },
    {
      id: "exm_cp_mock",
      collegeId: "col_nitd",
      creatorId: "usr_fac_sharma",
      creatorName: "Prof. Rajesh Sharma",
      title: "Placement Readiness Coding Mock",
      courseCode: "CS-PRAC",
      description:
        "Timed placement practice exam with relaxed strike limit (5 strikes) so students can test the proctored environment safely.",
      durationMin: 45,
      maxStrikes: 5,
      requireFullscreen: true,
      blockCopyPaste: true,
      detectExtensions: true,
      detectScreenShare: true,
      requireSingleMonitor: false,
      status: "LIVE",
      problemIds: ["prob_twosum", "prob_palindrome"],
      startsAt: nowIso(-60),
      endsAt: nowIso(4320),
      createdAt: nowIso(-2880),
    },
    {
      id: "exm_ts_sde_oa",
      collegeId: "col_techsprint",
      creatorId: "usr_hr_techsprint",
      creatorName: "Neha Kapoor",
      title: "TechSprint SDE-1 Hiring OA",
      courseCode: "TS-OA-01",
      description:
        "Online hiring assessment for SDE-1 applicants. Strictly zero-AI with fullscreen lock, tab-shift tracking, and hidden test cases.",
      durationMin: 60,
      maxStrikes: 3,
      requireFullscreen: true,
      blockCopyPaste: true,
      detectExtensions: true,
      detectScreenShare: true,
      requireSingleMonitor: true,
      status: "LIVE",
      problemIds: ["prob_twosum", "prob_parens"],
      startsAt: nowIso(-60),
      endsAt: nowIso(10080),
      createdAt: nowIso(-1000),
    },
  ];

  const attempts: ExamAttempt[] = [
    {
      id: "att_ananya",
      examId: "exm_dsa_mid",
      collegeId: "col_nitd",
      userId: "usr_stu_ananya",
      studentName: "Ananya Singh",
      rollNumber: "2024CSE019",
      status: "IN_PROGRESS",
      strikes: 0,
      riskScore: 4,
      score: 100,
      maxScore: 150,
      startedAt: nowIso(-22),
      lastHeartbeat: nowIso(-1),
      answers: {},
    },
    {
      id: "att_rohan",
      examId: "exm_dsa_mid",
      collegeId: "col_nitd",
      userId: "usr_stu_rohan",
      studentName: "Rohan Mehta",
      rollNumber: "2024CSE077",
      status: "FLAGGED",
      strikes: 2,
      riskScore: 72,
      score: 50,
      maxScore: 150,
      startedAt: nowIso(-25),
      lastHeartbeat: nowIso(-1),
      answers: {},
    },
  ];

  const violations: ProctorViolation[] = [
    {
      id: "vio_1",
      attemptId: "att_rohan",
      examId: "exm_dsa_mid",
      userId: "usr_stu_rohan",
      studentName: "Rohan Mehta",
      rollNumber: "2024CSE077",
      type: "TAB_SWITCH",
      severity: "HIGH",
      message: "Browser tab lost visibility for 6.4 seconds during exam.",
      metadata: { durationSec: 6.4 },
      createdAt: nowIso(-14),
    },
    {
      id: "vio_2",
      attemptId: "att_rohan",
      examId: "exm_dsa_mid",
      userId: "usr_stu_rohan",
      studentName: "Rohan Mehta",
      rollNumber: "2024CSE077",
      type: "COPY_PASTE_ATTEMPT",
      severity: "MEDIUM",
      message: "Blocked unauthorized paste (Ctrl+V) inside code editor.",
      metadata: { action: "paste" },
      createdAt: nowIso(-9),
    },
  ];

  const submissions: Submission[] = [
    {
      id: "sub_1",
      userId: "usr_stu_aarav",
      problemId: "prob_twosum",
      language: "JAVASCRIPT",
      code: problems[0].starterJs,
      status: "ACCEPTED",
      passedCases: 4,
      totalCases: 4,
      runtimeMs: 42,
      output: "All 4 test cases passed (including 2 hidden).",
      createdAt: nowIso(-180),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: "aud_1",
      collegeId: null,
      userId: "usr_super",
      userName: "Sudhir Singh",
      action: "COLLEGE_ONBOARDED",
      entity: "College",
      entityId: "col_bits",
      details: "Provisioned tenant 'Sudhir Academy of Computing' (1,500 seats, TRIAL).",
      createdAt: nowIso(-2880),
    },
    {
      id: "aud_2",
      collegeId: "col_nitd",
      userId: "usr_fac_sharma",
      userName: "Prof. Rajesh Sharma",
      action: "EXAM_PUBLISHED",
      entity: "Exam",
      entityId: "exm_dsa_mid",
      details: "Published 'DSA Mid-Semester Proctored Practical' with strict anti-cheat rules.",
      createdAt: nowIso(-1440),
    },
    {
      id: "aud_3",
      collegeId: "col_nitd",
      userId: "usr_stu_rohan",
      userName: "Rohan Mehta",
      action: "PROCTOR_HIGH_RISK",
      entity: "ExamAttempt",
      entityId: "att_rohan",
      details: "Risk score escalated to 72/100 after TAB_SWITCH and COPY_PASTE_ATTEMPT.",
      createdAt: nowIso(-9),
    },
  ];

  return {
    colleges,
    users,
    courses,
    completedLessons: { usr_stu_aarav: ["les_1"] },
    problems,
    exams,
    attempts,
    violations,
    submissions,
    auditLogs,
    practiceAttempts: [
      {
        id: "pa_1",
        userId: "usr_stu_aarav",
        collegeId: "col_nitd",
        category: "APTITUDE",
        score: 4,
        totalQuestions: 5,
        accuracyPct: 80,
        timeTakenSec: 210,
        weakTopics: ["Probability"],
        createdAt: nowIso(-240),
      },
      {
        id: "pa_2",
        userId: "usr_stu_aarav",
        collegeId: "col_nitd",
        category: "OS",
        score: 2,
        totalQuestions: 4,
        accuracyPct: 50,
        timeTakenSec: 185,
        weakTopics: ["Memory Management", "Deadlocks"],
        createdAt: nowIso(-190),
      },
      {
        id: "pa_3",
        userId: "usr_stu_ananya",
        collegeId: "col_nitd",
        category: "APTITUDE",
        score: 5,
        totalQuestions: 5,
        accuracyPct: 100,
        timeTakenSec: 180,
        weakTopics: [],
        createdAt: nowIso(-300),
      },
      {
        id: "pa_4",
        userId: "usr_stu_ananya",
        collegeId: "col_nitd",
        category: "NETWORKS",
        score: 3,
        totalQuestions: 4,
        accuracyPct: 75,
        timeTakenSec: 195,
        weakTopics: ["DNS & Security"],
        createdAt: nowIso(-220),
      },
      {
        id: "pa_5",
        userId: "usr_stu_rohan",
        collegeId: "col_nitd",
        category: "ENGLISH_VERBAL",
        score: 2,
        totalQuestions: 4,
        accuracyPct: 50,
        timeTakenSec: 240,
        weakTopics: ["Sentence Correction", "Logical Reasoning"],
        createdAt: nowIso(-160),
      },
    ],
    interviewSessions: [
      {
        id: "int_1",
        userId: "usr_stu_aarav",
        collegeId: "col_nitd",
        track: "SDE-1 Full Stack",
        companyStyle: "Product (FAANG-style)",
        status: "COMPLETED",
        overallScore: 76,
        technicalScore: 78,
        communicationScore: 74,
        problemSolvingScore: 76,
        summary:
          "Good technical clarity on projects and scaling. Practice sharper explanations of concurrency and OS scheduling trade-offs.",
        turns: [
          {
            question:
              "Walk me through a project you built recently. What was the hardest technical bottleneck and how did you solve it?",
            answer:
              "First I built a campus event platform using Next.js and PostgreSQL. The bottleneck was slow query latency under load, so I added B-tree indexing and Redis caching which improved response time by 65%.",
            score: 82,
            feedback:
              "Strong, interview-ready response with concrete database and caching improvements.",
            strengths: [
              "Used relevant technical terminology and concrete engineering concepts.",
              "Structured explanation with clear reasoning or examples.",
            ],
            improvements: ["Mention exact before/after p95 latency numbers."],
          },
        ],
        createdAt: nowIso(-360),
        completedAt: nowIso(-350),
      },
      {
        id: "int_2",
        userId: "usr_stu_ananya",
        collegeId: "col_nitd",
        track: "Backend & Core CS",
        companyStyle: "Product (FAANG-style)",
        status: "COMPLETED",
        overallScore: 84,
        technicalScore: 86,
        communicationScore: 82,
        problemSolvingScore: 84,
        summary:
          "Excellent grasp of indexing, TCP/TLS flow, and concurrency fundamentals.",
        turns: [],
        createdAt: nowIso(-420),
        completedAt: nowIso(-405),
      },
    ],
    inquiries: [
      {
        id: "inq_seed_1",
        product: "Proctored Exam Engine",
        actionType: "DEPLOY",
        name: "Dr. Arvind Kulkarni",
        email: "hod.cse@iiit-bhopal.ac.in",
        phone: "9826011223",
        organization: "IIIT Bhopal",
        batchSize: "1200 students",
        message: "Looking to deploy proctored coding exams for our upcoming mid-semester lab assessments.",
        status: "NEW",
        createdAt: nowIso(-110),
        updatedAt: nowIso(-110),
      },
      {
        id: "inq_seed_2",
        product: "Corporate Hiring Assessments",
        actionType: "CONTACT",
        name: "Neha Kapoor",
        email: "neha.kapoor@techsprint.io",
        phone: "9811455667",
        organization: "TechSprint Systems",
        batchSize: "450 candidates",
        message: "Need online hiring screening rounds combining DSA coding and OS/Networks MCQs.",
        status: "DEMO_SCHEDULED",
        notes: "Demo call scheduled for Friday 4 PM IST.",
        createdAt: nowIso(-520),
        updatedAt: nowIso(-200),
      },
    ],
    customQuestions: [],
    oaInvites: [
      {
        id: "oai_seed_1",
        token: "ts-sde-demo-aman01",
        examId: "exm_ts_sde_oa",
        collegeId: "col_techsprint",
        candidateName: "Aman Khanna",
        candidateEmail: "aman.khanna@example.com",
        candidatePhone: "9811122334",
        status: "COMPLETED",
        shortlistStatus: "SHORTLISTED",
        score: 100,
        maxScore: 100,
        strikes: 0,
        riskScore: 0,
        solvedProblemIds: ["prob_twosum", "prob_parens"],
        startedAt: nowIso(-180),
        submittedAt: nowIso(-140),
        createdAt: nowIso(-300),
      },
      {
        id: "oai_seed_2",
        token: "ts-sde-demo-diya02",
        examId: "exm_ts_sde_oa",
        collegeId: "col_techsprint",
        candidateName: "Diya Bansal",
        candidateEmail: "diya.bansal@example.com",
        candidatePhone: "9811199887",
        status: "INVITED",
        shortlistStatus: "PENDING",
        score: 0,
        maxScore: 100,
        strikes: 0,
        riskScore: 0,
        solvedProblemIds: [],
        createdAt: nowIso(-120),
      },
    ],
  };
}

let cachedState: DatabaseState | null = null;

function readState(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as DatabaseState;
      if (!Array.isArray(parsed.practiceAttempts)) {
        parsed.practiceAttempts = buildSeedState().practiceAttempts;
      }
      if (!Array.isArray(parsed.interviewSessions)) {
        parsed.interviewSessions = buildSeedState().interviewSessions;
      }
      if (!Array.isArray(parsed.inquiries)) {
        parsed.inquiries = buildSeedState().inquiries;
      }
      if (!Array.isArray(parsed.customQuestions)) {
        parsed.customQuestions = [];
      }
      if (!Array.isArray(parsed.oaInvites)) {
        parsed.oaInvites = buildSeedState().oaInvites;
      }
      if (!parsed.cppCompletedUnits) {
        parsed.cppCompletedUnits = {};
      }
      if (!parsed.cppSettings) {
        parsed.cppSettings = {
          sequentialLock: true,
          adminUnlockedUnits: [1],
          adminLockedUnits: [],
        };
      }
      // Ensure every college has enabledModules & demo single-mode accounts exist
      const seed = buildSeedState();
      parsed.colleges = parsed.colleges.map((c) => {
        if (Array.isArray(c.enabledModules) && c.enabledModules.length > 0) {
          return c;
        }
        const match = seed.colleges.find((sc) => sc.id === c.id);
        return { ...c, enabledModules: match?.enabledModules ?? ["ACADEMIC", "TPC"] };
      });
      for (const sc of seed.colleges) {
        if (!parsed.colleges.some((c) => c.id === sc.id)) {
          parsed.colleges.push(sc);
        }
      }
      for (const se of seed.exams) {
        if (!parsed.exams.some((e) => e.id === se.id)) {
          parsed.exams.push(se);
        }
      }
      // Always merge in the original CodeSoch SDE Placement Sheet problems
      for (const sp of SDE_SHEET_PROBLEMS) {
        if (!parsed.problems.some((p) => p.id === sp.id)) {
          parsed.problems.push(sp);
        }
      }
      for (const su of seed.users) {
        const existing = parsed.users.find(
          (u) => u.email.toLowerCase() === su.email.toLowerCase()
        );
        if (!existing) {
          parsed.users.push(su);
        } else {
          // Backfill new profile fields without overwriting admin edits
          for (const key of [
            "phone",
            "fatherName",
            "course",
            "batch",
            "cgpa",
            "gender",
            "dob",
            "address",
            "employeeId",
            "designation",
            "qualification",
            "specialization",
            "joiningDate",
          ] as const) {
            if (existing[key] === undefined && su[key] !== undefined) {
              existing[key] = su[key];
            }
          }
        }
      }
      cachedState = parsed;
      return cachedState;
    }
  } catch {
    // Fall through to fresh seed if corrupted
  }
  cachedState = buildSeedState();
  for (const sp of SDE_SHEET_PROBLEMS) {
    if (!cachedState.problems.some((p) => p.id === sp.id)) {
      cachedState.problems.push(sp);
    }
  }
  writeState(cachedState);
  return cachedState;
}

function writeState(state: DatabaseState): void {
  cachedState = state;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Read-only filesystem fallback keeps cachedState in memory
  }
}

export function getDb(): DatabaseState {
  return readState();
}

export function updateDb(mutator: (db: DatabaseState) => void): DatabaseState {
  const db = readState();
  mutator(db);
  writeState(db);
  return db;
}

export function toPublicUser(user: User, colleges: College[]): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  const college = colleges.find((c) => c.id === user.collegeId);
  return {
    ...rest,
    collegeName: college ? college.name : "Sudhir Tutorials (Global)",
  };
}

export function addAuditLog(
  db: DatabaseState,
  entry: Omit<AuditLog, "id" | "createdAt">
): void {
  db.auditLogs.unshift({
    ...entry,
    id: createId("aud"),
    createdAt: new Date().toISOString(),
  });
  if (db.auditLogs.length > 200) {
    db.auditLogs = db.auditLogs.slice(0, 200);
  }
}

export function createCollegeRecord(input: {
  name: string;
  slug: string;
  domain: string;
  city: string;
  plan: "STARTER" | "GROWTH" | "ENTERPRISE";
  enabledModules?: TenantModule[];
  maxStudents: number;
  ssoEnabled: boolean;
  actorId: string;
  actorName: string;
}): College {
  let created!: College;
  updateDb((db) => {
    created = {
      id: createId("col"),
      name: input.name,
      slug: input.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      domain: input.domain.toLowerCase(),
      city: input.city,
      status: "ACTIVE",
      plan: input.plan,
      enabledModules:
        input.enabledModules && input.enabledModules.length > 0
          ? input.enabledModules
          : ["ACADEMIC", "TPC"],
      maxStudents: input.maxStudents,
      activeStudents: 0,
      ssoEnabled: input.ssoEnabled,
      createdAt: new Date().toISOString(),
    };
    db.colleges.unshift(created);
    addAuditLog(db, {
      collegeId: created.id,
      userId: input.actorId,
      userName: input.actorName,
      action: "COLLEGE_ONBOARDED",
      entity: "College",
      entityId: created.id,
      details: `Onboarded '${created.name}' (${created.maxStudents.toLocaleString()} seats, ${created.plan}).`,
    });
  });
  return created;
}

export function createUserRecord(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
  collegeId: string | null;
  rollNumber?: string;
  department?: string;
  semester?: number;
  actorId: string;
  actorName: string;
}): User {
  let created!: User;
  updateDb((db) => {
    created = {
      id: createId("usr"),
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: hashPassword(input.password),
      role: input.role,
      collegeId: input.collegeId,
      rollNumber: input.rollNumber,
      department: input.department,
      semester: input.semester,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.unshift(created);
    if (created.collegeId && created.role === "STUDENT") {
      const col = db.colleges.find((c) => c.id === created.collegeId);
      if (col) col.activeStudents += 1;
    }
    addAuditLog(db, {
      collegeId: created.collegeId,
      userId: input.actorId,
      userName: input.actorName,
      action: "USER_CREATED",
      entity: "User",
      entityId: created.id,
      details: `Provisioned ${created.role} account for ${created.name} (${created.email}).`,
    });
  });
  return created;
}

export function createExamRecord(input: {
  collegeId: string;
  creatorId: string;
  creatorName: string;
  title: string;
  courseCode: string;
  description: string;
  durationMin: number;
  maxStrikes: number;
  requireFullscreen: boolean;
  blockCopyPaste: boolean;
  detectExtensions: boolean;
  detectScreenShare: boolean;
  requireSingleMonitor: boolean;
  requireCamera?: boolean;
  requireMicrophone?: boolean;
  requireSecureBrowser?: boolean;
  requireMobileCam?: boolean;
  problemIds: string[];
}): ExamConfig {
  let created!: ExamConfig;
  updateDb((db) => {
    created = {
      id: createId("exm"),
      collegeId: input.collegeId,
      creatorId: input.creatorId,
      creatorName: input.creatorName,
      title: input.title,
      courseCode: input.courseCode,
      description: input.description,
      durationMin: input.durationMin,
      maxStrikes: input.maxStrikes,
      requireFullscreen: input.requireFullscreen,
      blockCopyPaste: input.blockCopyPaste,
      detectExtensions: input.detectExtensions,
      detectScreenShare: input.detectScreenShare,
      requireSingleMonitor: input.requireSingleMonitor,
      requireCamera: input.requireCamera ?? true,
      requireMicrophone: input.requireMicrophone ?? true,
      requireSecureBrowser: input.requireSecureBrowser ?? false,
      requireMobileCam: input.requireMobileCam ?? false,
      status: "LIVE",
      problemIds: input.problemIds,
      startsAt: nowIso(-5),
      endsAt: nowIso(input.durationMin + 120),
      createdAt: new Date().toISOString(),
    };
    db.exams.unshift(created);
    addAuditLog(db, {
      collegeId: created.collegeId,
      userId: created.creatorId,
      userName: created.creatorName,
      action: "EXAM_CREATED",
      entity: "Exam",
      entityId: created.id,
      details: `Created proctored exam '${created.title}' (${created.courseCode}, max ${created.maxStrikes} strikes).`,
    });
  });
  return created;
}

const SEVERITY_RISK_WEIGHT: Record<ViolationSeverity, number> = {
  LOW: 8,
  MEDIUM: 20,
  HIGH: 35,
  CRITICAL: 50,
};

export function logViolationRecord(input: {
  examId: string;
  attemptId: string;
  userId: string;
  studentName: string;
  rollNumber?: string;
  type: ViolationType;
  severity: ViolationSeverity;
  message: string;
  evidenceImage?: string;
  metadata?: Record<string, unknown>;
  countAsStrike: boolean;
}): { violation: ProctorViolation; attempt: ExamAttempt | null; autoSubmitted: boolean } {
  let violation!: ProctorViolation;
  let updatedAttempt: ExamAttempt | null = null;
  let autoSubmitted = false;

  updateDb((db) => {
    const exam = db.exams.find((e) => e.id === input.examId);
    const attempt = db.attempts.find((a) => a.id === input.attemptId);

    violation = {
      id: createId("vio"),
      attemptId: input.attemptId,
      examId: input.examId,
      userId: input.userId,
      studentName: input.studentName,
      rollNumber: input.rollNumber,
      type: input.type,
      severity: input.severity,
      message: input.message,
      evidenceImage: input.evidenceImage,
      metadata: input.metadata,
      createdAt: new Date().toISOString(),
    };
    db.violations.unshift(violation);

    if (attempt && exam) {
      const strikeLimit = 4;
      if (input.countAsStrike || input.severity !== "LOW") {
        attempt.strikes += 1;
      }
      const attemptViolations = db.violations.filter(
        (v) => v.attemptId === attempt.id
      );
      const aiPrediction = runProctorAIPipeline(attemptViolations);
      attempt.riskScore = aiPrediction.riskPct;
      attempt.lastHeartbeat = new Date().toISOString();

      const CAMERA_TYPES: ViolationType[] = [
        "CAMERA_BLOCKED",
        "NO_FACE_DETECTED",
        "MULTIPLE_PERSONS_DETECTED",
        "PHONE_DETECTED",
        "LOOKING_AWAY_DETECTED",
      ];
      const VOICE_TYPES: ViolationType[] = [
        "MIC_BLOCKED",
        "VOICE_ACTIVITY_DETECTED",
        "MULTIPLE_VOICES_DETECTED",
      ];
      const HUMAN_REVIEW_TYPES: ViolationType[] = [
        "MULTIPLE_VOICES_DETECTED",
        "MULTIPLE_PERSONS_DETECTED",
        "PHONE_DETECTED",
        "CAMERA_BLOCKED",
        "MIC_BLOCKED",
        "NO_FACE_DETECTED",
        "PARTIAL_SCREEN_SHARE",
        "SCREEN_SHARE_STOPPED",
        "SYNTHETIC_INPUT_DETECTED",
        "AUTO_TYPER_DETECTED",
        "IP_CHANGED",
        "MULTIPLE_DEVICE_LOGIN",
      ];

      if (CAMERA_TYPES.includes(input.type)) {
        attempt.cameraFlagCount = (attempt.cameraFlagCount ?? 0) + 1;
      }
      if (VOICE_TYPES.includes(input.type)) {
        attempt.voiceFlagCount = (attempt.voiceFlagCount ?? 0) + 1;
      }
      if (
        HUMAN_REVIEW_TYPES.includes(input.type) ||
        attempt.riskScore >= 45
      ) {
        attempt.needsHumanReview = true;
        if (!attempt.reviewStatus || attempt.reviewStatus === "NONE") {
          attempt.reviewStatus = "PENDING";
        }
      }

      if (
        (attempt.status === "IN_PROGRESS" || attempt.status === "FLAGGED") &&
        attempt.strikes >= strikeLimit
      ) {
        attempt.status = "AUTO_SUBMITTED";
        attempt.needsHumanReview = true;
        attempt.reviewStatus = "PENDING";
        attempt.submittedAt = new Date().toISOString();
        autoSubmitted = true;
        addAuditLog(db, {
          collegeId: attempt.collegeId,
          userId: attempt.userId,
          userName: attempt.studentName,
          action: "EXAM_AUTO_SUBMITTED",
          entity: "ExamAttempt",
          entityId: attempt.id,
          details: `Auto-submitted & flagged '${exam.title}' after reaching ${attempt.strikes}/${strikeLimit} anti-cheat warnings.`,
        });
      } else if (attempt.riskScore >= 40 && attempt.status === "IN_PROGRESS") {
        attempt.status = "FLAGGED";
      }
      updatedAttempt = { ...attempt };
    }
  });

  return { violation, attempt: updatedAttempt, autoSubmitted };
}

export function getOrCreateAttempt(input: {
  exam: ExamConfig;
  userId: string;
  studentName: string;
  rollNumber?: string;
}): ExamAttempt {
  let result!: ExamAttempt;
  updateDb((db) => {
    const existing = db.attempts.find(
      (a) => a.examId === input.exam.id && a.userId === input.userId
    );
    if (existing) {
      existing.lastHeartbeat = new Date().toISOString();
      if (!existing.mobileCamToken) {
        existing.mobileCamToken = `mcam_${crypto.randomBytes(8).toString("hex")}`;
      }
      result = { ...existing };
      return;
    }
    const created: ExamAttempt = {
      id: createId("att"),
      examId: input.exam.id,
      collegeId: input.exam.collegeId,
      userId: input.userId,
      studentName: input.studentName,
      rollNumber: input.rollNumber,
      status: "IN_PROGRESS",
      strikes: 0,
      riskScore: 0,
      score: 0,
      maxScore: input.exam.problemIds.length * 50,
      startedAt: new Date().toISOString(),
      lastHeartbeat: new Date().toISOString(),
      answers: {},
      mobileCamToken: `mcam_${crypto.randomBytes(8).toString("hex")}`,
    };
    db.attempts.unshift(created);
    result = { ...created };
  });
  return result;
}

export function recordHumanReviewDecision(input: {
  examId: string;
  attemptId: string;
  reviewerName: string;
  reviewerId: string;
  decision: "CLEARED" | "DISQUALIFIED";
  notes?: string;
}): ExamAttempt | null {
  let updated: ExamAttempt | null = null;
  updateDb((db) => {
    const attempt = db.attempts.find(
      (a) => a.id === input.attemptId && a.examId === input.examId
    );
    if (!attempt) return;
    attempt.reviewStatus = input.decision;
    attempt.needsHumanReview = input.decision !== "CLEARED";
    attempt.reviewNotes = input.notes?.trim() || undefined;
    attempt.reviewedBy = input.reviewerName;
    attempt.reviewedAt = new Date().toISOString();
    if (input.decision === "DISQUALIFIED") {
      attempt.status = "FLAGGED";
    }
    addAuditLog(db, {
      collegeId: attempt.collegeId,
      userId: input.reviewerId,
      userName: input.reviewerName,
      action:
        input.decision === "CLEARED"
          ? "PROCTOR_REVIEW_CLEARED"
          : "PROCTOR_REVIEW_DISQUALIFIED",
      entity: "ExamAttempt",
      entityId: attempt.id,
      details: `Human review decision for ${attempt.studentName}: ${input.decision}${
        input.notes ? ` — ${input.notes}` : ""
      }`,
    });
    updated = { ...attempt };
  });
  return updated;
}

export function resetExamAttemptRecord(input: {
  examId: string;
  attemptId: string;
  adminId: string;
  adminName: string;
}): { deleted: boolean; studentName?: string; examTitle?: string } {
  let deleted = false;
  let studentName: string | undefined;
  let examTitle: string | undefined;

  updateDb((db) => {
    const idx = db.attempts.findIndex(
      (a) => a.id === input.attemptId && a.examId === input.examId
    );
    if (idx === -1) return;

    const attempt = db.attempts[idx];
    const exam = db.exams.find((e) => e.id === input.examId);
    studentName = attempt.studentName;
    examTitle = exam?.title ?? input.examId;

    // Remove attempt, linked violations, and linked exam submissions so student starts fresh
    db.attempts.splice(idx, 1);
    db.violations = db.violations.filter((v) => v.attemptId !== input.attemptId);
    db.submissions = db.submissions.filter((s) => s.attemptId !== input.attemptId);

    addAuditLog(db, {
      collegeId: attempt.collegeId,
      userId: input.adminId,
      userName: input.adminName,
      action: "EXAM_ATTEMPT_RESET",
      entity: "ExamAttempt",
      entityId: input.attemptId,
      details: `Cleaned/reset test '${examTitle}' for student ${attempt.studentName} (${attempt.rollNumber ?? "—"}) so they can restart.`,
    });

    deleted = true;
  });

  return { deleted, studentName, examTitle };
}
