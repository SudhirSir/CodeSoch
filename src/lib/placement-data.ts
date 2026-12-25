import type { PracticeQuestion, PrepCategory } from "./types";

export const CATEGORY_META: Record<
  Exclude<PrepCategory, "CODING">,
  { label: string; shortLabel: string; description: string; color: string }
> = {
  APTITUDE: {
    label: "Quantitative Aptitude",
    shortLabel: "Aptitude",
    description: "Percentages, probability, ratios, speed-time, permutations & data interpretation.",
    color: "text-amber-700 bg-amber-50 border-amber-200",
  },
  ENGLISH_VERBAL: {
    label: "English & Verbal Ability",
    shortLabel: "English / Verbal",
    description: "Grammar, reading comprehension, sentence correction, synonyms & logical deduction.",
    color: "text-sky-700 bg-sky-50 border-sky-200",
  },
  OS: {
    label: "Operating Systems",
    shortLabel: "OS",
    description: "Processes, threads, CPU scheduling, deadlocks, paging, virtual memory & synchronization.",
    color: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  NETWORKS: {
    label: "Computer Networks",
    shortLabel: "Networks",
    description: "OSI/TCP-IP layers, HTTP/HTTPS, DNS, subnetting, congestion control & TLS handshake.",
    color: "text-purple-700 bg-purple-50 border-purple-200",
  },
  SYSTEM_DESIGN: {
    label: "System Design",
    shortLabel: "System Design",
    description: "Load balancing, caching, sharding, CAP theorem, queues, rate limiting & scalability.",
    color: "text-rose-700 bg-rose-50 border-rose-200",
  },
};

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  // ─── APTITUDE ───────────────────────────────────────────────
  {
    id: "apt_1",
    category: "APTITUDE",
    topic: "Time & Work",
    difficulty: "EASY",
    prompt:
      "A can complete a coding module in 12 days and B can complete it in 18 days. If both work together, in how many days will they finish the module?",
    options: ["6 days", "7.2 days", "8 days", "9 days"],
    correctIndex: 1,
    explanation: "Combined rate = 1/12 + 1/18 = 5/36 per day. Time = 36/5 = 7.2 days.",
  },
  {
    id: "apt_2",
    category: "APTITUDE",
    topic: "Probability",
    difficulty: "MEDIUM",
    prompt:
      "Two fair dice are thrown simultaneously. What is the probability that the sum of the numbers is at least 10?",
    options: ["1/6", "1/9", "1/12", "5/36"],
    correctIndex: 0,
    explanation: "Favorable pairs: (4,6), (5,5), (6,4), (5,6), (6,5), (6,6) → 6/36 = 1/6.",
  },
  {
    id: "apt_3",
    category: "APTITUDE",
    topic: "Percentages",
    difficulty: "EASY",
    prompt:
      "A student's score rises from 64 to 80 in a placement mock. What is the percentage increase?",
    options: ["20%", "22%", "25%", "16%"],
    correctIndex: 2,
    explanation: "Increase = 16. Percentage increase = (16 / 64) × 100 = 25%.",
  },
  {
    id: "apt_4",
    category: "APTITUDE",
    topic: "Permutations",
    difficulty: "MEDIUM",
    prompt:
      "In how many ways can 5 distinct interview candidates be seated in a row?",
    options: ["24", "60", "120", "720"],
    correctIndex: 2,
    explanation: "Number of arrangements of n distinct objects is n! = 5! = 120.",
  },
  {
    id: "apt_5",
    category: "APTITUDE",
    topic: "Speed & Distance",
    difficulty: "EASY",
    prompt:
      "A train 150m long passes a pole in 15 seconds. What is its speed in km/h?",
    options: ["30 km/h", "36 km/h", "45 km/h", "54 km/h"],
    correctIndex: 1,
    explanation: "Speed = 150/15 = 10 m/s. Multiply by 18/5 → 36 km/h.",
  },

  // ─── ENGLISH & VERBAL ───────────────────────────────────────
  {
    id: "eng_1",
    category: "ENGLISH_VERBAL",
    topic: "Subject-Verb Agreement",
    difficulty: "EASY",
    prompt:
      "Choose the grammatically correct sentence:",
    options: [
      "Neither the manager nor the developers was aware of the outage.",
      "Neither the manager nor the developers were aware of the outage.",
      "Neither the manager nor the developers has aware of the outage.",
      "Neither the manager nor the developers is aware of the outage.",
    ],
    correctIndex: 1,
    explanation:
      "With 'neither...nor', the verb agrees with the nearest subject ('developers', plural → 'were').",
  },
  {
    id: "eng_2",
    category: "ENGLISH_VERBAL",
    topic: "Vocabulary",
    difficulty: "EASY",
    prompt: "Select the closest synonym for 'PRAGMATIC':",
    options: ["Idealistic", "Practical", "Ambiguous", "Fragile"],
    correctIndex: 1,
    explanation: "Pragmatic means dealing with things sensibly and realistically — practical.",
  },
  {
    id: "eng_3",
    category: "ENGLISH_VERBAL",
    topic: "Sentence Correction",
    difficulty: "MEDIUM",
    prompt:
      "Identify the best replacement for the bracketed phrase: 'She is one of the engineers who [has been] promoted.'",
    options: ["has been", "have been", "was been", "being"],
    correctIndex: 1,
    explanation:
      "The relative pronoun 'who' refers to 'engineers' (plural), so it takes 'have been'.",
  },
  {
    id: "eng_4",
    category: "ENGLISH_VERBAL",
    topic: "Logical Reasoning",
    difficulty: "MEDIUM",
    prompt:
      "All microservices are scalable. Some scalable apps use Kubernetes. Which conclusion MUST be true?",
    options: [
      "All microservices use Kubernetes.",
      "Some microservices use Kubernetes.",
      "No microservice uses Kubernetes.",
      "None of the above necessarily follow.",
    ],
    correctIndex: 3,
    explanation:
      "The scalable apps using Kubernetes may not overlap with microservices at all.",
  },

  // ─── OPERATING SYSTEMS ──────────────────────────────────────
  {
    id: "os_1",
    category: "OS",
    topic: "Deadlocks",
    difficulty: "EASY",
    prompt:
      "Which of the following is NOT one of Coffman's four necessary conditions for deadlock?",
    options: [
      "Mutual Exclusion",
      "Hold and Wait",
      "Preemption",
      "Circular Wait",
    ],
    correctIndex: 2,
    explanation:
      "The fourth condition is 'No Preemption', not Preemption.",
  },
  {
    id: "os_2",
    category: "OS",
    topic: "Memory Management",
    difficulty: "MEDIUM",
    prompt: "What is 'Thrashing' in an operating system?",
    options: [
      "Excessive CPU utilization due to I/O-bound tasks",
      "System spending more time swapping pages than executing processes",
      "Hardware failure in RAM chips",
      "Queue starvation caused by Round Robin scheduling",
    ],
    correctIndex: 1,
    explanation:
      "Thrashing occurs when working sets exceed physical RAM, causing constant page faults and disk swapping.",
  },
  {
    id: "os_3",
    category: "OS",
    topic: "Processes vs Threads",
    difficulty: "EASY",
    prompt: "Which resource is NOT shared between threads of the same process?",
    options: ["Code segment", "Heap memory", "Open file descriptors", "Thread stack & registers"],
    correctIndex: 3,
    explanation:
      "Each thread maintains its own call stack, program counter, and CPU registers.",
  },
  {
    id: "os_4",
    category: "OS",
    topic: "CPU Scheduling",
    difficulty: "MEDIUM",
    prompt:
      "Which scheduling algorithm gives the minimum average waiting time for a given set of processes?",
    options: [
      "First-Come First-Served (FCFS)",
      "Shortest Job First (SJF)",
      "Round Robin (RR)",
      "Priority Scheduling",
    ],
    correctIndex: 1,
    explanation:
      "Shortest Job First (SJF) is provably optimal for minimizing average waiting time (when burst times are known).",
  },

  // ─── COMPUTER NETWORKS ──────────────────────────────────────
  {
    id: "net_1",
    category: "NETWORKS",
    topic: "TCP vs UDP",
    difficulty: "EASY",
    prompt: "Which protocol operates at the Transport layer and guarantees ordered, reliable delivery?",
    options: ["IP", "UDP", "TCP", "ICMP"],
    correctIndex: 2,
    explanation:
      "TCP provides reliable, connection-oriented, ordered byte-stream delivery via ACKs and sequence numbers.",
  },
  {
    id: "net_2",
    category: "NETWORKS",
    topic: "OSI Model",
    difficulty: "EASY",
    prompt: "At which OSI layer does a standard IP router primarily forward packets?",
    options: ["Data Link (Layer 2)", "Network (Layer 3)", "Transport (Layer 4)", "Session (Layer 5)"],
    correctIndex: 1,
    explanation: "Routers inspect IP headers and forward packets at the Network layer (Layer 3).",
  },
  {
    id: "net_3",
    category: "NETWORKS",
    topic: "HTTP & Web",
    difficulty: "MEDIUM",
    prompt: "Which HTTP status code indicates that a client has sent too many requests in a given time window?",
    options: ["401 Unauthorized", "403 Forbidden", "429 Too Many Requests", "503 Service Unavailable"],
    correctIndex: 2,
    explanation: "HTTP 429 is the standard rate-limiting response status code.",
  },
  {
    id: "net_4",
    category: "NETWORKS",
    topic: "DNS & Security",
    difficulty: "MEDIUM",
    prompt: "What happens first when a browser opens https://codesoch.in for the very first time?",
    options: [
      "HTTP GET request is sent immediately",
      "DNS lookup resolves domain name to an IP address",
      "Database query runs on the backend",
      "TLS session ticket is reused",
    ],
    correctIndex: 1,
    explanation: "Before establishing TCP/TLS, the browser must resolve the hostname via DNS.",
  },

  // ─── SYSTEM DESIGN ──────────────────────────────────────────
  {
    id: "sys_1",
    category: "SYSTEM_DESIGN",
    topic: "Scaling Databases",
    difficulty: "MEDIUM",
    prompt:
      "For a platform like CodeSoch handling 10,000+ concurrent exam users, why is PgBouncer placed in front of PostgreSQL?",
    options: [
      "To encrypt passwords in the browser",
      "To pool thousands of app connections into a small set of DB connections",
      "To replace Redis for session caching",
      "To compile C++ student submissions",
    ],
    correctIndex: 1,
    explanation:
      "PgBouncer uses transaction pooling so thousands of stateless API workers don't exhaust PostgreSQL's memory/connection limit.",
  },
  {
    id: "sys_2",
    category: "SYSTEM_DESIGN",
    topic: "Caching",
    difficulty: "EASY",
    prompt: "Which caching pattern checks the cache first, loads from DB on a miss, and populates the cache?",
    options: ["Write-behind", "Cache-aside (Lazy loading)", "Broadcast", "Circuit breaker"],
    correctIndex: 1,
    explanation:
      "Cache-aside is the most common read-heavy caching strategy in scalable web apps.",
  },
  {
    id: "sys_3",
    category: "SYSTEM_DESIGN",
    topic: "Async Queues",
    difficulty: "MEDIUM",
    prompt:
      "Why should untrusted student code execution be decoupled using a message queue (e.g., BullMQ/Kafka)?",
    options: [
      "To make CSS load faster",
      "To absorb submission bursts without crashing web servers and isolate execution workers",
      "To bypass HTTPS",
      "To store user avatars",
    ],
    correctIndex: 1,
    explanation:
      "Queues smooth sudden traffic spikes (e.g., exam end-times) and let sandboxed worker pools autoscale independently.",
  },
  {
    id: "sys_4",
    category: "SYSTEM_DESIGN",
    topic: "CAP Theorem",
    difficulty: "HARD",
    prompt:
      "Under the CAP theorem, when a network partition occurs in a distributed system, you must choose between:",
    options: [
      "Latency and Throughput",
      "Consistency and Availability",
      "Caching and Sharding",
      "Authentication and Authorization",
    ],
    correctIndex: 1,
    explanation:
      "When Partition Tolerance (P) is stressed by a network split, a system must trade off Consistency (C) vs Availability (A).",
  },
];

export const INTERVIEW_TRACKS: Record<
  string,
  { title: string; questions: string[] }
> = {
  "SDE-1 Full Stack": {
    title: "SDE-1 Full Stack / Product",
    questions: [
      "Walk me through a project you built recently. What was the hardest technical bottleneck and how did you solve it?",
      "Explain the difference between a process and a thread, and when you would use multithreading vs async I/O.",
      "How would you design a URL shortener or a coding submission judge that handles 10,000 concurrent users?",
    ],
  },
  "Backend & Core CS": {
    title: "Backend Engineer & Core CS",
    questions: [
      "How do database indexes work internally (e.g., B-Trees), and when can adding an index hurt performance?",
      "Describe what happens step-by-step when you type an HTTPS URL in your browser and hit Enter.",
      "How do you prevent deadlocks in a concurrent system processing thousands of transactions per second?",
    ],
  },
  "Campus HR & Behavioral": {
    title: "HR, Aptitude & Behavioral",
    questions: [
      "Tell me about yourself and why you are excited about this software engineering role.",
      "Describe a time you disagreed with a teammate during a project or hackathon. How did you resolve it?",
      "Where do you see yourself growing technically over the next 2 years?",
    ],
  },
};
