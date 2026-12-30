import type { Difficulty, Problem } from "./types";
import { EXTRA_SDE_PROBLEMS } from "./sde-sheet-extra";

interface SheetSeed {
  id: string;
  title: string;
  slug: string;
  difficulty: Difficulty;
  category: string;
  description: string;
  constraints: string;
  starterJs: string;
  input: string;
  expected: string;
  hiddenInput?: string;
  hiddenExpected?: string;
}

const RAW_SDE_PROBLEMS: SheetSeed[] = [
  // ─── ARRAYS & PREFIX SUMS ───────────────────────────────────
  {
    id: "sde_sort012",
    title: "Sort Colors (0s, 1s and 2s)",
    slug: "sort-colors-012",
    difficulty: "MEDIUM",
    category: "Arrays",
    description:
      "Given an array `nums` containing only `0`, `1`, and `2`, sort it in non-decreasing order in O(n) time without using built-in sort.",
    constraints: "1 ≤ nums.length ≤ 10⁵\nnums[i] ∈ {0, 1, 2}",
    starterJs: `function solve(nums) {\n  let low = 0, mid = 0, high = nums.length - 1;\n  while (mid <= high) {\n    if (nums[mid] === 0) {\n      [nums[low], nums[mid]] = [nums[mid], nums[low]];\n      low++; mid++;\n    } else if (nums[mid] === 1) {\n      mid++;\n    } else {\n      [nums[mid], nums[high]] = [nums[high], nums[mid]];\n      high--;\n    }\n  }\n  return nums;\n}\n`,
    input: "[[2,0,2,1,1,0]]",
    expected: "[0,0,1,1,2,2]",
    hiddenInput: "[[2,0,1]]",
    hiddenExpected: "[0,1,2]",
  },
  {
    id: "sde_stock",
    title: "Best Time to Buy and Sell Stock",
    slug: "best-time-buy-sell-stock",
    difficulty: "EASY",
    category: "Arrays",
    description:
      "Given daily stock prices `prices`, find the maximum profit possible by buying on one day and selling on a future day. Return `0` if no profit is possible.",
    constraints: "1 ≤ prices.length ≤ 10⁵\n0 ≤ prices[i] ≤ 10⁴",
    starterJs: `function solve(prices) {\n  let minPrice = Infinity, best = 0;\n  for (const p of prices) {\n    minPrice = Math.min(minPrice, p);\n    best = Math.max(best, p - minPrice);\n  }\n  return best;\n}\n`,
    input: "[[7,1,5,3,6,4]]",
    expected: "5",
    hiddenInput: "[[7,6,4,3,1]]",
    hiddenExpected: "0",
  },
  {
    id: "sde_majority",
    title: "Majority Element (> n/2)",
    slug: "majority-element",
    difficulty: "EASY",
    category: "Arrays",
    description:
      "Return the element that appears strictly more than `⌊n/2⌋` times in `nums`. Solve in O(n) time and O(1) space using Boyer-Moore voting.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums) {\n  let candidate = 0, count = 0;\n  for (const x of nums) {\n    if (count === 0) candidate = x;\n    count += x === candidate ? 1 : -1;\n  }\n  return candidate;\n}\n`,
    input: "[[2,2,1,1,1,2,2]]",
    expected: "2",
    hiddenInput: "[[3,2,3]]",
    hiddenExpected: "3",
  },
  {
    id: "sde_duplicate",
    title: "Find the Duplicate Number",
    slug: "find-duplicate-number",
    difficulty: "MEDIUM",
    category: "Arrays",
    description:
      "Given `n + 1` integers where each integer lies in `[1, n]`, find and return the single repeated number.",
    constraints: "1 ≤ n ≤ 10⁵",
    starterJs: `function solve(nums) {\n  let slow = nums[0], fast = nums[0];\n  do {\n    slow = nums[slow];\n    fast = nums[nums[fast]];\n  } while (slow !== fast);\n  slow = nums[0];\n  while (slow !== fast) {\n    slow = nums[slow];\n    fast = nums[fast];\n  }\n  return slow;\n}\n`,
    input: "[[1,3,4,2,2]]",
    expected: "2",
    hiddenInput: "[[3,1,3,4,2]]",
    hiddenExpected: "3",
  },
  {
    id: "sde_merge_intervals",
    title: "Merge Overlapping Intervals",
    slug: "merge-overlapping-intervals",
    difficulty: "MEDIUM",
    category: "Arrays",
    description:
      "Given an array of intervals `[start, end]`, merge all overlapping intervals and return the resulting non-overlapping list sorted by start time.",
    constraints: "1 ≤ intervals.length ≤ 10⁴",
    starterJs: `function solve(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  const out = [intervals[0]];\n  for (let i = 1; i < intervals.length; i++) {\n    const last = out[out.length - 1];\n    if (intervals[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], intervals[i][1]);\n    } else {\n      out.push(intervals[i]);\n    }\n  }\n  return out;\n}\n`,
    input: "[[[1,3],[2,6],[8,10],[15,18]]]",
    expected: "[[1,6],[8,10],[15,18]]",
    hiddenInput: "[[[1,4],[4,5]]]",
    hiddenExpected: "[[1,5]]",
  },
  {
    id: "sde_move_zeroes",
    title: "Move Zeroes to End",
    slug: "move-zeroes-to-end",
    difficulty: "EASY",
    category: "Arrays",
    description:
      "Move all `0`s in `nums` to the end while keeping the relative order of all non-zero elements unchanged.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums) {\n  let pos = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (nums[i] !== 0) {\n      [nums[pos], nums[i]] = [nums[i], nums[pos]];\n      pos++;\n    }\n  }\n  return nums;\n}\n`,
    input: "[[0,1,0,3,12]]",
    expected: "[1,3,12,0,0]",
    hiddenInput: "[[0,0,1]]",
    hiddenExpected: "[1,0,0]",
  },
  {
    id: "sde_rotate_matrix",
    title: "Rotate Matrix 90° Clockwise",
    slug: "rotate-matrix-90",
    difficulty: "MEDIUM",
    category: "Matrix",
    description:
      "Given an `n × n` 2D matrix, rotate it by 90 degrees clockwise in-place (transpose + reverse each row) and return it.",
    constraints: "1 ≤ n ≤ 100",
    starterJs: `function solve(matrix) {\n  const n = matrix.length;\n  for (let i = 0; i < n; i++) {\n    for (let j = i + 1; j < n; j++) {\n      [matrix[i][j], matrix[j][i]] = [matrix[j][i], matrix[i][j]];\n    }\n    matrix[i].reverse();\n  }\n  return matrix;\n}\n`,
    input: "[[[1,2,3],[4,5,6],[7,8,9]]]",
    expected: "[[7,4,1],[8,5,2],[9,6,3]]",
  },
  {
    id: "sde_search_2d",
    title: "Search a Sorted 2D Matrix",
    slug: "search-sorted-2d-matrix",
    difficulty: "MEDIUM",
    category: "Matrix",
    description:
      "Each row of `matrix` is sorted ascending, and the first integer of each row exceeds the last integer of the previous row. Return `true` if `target` exists.",
    constraints: "1 ≤ rows, cols ≤ 100",
    starterJs: `function solve(matrix, target) {\n  const m = matrix.length, n = matrix[0].length;\n  let l = 0, r = m * n - 1;\n  while (l <= r) {\n    const mid = (l + r) >> 1;\n    const val = matrix[Math.floor(mid / n)][mid % n];\n    if (val === target) return true;\n    if (val < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return false;\n}\n`,
    input: "[[[1,3,5,7],[10,11,16,20],[23,30,34,60]], 3]",
    expected: "true",
    hiddenInput: "[[[1,3,5,7],[10,11,16,20]], 13]",
    hiddenExpected: "false",
  },
  // ─── HASHING & TWO POINTERS ─────────────────────────────────
  {
    id: "sde_subarray_k",
    title: "Count Subarrays with Sum K",
    slug: "count-subarrays-sum-k",
    difficulty: "MEDIUM",
    category: "Hashing",
    description:
      "Given an integer array `nums` and an integer `k`, return the total number of contiguous subarrays whose sum equals `k`.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums, k) {\n  const freq = new Map([[0, 1]]);\n  let sum = 0, ans = 0;\n  for (const x of nums) {\n    sum += x;\n    ans += freq.get(sum - k) || 0;\n    freq.set(sum, (freq.get(sum) || 0) + 1);\n  }\n  return ans;\n}\n`,
    input: "[[1,1,1], 2]",
    expected: "2",
    hiddenInput: "[[1,2,3], 3]",
    hiddenExpected: "2",
  },
  {
    id: "sde_longest_substr",
    title: "Longest Substring Without Repeating Characters",
    slug: "longest-substring-unique",
    difficulty: "MEDIUM",
    category: "Sliding Window",
    description:
      "Given a string `s`, return the length of the longest substring containing no repeated characters.",
    constraints: "0 ≤ s.length ≤ 10⁵",
    starterJs: `function solve(s) {\n  const last = new Map();\n  let l = 0, best = 0;\n  for (let r = 0; r < s.length; r++) {\n    if (last.has(s[r]) && last.get(s[r]) >= l) l = last.get(s[r]) + 1;\n    last.set(s[r], r);\n    best = Math.max(best, r - l + 1);\n  }\n  return best;\n}\n`,
    input: '["abcabcbb"]',
    expected: "3",
    hiddenInput: '["bbbbb"]',
    hiddenExpected: "1",
  },
  {
    id: "sde_longest_consec",
    title: "Longest Consecutive Sequence",
    slug: "longest-consecutive-sequence",
    difficulty: "MEDIUM",
    category: "Hashing",
    description:
      "Given an unsorted array of integers `nums`, return the length of the longest consecutive elements sequence in O(n) time.",
    constraints: "0 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums) {\n  const set = new Set(nums);\n  let best = 0;\n  for (const x of set) {\n    if (!set.has(x - 1)) {\n      let cur = x, len = 1;\n      while (set.has(cur + 1)) { cur++; len++; }\n      best = Math.max(best, len);\n    }\n  }\n  return best;\n}\n`,
    input: "[[100,4,200,1,3,2]]",
    expected: "4",
    hiddenInput: "[[0,3,7,2,5,8,4,6,0,1]]",
    hiddenExpected: "9",
  },
  {
    id: "sde_water",
    title: "Container With Most Water",
    slug: "container-most-water",
    difficulty: "MEDIUM",
    category: "Two Pointers",
    description:
      "Given vertical line heights `height`, find two lines that together with the x-axis hold the maximum area of water.",
    constraints: "2 ≤ height.length ≤ 10⁵",
    starterJs: `function solve(height) {\n  let l = 0, r = height.length - 1, best = 0;\n  while (l < r) {\n    best = Math.max(best, Math.min(height[l], height[r]) * (r - l));\n    if (height[l] < height[r]) l++;\n    else r--;\n  }\n  return best;\n}\n`,
    input: "[[1,8,6,2,5,4,8,3,7]]",
    expected: "49",
    hiddenInput: "[[1,1]]",
    hiddenExpected: "1",
  },
  {
    id: "sde_trapping_rain",
    title: "Trapping Rain Water",
    slug: "trapping-rain-water",
    difficulty: "HARD",
    category: "Two Pointers",
    description:
      "Given an elevation map array `height`, compute how much rainwater it can trap after raining.",
    constraints: "1 ≤ height.length ≤ 10⁵",
    starterJs: `function solve(height) {\n  let l = 0, r = height.length - 1, lMax = 0, rMax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      lMax = Math.max(lMax, height[l]);\n      water += lMax - height[l++];\n    } else {\n      rMax = Math.max(rMax, height[r]);\n      water += rMax - height[r--];\n    }\n  }\n  return water;\n}\n`,
    input: "[[0,1,0,2,1,0,1,3,2,1,2,1]]",
    expected: "6",
    hiddenInput: "[[4,2,0,3,2,5]]",
    hiddenExpected: "9",
  },
  // ─── BINARY SEARCH & GREEDY ─────────────────────────────────
  {
    id: "sde_bsearch",
    title: "Binary Search",
    slug: "binary-search",
    difficulty: "EASY",
    category: "Binary Search",
    description:
      "Given a sorted integer array `nums` and a `target`, return its index in O(log n) time, or `-1` if absent.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const m = (l + r) >> 1;\n    if (nums[m] === target) return m;\n    if (nums[m] < target) l = m + 1;\n    else r = m - 1;\n  }\n  return -1;\n}\n`,
    input: "[[-1,0,3,5,9,12], 9]",
    expected: "4",
    hiddenInput: "[[-1,0,3,5,9,12], 2]",
    hiddenExpected: "-1",
  },
  {
    id: "sde_rotated_bs",
    title: "Search in Rotated Sorted Array",
    slug: "search-rotated-sorted-array",
    difficulty: "MEDIUM",
    category: "Binary Search",
    description:
      "A strictly ascending array is rotated at an unknown pivot. Return the index of `target`, or `-1` if not found.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const m = (l + r) >> 1;\n    if (nums[m] === target) return m;\n    if (nums[l] <= nums[m]) {\n      if (nums[l] <= target && target < nums[m]) r = m - 1;\n      else l = m + 1;\n    } else {\n      if (nums[m] < target && target <= nums[r]) l = m + 1;\n      else r = m - 1;\n    }\n  }\n  return -1;\n}\n`,
    input: "[[4,5,6,7,0,1,2], 0]",
    expected: "4",
    hiddenInput: "[[4,5,6,7,0,1,2], 3]",
    hiddenExpected: "-1",
  },
  {
    id: "sde_platforms",
    title: "Minimum Railway Platforms Needed",
    slug: "minimum-platforms",
    difficulty: "MEDIUM",
    category: "Greedy",
    description:
      "Given train arrival times `arr` and departure times `dep`, find the minimum number of platforms required so no train waits.",
    constraints: "1 ≤ arr.length ≤ 10⁴",
    starterJs: `function solve(arr, dep) {\n  arr.sort((a, b) => a - b);\n  dep.sort((a, b) => a - b);\n  let i = 0, j = 0, cur = 0, best = 0;\n  while (i < arr.length) {\n    if (arr[i] <= dep[j]) { cur++; best = Math.max(best, cur); i++; }\n    else { cur--; j++; }\n  }\n  return best;\n}\n`,
    input: "[[900,940,950,1100,1500,1800], [910,1200,1120,1130,1900,2000]]",
    expected: "3",
  },
  // ─── STACKS & STRINGS ───────────────────────────────────────
  {
    id: "sde_nge",
    title: "Next Greater Element",
    slug: "next-greater-element",
    difficulty: "MEDIUM",
    category: "Stacks",
    description:
      "For each element in `nums`, find the first strictly greater element to its right, or `-1` if none exists.",
    constraints: "1 ≤ nums.length ≤ 10⁵",
    starterJs: `function solve(nums) {\n  const res = new Array(nums.length).fill(-1);\n  const st = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (st.length && nums[i] > nums[st[st.length - 1]]) {\n      res[st.pop()] = nums[i];\n    }\n    st.push(i);\n  }\n  return res;\n}\n`,
    input: "[[4,5,2,25]]",
    expected: "[5,25,25,-1]",
    hiddenInput: "[[13,7,6,12]]",
    hiddenExpected: "[-1,12,12,-1]",
  },
  {
    id: "sde_anagram",
    title: "Valid Anagram",
    slug: "valid-anagram",
    difficulty: "EASY",
    category: "Strings",
    description:
      "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s` (same characters with same frequencies).",
    constraints: "1 ≤ s.length, t.length ≤ 10⁵",
    starterJs: `function solve(s, t) {\n  if (s.length !== t.length) return false;\n  const map = new Map();\n  for (const ch of s) map.set(ch, (map.get(ch) || 0) + 1);\n  for (const ch of t) {\n    if (!map.get(ch)) return false;\n    map.set(ch, map.get(ch) - 1);\n  }\n  return true;\n}\n`,
    input: '["anagram", "nagaram"]',
    expected: "true",
    hiddenInput: '["rat", "car"]',
    hiddenExpected: "false",
  },
  {
    id: "sde_lcp",
    title: "Longest Common Prefix",
    slug: "longest-common-prefix",
    difficulty: "EASY",
    category: "Strings",
    description:
      "Find the longest common prefix string amongst an array of strings `strs`. Return `\"\"` if there is none.",
    constraints: "1 ≤ strs.length ≤ 200",
    starterJs: `function solve(strs) {\n  let prefix = strs[0];\n  for (let i = 1; i < strs.length; i++) {\n    while (!strs[i].startsWith(prefix)) {\n      prefix = prefix.slice(0, -1);\n      if (!prefix) return "";\n    }\n  }\n  return prefix;\n}\n`,
    input: '[["flower","flow","flight"]]',
    expected: '"fl"',
    hiddenInput: '[["dog","racecar","car"]]',
    hiddenExpected: '""',
  },
  // ─── DYNAMIC PROGRAMMING ────────────────────────────────────
  {
    id: "sde_climb_stairs",
    title: "Climbing Stairs",
    slug: "climbing-stairs",
    difficulty: "EASY",
    category: "Dynamic Programming",
    description:
      "You can climb either 1 or 2 steps at a time. Return the number of distinct ways to reach the top of `n` stairs.",
    constraints: "1 ≤ n ≤ 45",
    starterJs: `function solve(n) {\n  if (n <= 2) return n;\n  let a = 1, b = 2;\n  for (let i = 3; i <= n; i++) [a, b] = [b, a + b];\n  return b;\n}\n`,
    input: "[5]",
    expected: "8",
    hiddenInput: "[3]",
    hiddenExpected: "3",
  },
  {
    id: "sde_house_robber",
    title: "House Robber (Max Non-Adjacent Sum)",
    slug: "house-robber",
    difficulty: "MEDIUM",
    category: "Dynamic Programming",
    description:
      "Given non-negative integers `nums`, find the maximum sum you can pick such that no two picked elements are adjacent.",
    constraints: "1 ≤ nums.length ≤ 100",
    starterJs: `function solve(nums) {\n  let prev = 0, curr = 0;\n  for (const x of nums) {\n    [prev, curr] = [curr, Math.max(curr, prev + x)];\n  }\n  return curr;\n}\n`,
    input: "[[2,7,9,3,1]]",
    expected: "12",
    hiddenInput: "[[1,2,3,1]]",
    hiddenExpected: "4",
  },
  {
    id: "sde_coin_change",
    title: "Coin Change (Minimum Coins)",
    slug: "coin-change-min",
    difficulty: "MEDIUM",
    category: "Dynamic Programming",
    description:
      "Given coin denominations `coins` and a target `amount`, return the fewest coins needed to make that amount, or `-1` if impossible.",
    constraints: "1 ≤ coins.length ≤ 12\n0 ≤ amount ≤ 10⁴",
    starterJs: `function solve(coins, amount) {\n  const dp = new Array(amount + 1).fill(Infinity);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}\n`,
    input: "[[1,2,5], 11]",
    expected: "3",
    hiddenInput: "[[2], 3]",
    hiddenExpected: "-1",
  },
  {
    id: "sde_lis",
    title: "Longest Increasing Subsequence",
    slug: "longest-increasing-subsequence",
    difficulty: "MEDIUM",
    category: "Dynamic Programming",
    description:
      "Given an integer array `nums`, return the length of the longest strictly increasing subsequence.",
    constraints: "1 ≤ nums.length ≤ 2500",
    starterJs: `function solve(nums) {\n  const tails = [];\n  for (const x of nums) {\n    let l = 0, r = tails.length;\n    while (l < r) {\n      const m = (l + r) >> 1;\n      if (tails[m] < x) l = m + 1;\n      else r = m;\n    }\n    tails[l] = x;\n  }\n  return tails.length;\n}\n`,
    input: "[[10,9,2,5,3,7,101,18]]",
    expected: "4",
    hiddenInput: "[[0,1,0,3,2,3]]",
    hiddenExpected: "4",
  },
  {
    id: "sde_unique_paths",
    title: "Grid Unique Paths",
    slug: "grid-unique-paths",
    difficulty: "MEDIUM",
    category: "Dynamic Programming",
    description:
      "From top-left `(0, 0)` to bottom-right `(m-1, n-1)`, moving only right or down, return the total number of unique paths.",
    constraints: "1 ≤ m, n ≤ 100",
    starterJs: `function solve(m, n) {\n  const row = new Array(n).fill(1);\n  for (let i = 1; i < m; i++) {\n    for (let j = 1; j < n; j++) row[j] += row[j - 1];\n  }\n  return row[n - 1];\n}\n`,
    input: "[3, 7]",
    expected: "28",
    hiddenInput: "[3, 2]",
    hiddenExpected: "3",
  },
];

export const SDE_SHEET_PROBLEMS: Problem[] = [
  ...RAW_SDE_PROBLEMS,
  ...EXTRA_SDE_PROBLEMS,
].map((p) => ({
  id: p.id,
  collegeId: null,
  title: p.title,
  slug: p.slug,
  difficulty: p.difficulty,
  category: p.category,
  description: p.description,
  constraints: p.constraints,
  starterJs: p.starterJs,
  starterPy: `def solve(*args):\n    # Write your Python solution here\n    pass\n`,
  starterCpp: `// Implement your C++ solution for ${p.title}\n`,
  starterJava: `class Solution {\n    // Implement your Java solution for ${p.title}\n}\n`,
  timeLimitMs: 2000,
  memoryLimitMb: 256,
  testCases: [
    {
      id: `${p.id}_tc1`,
      input: p.input,
      expected: p.expected,
      isHidden: false,
    },
    ...(p.hiddenInput && p.hiddenExpected
      ? [
          {
            id: `${p.id}_tc2`,
            input: p.hiddenInput,
            expected: p.hiddenExpected,
            isHidden: true,
          },
        ]
      : []),
  ],
}));
