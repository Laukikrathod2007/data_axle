// ─────────────────────────────────────────────────────────────────────────────
// Module 6 — AI Skill Verification Engine
// Coding Challenge Bank — pre-seeded, production-quality problems
// Judge0 language IDs: Python3=71, JavaScript=63, Java=62, C++=54
// ─────────────────────────────────────────────────────────────────────────────

export const CODING_CHALLENGES = {
  python_dsa: [
    {
      id: 'py_code_1',
      title: 'Two Sum',
      difficulty: 'easy',
      tags: ['arrays', 'hash-map'],
      timeLimit: 20,
      description: `Given an array of integers \`nums\` and an integer \`target\`, return the **indices** of the two numbers such that they add up to \`target\`.

You may assume that each input would have **exactly one solution**, and you may not use the same element twice.

You can return the answer in any order.`,
      examples: [
        { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'nums[0] + nums[1] = 2 + 7 = 9' },
        { input: 'nums = [3,2,4], target = 6', output: '[1,2]', explanation: 'nums[1] + nums[2] = 2 + 4 = 6' },
        { input: 'nums = [3,3], target = 6', output: '[0,1]', explanation: 'nums[0] + nums[1] = 3 + 3 = 6' },
      ],
      constraints: ['2 <= nums.length <= 10⁴', '-10⁹ <= nums[i] <= 10⁹', 'Only one valid answer exists'],
      hints: ['A brute force O(n²) works. Can you do it in O(n)?', 'Use a hash map to store complement → index.'],
      testCases: [
        { input: '[2,7,11,15]\n9', expectedOutput: '[0, 1]' },
        { input: '[3,2,4]\n6', expectedOutput: '[1, 2]' },
        { input: '[3,3]\n6', expectedOutput: '[0, 1]' },
        { input: '[1,2,3,4,5]\n9', expectedOutput: '[3, 4]' },
      ],
      starterCode: {
        python: `from typing import List

def two_sum(nums: List[int], target: int) -> List[int]:
    # Write your solution here
    pass

# DO NOT MODIFY BELOW
import sys, ast
data = sys.stdin.read().split('\\n')
nums = ast.literal_eval(data[0])
target = int(data[1])
print(two_sum(nums, target))
`,
        javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
    // Write your solution here
}

const lines = require('fs').readFileSync('/dev/stdin','utf8').split('\\n')
const nums = JSON.parse(lines[0])
const target = parseInt(lines[1])
console.log(JSON.stringify(twoSum(nums, target)))
`,
      },
    },
    {
      id: 'py_code_2',
      title: 'Valid Parentheses',
      difficulty: 'easy',
      tags: ['stack', 'strings'],
      timeLimit: 20,
      description: `Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is **valid**.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
      examples: [
        { input: 's = "()"', output: 'true', explanation: 'Simple matching pair' },
        { input: 's = "()[]{}"', output: 'true', explanation: 'All three types match correctly' },
        { input: 's = "(]"', output: 'false', explanation: 'Wrong closing bracket type' },
      ],
      constraints: ['1 <= s.length <= 10⁴', 's consists of parentheses only'],
      hints: ['Think stack — push on open, pop on close.', 'If the stack is empty on close, return false.'],
      testCases: [
        { input: '()', expectedOutput: 'True' },
        { input: '()[]{} ', expectedOutput: 'True' },
        { input: '(]', expectedOutput: 'False' },
        { input: '([)]', expectedOutput: 'False' },
        { input: '{[]}', expectedOutput: 'True' },
      ],
      starterCode: {
        python: `def is_valid(s: str) -> bool:
    # Write your solution here
    pass

import sys
s = sys.stdin.read().strip()
print(is_valid(s))
`,
        javascript: `function isValid(s) {
    // Write your solution here
}

const s = require('fs').readFileSync('/dev/stdin','utf8').trim()
console.log(isValid(s))
`,
      },
    },
    {
      id: 'py_code_3',
      title: 'Maximum Subarray (Kadane\'s Algorithm)',
      difficulty: 'medium',
      tags: ['dynamic-programming', 'arrays'],
      timeLimit: 25,
      description: `Given an integer array \`nums\`, find the **subarray** with the largest sum, and return its sum.

A subarray is a contiguous part of an array.`,
      examples: [
        { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'Subarray [4,-1,2,1] has the largest sum = 6' },
        { input: 'nums = [1]', output: '1', explanation: 'Single element' },
        { input: 'nums = [5,4,-1,7,8]', output: '23', explanation: 'Entire array is optimal' },
      ],
      constraints: ['1 <= nums.length <= 10⁵', '-10⁴ <= nums[i] <= 10⁴'],
      hints: ['At each position, decide: extend the existing subarray, or start fresh?', 'Kadane: max_ending_here = max(num, max_ending_here + num)'],
      testCases: [
        { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
        { input: '1', expectedOutput: '1' },
        { input: '5 4 -1 7 8', expectedOutput: '23' },
        { input: '-1 -2 -3 -4', expectedOutput: '-1' },
      ],
      starterCode: {
        python: `from typing import List

def max_subarray(nums: List[int]) -> int:
    # Implement Kadane's algorithm or any correct approach
    pass

import sys
nums = list(map(int, sys.stdin.read().split()))
print(max_subarray(nums))
`,
        javascript: `function maxSubArray(nums) {
    // Write your solution here
}

const nums = require('fs').readFileSync('/dev/stdin','utf8').trim().split(' ').map(Number)
console.log(maxSubArray(nums))
`,
      },
    },
  ],

  react: [
    {
      id: 'react_code_1',
      title: 'Debounce Implementation',
      difficulty: 'medium',
      tags: ['javascript', 'closures', 'higher-order-functions'],
      timeLimit: 25,
      description: `Implement a \`debounce\` function that takes a function \`fn\` and a delay \`delay\` (in ms) and returns a debounced version of that function.

The debounced function should only invoke \`fn\` after \`delay\` milliseconds have elapsed since the last time the debounced function was invoked.

This is a fundamental concept in React performance optimization (e.g., debouncing search inputs).`,
      examples: [
        {
          input: 'const debounced = debounce(console.log, 1000)\ndebounced("a")\ndebounced("b")\ndebounced("c") // only "c" logs after 1000ms',
          output: '"c"',
          explanation: 'Only the last call within the delay window executes',
        },
      ],
      constraints: ['fn is a pure function', 'delay >= 0', 'Must work with multiple arguments'],
      hints: ['Use setTimeout and clearTimeout.', 'The returned function should clear any pending timer on each call.'],
      testCases: [
        { input: 'test_basic', expectedOutput: 'PASS' },
        { input: 'test_args', expectedOutput: 'PASS' },
      ],
      starterCode: {
        javascript: `/**
 * @param {Function} fn
 * @param {number} delay
 * @return {Function}
 */
function debounce(fn, delay) {
    // Write your implementation here
}

// Test harness
function test() {
    let callCount = 0
    let lastArg = null
    
    const fn = (x) => { callCount++; lastArg = x }
    const debounced = debounce(fn, 100)
    
    // Simulate rapid calls
    debounced('a')
    debounced('b') 
    debounced('c')
    
    // After delay, only 'c' should have been called once
    setTimeout(() => {
        if (callCount === 1 && lastArg === 'c') {
            console.log('PASS')
        } else {
            console.log('FAIL: callCount=' + callCount + ' lastArg=' + lastArg)
        }
    }, 200)
}
test()
`,
        python: `import time
import threading

def debounce(fn, delay_ms):
    """
    Returns a debounced version of fn.
    delay_ms: delay in milliseconds
    """
    # Write your implementation here
    pass

# Test
def test():
    results = []
    def fn(x):
        results.append(x)
    
    debounced = debounce(fn, 0.1)
    debounced('a')
    debounced('b')
    debounced('c')
    time.sleep(0.3)
    
    if results == ['c']:
        print('PASS')
    else:
        print(f'FAIL: {results}')

test()
`,
      },
    },
    {
      id: 'react_code_2',
      title: 'Flatten Nested Array',
      difficulty: 'easy',
      tags: ['recursion', 'arrays', 'javascript'],
      timeLimit: 20,
      description: `Given a nested array \`arr\` and a depth integer \`n\`, return a **flattened** version of that array to the specified depth.

Implement your own \`flatten\` function — do not use \`Array.prototype.flat()\`.

This tests recursive thinking essential for React tree traversal (virtual DOM, component hierarchies).`,
      examples: [
        { input: 'arr = [1,[2,[3,[4]]],[5,6]], n = 1', output: '[1,2,[3,[4]],5,6]', explanation: 'Only first level flattened' },
        { input: 'arr = [1,[2,[3,[4]]],[5,6]], n = 2', output: '[1,2,3,[4],5,6]', explanation: 'Two levels deep' },
        { input: 'arr = [1,[2,[3,[4]]],[5,6]], n = Infinity', output: '[1,2,3,4,5,6]', explanation: 'Fully flat' },
      ],
      constraints: ['0 <= arr.length <= 100', '0 <= n <= 100', 'Elements are numbers or arrays'],
      hints: ['Think recursively — for each element, if it\'s an array and depth > 0, recurse.'],
      testCases: [
        { input: '[1,[2,[3,[4]]],[5,6]]\n1', expectedOutput: '[1, 2, [3, [4]], 5, 6]' },
        { input: '[1,[2,[3]]]\n2', expectedOutput: '[1, 2, 3]' },
        { input: '[1,2,3]\n1', expectedOutput: '[1, 2, 3]' },
      ],
      starterCode: {
        javascript: `/**
 * @param {Array} arr
 * @param {number} depth
 * @return {Array}
 */
function flatten(arr, depth) {
    // Do NOT use arr.flat() — implement from scratch
}

const lines = require('fs').readFileSync('/dev/stdin','utf8').split('\\n')
const arr = JSON.parse(lines[0])
const depth = parseInt(lines[1])
console.log(JSON.stringify(flatten(arr, depth)))
`,
        python: `def flatten(arr, depth):
    # Implement without using built-in flatten
    pass

import sys, ast, json
lines = sys.stdin.read().strip().split('\\n')
arr = ast.literal_eval(lines[0])
depth = int(lines[1])
print(json.dumps(flatten(arr, depth)))
`,
      },
    },
    {
      id: 'react_code_3',
      title: 'Deep Object Equality',
      difficulty: 'hard',
      tags: ['recursion', 'objects', 'javascript'],
      timeLimit: 30,
      description: `Implement a function \`deepEqual(a, b)\` that returns \`true\` if two objects (or values) are deeply equal.

Two objects are deeply equal if:
- They have the same type
- For primitives: same value
- For arrays: same length, same elements at same indices (deeply equal)  
- For objects: same keys, same values (deeply equal)

This is fundamental to React's reconciliation and custom \`shouldComponentUpdate\` logic.`,
      examples: [
        { input: 'deepEqual({a:1, b:{c:2}}, {a:1, b:{c:2}})', output: 'true', explanation: 'Identical nested structure' },
        { input: 'deepEqual({a:1}, {a:2})', output: 'false', explanation: 'Different leaf value' },
        { input: 'deepEqual([1,[2,3]], [1,[2,3]])', output: 'true', explanation: 'Identical nested arrays' },
      ],
      constraints: ['Values can be: null, undefined, boolean, number, string, object, array', 'Ignore prototype chain (own enumerable properties only)'],
      hints: ['Handle null separately (typeof null === "object")', 'Check key counts first before comparing values.'],
      testCases: [
        { input: '{"a":1,"b":{"c":2}}\n{"a":1,"b":{"c":2}}', expectedOutput: 'true' },
        { input: '{"a":1}\n{"a":2}', expectedOutput: 'false' },
        { input: '[1,[2,3]]\n[1,[2,3]]', expectedOutput: 'true' },
        { input: 'null\nnull', expectedOutput: 'true' },
        { input: '{"a":1}\n{"a":1,"b":2}', expectedOutput: 'false' },
      ],
      starterCode: {
        javascript: `function deepEqual(a, b) {
    // Write your solution here
}

const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n')
const a = JSON.parse(lines[0])
const b = JSON.parse(lines[1])
console.log(String(deepEqual(a, b)))
`,
        python: `def deep_equal(a, b):
    # Write your solution here
    pass

import sys, json
lines = sys.stdin.read().strip().split('\\n')
a = json.loads(lines[0])
b = json.loads(lines[1])
print(str(deep_equal(a, b)).lower())
`,
      },
    },
  ],

  system_design: [
    {
      id: 'sd_code_1',
      title: 'LRU Cache Implementation',
      difficulty: 'medium',
      tags: ['design', 'hash-map', 'linked-list'],
      timeLimit: 35,
      description: `Design a data structure that follows the constraints of a **Least Recently Used (LRU) cache**.

Implement the \`LRUCache\` class:
- \`LRUCache(capacity)\` — Initialize with positive capacity
- \`get(key)\` — Return value of key if it exists, otherwise \`-1\`
- \`put(key, value)\` — Update value if key exists. Otherwise, insert. If capacity is reached, evict the least recently used key

Both operations must run in **O(1)** time.

LRU cache is a critical system design concept used in Redis, CDNs, CPU L-caches, and database buffer pools.`,
      examples: [
        {
          input: 'LRUCache(2)\nput(1,1)\nput(2,2)\nget(1) → 1\nput(3,3) // evicts key 2\nget(2) → -1',
          output: '[1, -1]',
          explanation: 'Key 2 was least recently used when capacity was reached',
        },
      ],
      constraints: ['1 <= capacity <= 3000', '0 <= key <= 10⁴', '0 <= value <= 10⁵', 'At most 2×10⁵ calls total'],
      hints: ['O(1) means you need a hash map AND a doubly linked list.', 'The hash map gives O(1) access; the DLL gives O(1) reorder.'],
      testCases: [
        { input: '2\nput 1 1\nput 2 2\nget 1\nput 3 3\nget 2\nget 3', expectedOutput: '1\n-1\n3' },
        { input: '1\nput 1 1\nput 2 2\nget 1\nget 2', expectedOutput: '-1\n2' },
      ],
      starterCode: {
        python: `class LRUCache:
    def __init__(self, capacity: int):
        # Initialize your data structure
        pass
    
    def get(self, key: int) -> int:
        # Return value or -1
        pass
    
    def put(self, key: int, value: int) -> None:
        # Insert/update, evict LRU if at capacity
        pass

# DO NOT MODIFY — Test harness
import sys
lines = sys.stdin.read().strip().split('\\n')
cache = LRUCache(int(lines[0]))
for line in lines[1:]:
    parts = line.split()
    if parts[0] == 'get':
        print(cache.get(int(parts[1])))
    elif parts[0] == 'put':
        cache.put(int(parts[1]), int(parts[2]))
`,
        javascript: `class LRUCache {
    constructor(capacity) {
        // Initialize your data structure
    }
    
    get(key) {
        // Return value or -1
    }
    
    put(key, value) {
        // Insert/update, evict LRU if at capacity
    }
}

const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n')
const cache = new LRUCache(parseInt(lines[0]))
const results = []
for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(' ')
    if (parts[0] === 'get') results.push(cache.get(parseInt(parts[1])))
    else if (parts[0] === 'put') cache.put(parseInt(parts[1]), parseInt(parts[2]))
}
console.log(results.join('\\n'))
`,
      },
    },
    {
      id: 'sd_code_2',
      title: 'Rate Limiter (Token Bucket)',
      difficulty: 'hard',
      tags: ['design', 'algorithms', 'system-design'],
      timeLimit: 35,
      description: `Implement a **Token Bucket Rate Limiter**.

The token bucket algorithm:
- A bucket holds at most \`capacity\` tokens
- Tokens are added at rate \`refill_rate\` per second
- Each request consumes 1 token
- If no tokens available, the request is rejected

Implement \`RateLimiter\` class:
- \`RateLimiter(capacity, refill_rate)\`
- \`allow_request(timestamp)\` → \`True\` if request is allowed, \`False\` if rate-limited

\`timestamp\` is in seconds (float). This is used in API gateways, microservices, and CDNs.`,
      examples: [
        {
          input: 'RateLimiter(3, 1)\nallow(0.0) → True\nallow(0.1) → True\nallow(0.2) → True\nallow(0.3) → False  // no tokens\nallow(1.3) → True   // 1 token refilled',
          output: 'True, True, True, False, True',
          explanation: 'Started with 3 tokens, all used. After 1 second, 1 refilled.',
        },
      ],
      constraints: ['0 < capacity <= 1000', '0 < refill_rate <= 1000', 'Timestamps are non-decreasing floats'],
      hints: ['Track last_refill_timestamp and current_tokens.', 'On each request, first calculate how many tokens to add based on elapsed time.'],
      testCases: [
        { input: '3 1\n0.0\n0.1\n0.2\n0.3\n1.3', expectedOutput: 'True\nTrue\nTrue\nFalse\nTrue' },
        { input: '1 2\n0.0\n0.0\n0.5\n1.0', expectedOutput: 'True\nFalse\nTrue\nTrue' },
      ],
      starterCode: {
        python: `class RateLimiter:
    def __init__(self, capacity: int, refill_rate: float):
        """
        capacity: max tokens the bucket can hold
        refill_rate: tokens added per second
        """
        pass
    
    def allow_request(self, timestamp: float) -> bool:
        """Return True if request is allowed, False if rate limited"""
        pass

import sys
lines = sys.stdin.read().strip().split('\\n')
cap, rate = map(float, lines[0].split())
rl = RateLimiter(int(cap), rate)
for line in lines[1:]:
    print(rl.allow_request(float(line)))
`,
        javascript: `class RateLimiter {
    constructor(capacity, refillRate) {
        // capacity: max tokens, refillRate: tokens/second
    }
    
    allowRequest(timestamp) {
        // Return true if allowed, false if rate-limited
    }
}

const lines = require('fs').readFileSync('/dev/stdin','utf8').trim().split('\\n')
const [cap, rate] = lines[0].split(' ').map(Number)
const rl = new RateLimiter(cap, rate)
for (let i = 1; i < lines.length; i++) {
    console.log(String(rl.allowRequest(parseFloat(lines[i]))))
}
`,
      },
    },
  ],
}

// Judge0 language IDs
export const JUDGE0_LANGUAGES = [
  { id: 71,  name: 'Python 3',    monacoLang: 'python'     },
  { id: 63,  name: 'JavaScript',  monacoLang: 'javascript' },
  { id: 62,  name: 'Java',        monacoLang: 'java'       },
  { id: 54,  name: 'C++17',       monacoLang: 'cpp'        },
  { id: 60,  name: 'Go',          monacoLang: 'go'         },
  { id: 72,  name: 'Ruby',        monacoLang: 'ruby'       },
  { id: 73,  name: 'Rust',        monacoLang: 'rust'       },
  { id: 74,  name: 'TypeScript',  monacoLang: 'typescript' },
]
