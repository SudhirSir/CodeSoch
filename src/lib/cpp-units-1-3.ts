import type { CppUnit } from "./cpp-course-types";

export const CPP_UNITS_1_TO_3: CppUnit[] = [
  // ════════════════════════════════════════════════════════════
  // UNIT I
  // ════════════════════════════════════════════════════════════
  {
    number: 1,
    code: "UNIT I",
    title: "Concepts & Basics of C++ Programming and Functions",
    subtitle: "OOP foundations, classes, streams, static members, overloading, friends, references & recursion.",
    chapters: [
      {
        id: "u1_c1",
        title: "OOP Paradigms, Streams (cin/cout) & Basic C++ Structure",
        readMin: 15,
        summary: "Procedural vs Object-Oriented Programming, 4 OOP pillars, and features of C++ Input/Output streams.",
        notes: [
          "Procedural Programming (POP — e.g., C): Programs are decomposed into functions operating on global or loosely passed data. As programs grow, any function can accidentally mutate shared data, making maintenance and security harder.",
          "Object-Oriented Programming (OOP — e.g., C++, Java, Python): Organizes software around objects that bundle state (data members) and behavior (member functions) together. Follows a bottom-up design approach and mirrors real-world entities (Student, BankAccount, Car).",
          "Four Core Pillars of OOP: (1) Encapsulation — binding data + methods inside a class and restricting direct access via private/protected; (2) Abstraction — exposing only essential operations while hiding implementation details; (3) Inheritance — deriving new classes from existing ones to promote code reuse; (4) Polymorphism — using a single interface for different types (function/operator overloading, virtual functions).",
          "Key Difference (POP vs OOP): POP emphasizes algorithms/procedures and top-down design with no access specifiers. OOP emphasizes data security, reusability, bottom-up design, overloading, and message passing between objects.",
          "Input/Output Streams (<iostream>): C++ models I/O as a flow of bytes. `cin` (object of `istream`) reads from keyboard using the extraction operator `>>`. `cout` (object of `ostream`) writes to console using the insertion operator `<<`. `cerr` writes unbuffered error output immediately, while `clog` writes buffered diagnostic logs.",
          "Advantages of Streams over printf/scanf: Type-safety (compiler checks types automatically without `%d`/`%s` format specifiers), cascading/chaining (`cout << a << b`), and extensibility (you can overload `<<` and `>>` for custom classes).",
        ],
        codeTitle: "Complete Example: Stream I/O, Chaining, cerr & Encapsulation",
        codeExample: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string name = "Aarav";
    int roll = 101;
    double cgpa = 8.95;

    // Chained stream insertion (type-safe, no %s/%d needed)
    cout << "Student : " << name << endl;
    cout << "Roll No : " << roll << " | CGPA: " << cgpa << endl;

    // Unbuffered error stream
    if (cgpa > 10.0) {
        cerr << "Error: Invalid CGPA value!" << endl;
    }

    // Standard buffered log stream
    clog << "[LOG] Record printed successfully." << endl;
    return 0;
}`,
        codeOutput: `Student : Aarav
Roll No : 101 | CGPA: 8.95
[LOG] Record printed successfully.`,
      },
      {
        id: "u1_c2",
        title: "Classes, Objects, Struct vs Union vs Enum vs Class & Static Members",
        readMin: 18,
        summary: "Creating classes, access specifiers, struct/union/enum/class comparison, inline/non-inline methods & static members.",
        notes: [
          "Class & Object: A `class` is a user-defined blueprint that occupies NO memory by itself. An `object` is a real instance created from the class that gets memory allocated for its non-static data members.",
          "Access Specifiers: `private` (default in `class`) — accessible only within the class and its `friend`s; `protected` — accessible inside the class and derived classes; `public` — accessible everywhere via `.` (object) or `->` (pointer to object).",
          "Struct vs Class: In C++, both can contain data members, member functions, constructors, and inheritance. The ONLY difference is default visibility: `struct` defaults to `public` members and `public` inheritance, while `class` defaults to `private`.",
          "Union vs Struct/Class: A `struct`/`class` gives every member its own memory address (total size ≈ sum of members + padding). A `union` overlaps ALL members at the SAME memory address (size = largest member). Only ONE union member holds a valid value at any moment — ideal for memory-constrained embedded systems.",
          "Enumeration (`enum` / `enum class`): Creates named integer constants (e.g., `enum Color { RED, GREEN, BLUE };`). Prefer C++11 `enum class` because it is strongly typed and avoids polluting the enclosing scope with duplicate constant names.",
          "Inline vs Non-inline Member Functions: Any member function defined directly inside the class body is implicitly `inline`. Functions declared inside the class and defined outside using the scope resolution operator `ClassName::func()` are non-inline unless explicitly prefixed with `inline`.",
          "Static Data Members: Declared with `static` inside the class and MUST be defined once outside the class (`int Student::count = 0;`). Only ONE shared copy exists across all objects regardless of how many objects are created.",
          "Static Member Functions: Belong to the class itself rather than any object. Can be invoked via `Student::total()` even with zero objects. They do NOT have a `this` pointer and can access ONLY static data members and other static functions.",
        ],
        codeTitle: "Complete Example: Class, Static Counter, Struct vs Union & Enum Class",
        codeExample: `#include <iostream>
using namespace std;

enum class Grade { A, B, C };

union Value {
    int i;
    double d;
};

class Student {
    int roll;
    static int count; // single copy shared by all Student objects
public:
    void setRoll(int r) { roll = r; count++; } // implicitly inline
    void show() const;                        // non-inline declaration
    static int total() { return count; }      // static member function
};

int Student::count = 0; // mandatory out-of-class definition

void Student::show() const {
    cout << "Roll: " << roll << endl;
}

int main() {
    Student s1, s2;
    s1.setRoll(101);
    s2.setRoll(102);
    s1.show();
    s2.show();
    cout << "Total Students (via class): " << Student::total() << endl;

    Value v;
    v.i = 42;
    cout << "sizeof(union Value) = " << sizeof(v) << " bytes (largest member: double)" << endl;
    return 0;
}`,
        codeOutput: `Roll: 101
Roll: 102
Total Students (via class): 2
sizeof(union Value) = 8 bytes (largest member: double)`,
      },
      {
        id: "u1_c3",
        title: "Default Arguments, Inline Functions, Manipulators, Overloading & Scope Rules",
        readMin: 16,
        summary: "Mastering C++ function features, I/O formatting manipulators, scope resolution `::`, and compile-time overloading.",
        notes: [
          "Default Arguments: Allow omitting trailing arguments in a function call. Rule: defaults MUST be assigned strictly from right to left (e.g., `void f(int a, int b = 5, int c = 10)` is valid; `void f(int a = 5, int b)` is a compile error). Specify defaults only in the function declaration/prototype.",
          "Inline Functions: Ask the compiler to replace the function call with its actual code body at compile time to eliminate stack frame overhead. Best for tiny 1–3 line helpers. The compiler treats `inline` as a hint and may ignore it for recursive functions, large bodies, or loops.",
          "Manipulators (`<iomanip>`): Special functions inserted into streams to control formatting. `endl` inserts newline and flushes buffer; `setw(n)` sets minimum width (applies to next output only); `setprecision(p)` sets total digits (or decimals with `fixed`); `setfill(ch)` replaces padding spaces; `left` / `right` control alignment.",
          "Function Overloading: Defining multiple functions with the same name in the same scope, distinguished by parameter count, parameter types, or parameter order. Return type ALONE cannot overload a function because the compiler cannot disambiguate `foo();` calls.",
          "Scope Rules & `::`: Local variables shadow global variables with the same name. The unary scope resolution operator `::x` accesses the global variable directly. Inside classes, `ClassName::member` resolves class scope.",
          "Ambiguity Caution: Combining overloading with default arguments can create ambiguous calls (e.g., `f(int)` and `f(int, int = 0)` both match `f(5)`). Design parameter lists carefully.",
        ],
        codeTitle: "Complete Example: Default Args, Overloading, Manipulators & Scope Resolution",
        codeExample: `#include <iostream>
#include <iomanip>
using namespace std;

int x = 100; // global variable

inline int square(int n) { return n * n; }

double area(double r) { return 3.14159 * r * r; }            // Circle
double area(double l, double b = 10.0) { return l * b; }     // Rectangle (default width)

int main() {
    int x = 20; // local variable shadows global x
    cout << "Local x = " << x << " | Global x = " << ::x << endl;
    cout << "square(6) = " << square(6) << endl;

    cout << fixed << setprecision(2);
    cout << left << setw(12) << "Circle:"    << right << setw(8) << area(5.0) << endl;
    cout << left << setw(12) << "Rect(4,6):" << right << setw(8) << area(4.0, 6.0) << endl;
    cout << left << setw(12) << "Rect(4):"   << right << setw(8) << area(4.0) << endl;
    return 0;
}`,
        codeOutput: `Local x = 20 | Global x = 100
square(6) = 36
Circle:        78.54
Rect(4,6):     24.00
Rect(4):       40.00`,
      },
      {
        id: "u1_c4",
        title: "Friend Functions/Classes, Reference Variables, Parameter Passing & Recursion",
        readMin: 18,
        summary: "Controlled access with friends, call by value vs address vs reference, and recursive functions/member functions.",
        notes: [
          "Friend Function: A non-member function declared with the `friend` keyword inside a class so it can access `private` and `protected` members. Useful for bridging two unrelated classes (e.g., `sumBoth(ClassA, ClassB)`) and overloading `<<`/`>>` operators.",
          "Friend Class: Declaring `friend class Auditor;` inside `Account` allows ALL member functions of `Auditor` to access private members of `Account`.",
          "Key Friendship Rules: Friendship is (1) NOT symmetric (if A is friend of B, B is not automatically friend of A), (2) NOT transitive (friend of friend has no access), (3) NOT inherited by derived classes, and (4) NOT affected by where (`private`/`public`) the `friend` declaration is placed.",
          "Reference Variables (`int &ref = x;`): An alias (second name) for an existing variable occupying no separate logical identity. Must be initialized at declaration, cannot be `nullptr`, and cannot be reseated to refer to a different variable later.",
          "Call by Value vs Call by Address vs Call by Reference: Call by Value copies arguments — original is untouched (safe for read-only small types). Call by Address passes memory address (`int *p`) — modifies original via `*p`, can be null. Call by Reference passes alias (`int &r`) — modifies original with clean syntax and zero copying.",
          "Recursion (Function & Member Function): A function calling itself with a strictly smaller subproblem until reaching a base case. Every recursive call pushes a new stack frame; missing a base case causes stack overflow.",
        ],
        codeTitle: "Complete Example: Friend Function, All 3 Swaps & Member Recursion",
        codeExample: `#include <iostream>
using namespace std;

class Box {
    int side;
public:
    Box(int s) : side(s) {}
    friend void printSide(const Box &b); // friend function
    int factorial(int n) const {         // recursive member function
        return (n <= 1) ? 1 : n * factorial(n - 1);
    }
};

void printSide(const Box &b) {
    cout << "Private side via friend = " << b.side << endl;
}

void swapValue(int a, int b)      { int t = a; a = b; b = t; }
void swapAddress(int *a, int *b)  { int t = *a; *a = *b; *b = t; }
void swapRef(int &a, int &b)      { int t = a; a = b; b = t; }

int main() {
    Box b(7);
    printSide(b);
    cout << "5! = " << b.factorial(5) << endl;

    int x = 10, y = 25;
    swapValue(x, y);     cout << "After value:   " << x << " " << y << endl;
    swapAddress(&x, &y); cout << "After address: " << x << " " << y << endl;
    swapRef(x, y);       cout << "After ref:     " << x << " " << y << endl;
    return 0;
}`,
        codeOutput: `Private side via friend = 7
5! = 120
After value:   10 25
After address: 25 10
After ref:     10 25`,
      },
    ],
    codingTasks: [
      {
        id: "u1_code1",
        title: "BankAccount Class with Static Total Accounts",
        difficulty: "EASY",
        statement: "Design a `BankAccount` class with private `accNo` and `balance`, public `deposit()`, `withdraw()`, `display()`, and a static member tracking total accounts created.",
        sampleInput: "Create 2 accounts, deposit 500, withdraw 200",
        sampleOutput: "Balance: 300 | Total Accounts: 2",
        starterCode: `#include <iostream>\nusing namespace std;\n\nclass BankAccount {\n    // TODO: add private members and static count\npublic:\n    void init(int no, double bal) {}\n    void deposit(double amt) {}\n    void withdraw(double amt) {}\n    void display() const {}\n    static int getCount() { return 0; }\n};\n\nint main() {\n    return 0;\n}`,
        hint: "Declare `static int count;` inside the class and define `int BankAccount::count = 0;` outside.",
      },
      {
        id: "u1_code2",
        title: "Swap Using Call by Value, Address & Reference",
        difficulty: "EASY",
        statement: "Write three functions `swapValue(int, int)`, `swapAddress(int*, int*)`, and `swapRef(int&, int&)` and print values before/after each call to prove the difference.",
        sampleInput: "10 25",
        sampleOutput: "Value: 10 25 | Address: 25 10 | Ref: 10 25",
        starterCode: `#include <iostream>\nusing namespace std;\n\nvoid swapValue(int a, int b) {}\nvoid swapAddress(int *a, int *b) {}\nvoid swapRef(int &a, int &b) {}\n\nint main() {\n    int a, b; cin >> a >> b;\n    return 0;\n}`,
        hint: "Only address (`*`) and reference (`&`) modify the caller's variables.",
      },
      {
        id: "u1_code3",
        title: "Overloaded Area Calculator with Default Arguments",
        difficulty: "EASY",
        statement: "Create overloaded `area()` functions for circle (1 double), rectangle (2 doubles with default width), and triangle (3 ints using Heron's formula).",
        sampleInput: "Circle r=5, Rect l=4 b=6",
        sampleOutput: "78.54\n24.00",
        starterCode: `#include <iostream>\n#include <iomanip>\nusing namespace std;\n\n// TODO: overload area()\nint main() {\n    cout << fixed << setprecision(2);\n    return 0;\n}`,
        hint: "Ensure parameter counts/types remain unambiguous when adding default arguments.",
      },
      {
        id: "u1_code4",
        title: "Add Private Data of Two Classes Using Friend Function",
        difficulty: "MEDIUM",
        statement: "Define classes `ClassA` and `ClassB` each with a private integer. Write a single `friend int sumBoth(ClassA, ClassB)` function that accesses both private members.",
        sampleInput: "14 28",
        sampleOutput: "Sum = 42",
        starterCode: `#include <iostream>\nusing namespace std;\n\nclass ClassB; // forward declaration\nclass ClassA {\n    int a;\npublic:\n    ClassA(int x) : a(x) {}\n    friend int sumBoth(ClassA, ClassB);\n};\n// TODO: define ClassB and sumBoth\nint main() {\n    return 0;\n}`,
        hint: "Forward declare `class ClassB;` before `ClassA` references it in the friend prototype.",
      },
      {
        id: "u1_code5",
        title: "Recursive Member Function for Power & GCD",
        difficulty: "MEDIUM",
        statement: "Create a `MathHelper` class with recursive member functions `power(base, exp)` and `gcd(a, b)` using Euclidean algorithm.",
        sampleInput: "2 10\n48 18",
        sampleOutput: "1024\n6",
        starterCode: `#include <iostream>\nusing namespace std;\n\nclass MathHelper {\npublic:\n    long long power(long long b, int e) { return 0; }\n    int gcd(int a, int b) { return 0; }\n};\n\nint main() {\n    MathHelper m;\n    return 0;\n}`,
        hint: "Base cases: `e == 0 -> 1`, and `b == 0 -> a`.",
      },
    ],
    mcqs: [
      { id: "u1_q1", question: "What is the default access specifier for members of a C++ `class`?", options: ["public", "private", "protected", "static"], correctIndex: 1, explanation: "In a class, members default to `private`; in a `struct`, they default to `public`." },
      { id: "u1_q2", question: "Which operator is used with `cout` to display output?", options: [">>", "<<", "::", "->"], correctIndex: 1, explanation: "`<<` is the stream insertion operator used with `ostream` (`cout`)." },
      { id: "u1_q3", question: "Which statement about `static` member functions is TRUE?", options: ["They have a `this` pointer", "They can access non-static members directly", "They can be called using class name `Class::func()`", "They cannot be public"], correctIndex: 2, explanation: "Static member functions belong to the class rather than any object and have no `this` pointer." },
      { id: "u1_q4", question: "How is memory allocated for a `union`?", options: ["Sum of all member sizes", "Size of the largest member", "Always 8 bytes", "Half of the struct size"], correctIndex: 1, explanation: "All members of a union share the same memory starting address." },
      { id: "u1_q5", question: "Default arguments in C++ must be supplied:", options: ["From left to right", "From right to left (trailing)", "Only on the first parameter", "Randomly"], correctIndex: 1, explanation: "Trailing parameters must all have defaults if any parameter has a default." },
      { id: "u1_q6", question: "Which header is required for `setw()` and `setprecision()`?", options: ["<iostream>", "<iomanip>", "<string>", "<cmath>"], correctIndex: 1, explanation: "Parameterized stream manipulators live in `<iomanip>`." },
      { id: "u1_q7", question: "Function overloading CANNOT be differentiated solely by:", options: ["Number of parameters", "Data types of parameters", "Return type", "Order of parameter types"], correctIndex: 2, explanation: "The compiler cannot choose an overload from return type alone." },
      { id: "u1_q8", question: "Which property holds for C++ `friend` functions?", options: ["Symmetric", "Transitive", "Inherited", "None of these"], correctIndex: 3, explanation: "Friendship in C++ is explicitly granted and is not symmetric, transitive, or inherited." },
      { id: "u1_q9", question: "Which statement is TRUE about a reference variable?", options: ["It can be NULL", "It can be reassigned to alias another variable", "It must be initialized when declared", "It uses extra heap memory"], correctIndex: 2, explanation: "References are aliases that must be bound at initialization and cannot be null or reseated." },
      { id: "u1_q10", question: "Which operator accesses a hidden global variable inside a function?", options: [".", "->", "::", "&"], correctIndex: 2, explanation: "The unary scope resolution operator `::var` accesses the global namespace variable." },
    ],
  },

  // ════════════════════════════════════════════════════════════
  // UNIT II
  // ════════════════════════════════════════════════════════════
  {
    number: 2,
    code: "UNIT II",
    title: "Pointers, Reference Variables, Arrays & String Concepts",
    subtitle: "Void/dangling/wild pointers, pointer arithmetic, `this`, arrays of objects & `std::string`.",
    chapters: [
      {
        id: "u2_c1",
        title: "Pointer Types, Arithmetic, Pointer-to-Pointer & Common Bugs",
        readMin: 16,
        summary: "Void pointer, pointer arithmetic, double pointers, and preventing null, wild & dangling pointer crashes.",
        notes: [
          "Void Pointer (`void *vp`): A generic pointer capable of holding the memory address of ANY data type (`int`, `double`, `char`, struct). Because it lacks type size info, it CANNOT be dereferenced directly — you must cast it first (`*(static_cast<int*>(vp))`). Standard C++ also disallows pointer arithmetic directly on `void*`.",
          "Pointer Arithmetic: Incrementing a pointer moves it by `sizeof(*p)` bytes, NOT by 1 byte. For `int*` (4 bytes), `p + 1` adds 4 to the address; for `double*` (8 bytes), `p + 1` adds 8. Subtracting two pointers inside the same array returns the number of elements between them.",
          "Pointer to Pointer (`int **pp`): Stores the memory address of another pointer (`int *p`). Commonly used for dynamic 2D matrices (`int **mat`), arrays of strings, and allowing a function to modify the caller's pointer address.",
          "Null Pointer (`nullptr`): Explicitly indicates 'points to nothing'. Always check `if (p != nullptr)` before dereferencing. Prefer modern `nullptr` over legacy `NULL` because `nullptr` is type-safe.",
          "Wild Pointer: An uninitialized pointer containing a garbage memory address (e.g., `int *p; *p = 5;`). Dereferencing it causes undefined behavior or segmentation faults. Always initialize pointers to an address or `nullptr`.",
          "Dangling Pointer: A pointer that continues holding the address of memory that was already freed (`delete p;`) or belonged to a local variable that went out of scope. Best practice: immediately assign `p = nullptr;` after calling `delete p;`.",
        ],
        codeTitle: "Complete Example: Void Pointer, Arithmetic, Double Pointer & Safe Delete",
        codeExample: `#include <iostream>
using namespace std;

int main() {
    int arr[3] = {10, 20, 30};
    int *ptr = arr;
    cout << "ptr[0]=" << *ptr << ", ptr+1=" << *(ptr + 1) << ", ptr+2=" << *(ptr + 2) << endl;

    int x = 42;
    void *vp = &x;
    cout << "Via void*: " << *(static_cast<int*>(vp)) << endl;

    int *p = new int(99);
    int **pp = &p;
    cout << "Via **pp: " << **pp << endl;

    delete p;
    p = nullptr; // prevents dangling pointer!
    cout << "p safely reset to nullptr." << endl;
    return 0;
}`,
        codeOutput: `ptr[0]=10, ptr+1=20, ptr+2=30
Via void*: 42
Via **pp: 99
p safely reset to nullptr.`,
      },
      {
        id: "u2_c2",
        title: "Pointers with Classes, `this` Pointer, Arrays of Objects & Pointer vs Reference",
        readMin: 16,
        summary: "Pointer to objects, `this` pointer chaining, arrays of objects, pointer to data member, and pointer vs reference comparison.",
        notes: [
          "Classes Containing Pointers: When a class holds a pointer member (e.g., dynamic buffer `int *data;`), it manages heap memory internally. Always allocate in constructor, release in destructor (`delete`), and implement deep copy to prevent double-free bugs.",
          "Pointer to Object: Holds the address of a class instance (`Student *sp = &s1;`). Access members using the arrow operator `sp->display()` (equivalent to `(*sp).display()`).",
          "`this` Pointer: Every non-static member function silently receives an implicit constant pointer (`ClassName * const this`) pointing to the object that called it. Uses: (1) Resolve name shadowing (`this->name = name;`), (2) Return current object for method chaining (`return *this;`), (3) Check self-assignment (`if (this == &other)`).",
          "Array of Objects: `Item list[5];` allocates 5 contiguous objects in memory, invoking the default constructor 5 times. Elements are accessed via `list[i].method()` or a moving pointer `Item *p = list; p->method();`.",
          "Pointer to Data Member (`int Box::*pm = &Box::length;`): Represents an offset inside the class (not a standalone memory address). Accessed with `obj.*pm` on an object or `ptr->*pm` on a pointer to object.",
          "Pointer vs Reference (Key Differences): (1) Pointers store an address and have their own memory address; references are aliases sharing the original variable's address. (2) Pointers can be `nullptr` and reassigned; references must be initialized at creation and cannot be reseated. (3) Pointers support arithmetic and multi-level indirection (`**pp`); references do not.",
        ],
        codeTitle: "Complete Example: `this` Chaining, Object Pointer & Pointer to Data Member",
        codeExample: `#include <iostream>
using namespace std;

class Counter {
public:
    int val;
    Counter(int v = 0) : val(v) {}
    Counter& add(int x) {
        this->val += x; // resolves shadowing & updates invoking object
        return *this;   // enables fluent method chaining
    }
    void show() const { cout << "Counter = " << val << endl; }
};

int main() {
    Counter c(5);
    c.add(10).add(3); // chained calls using *this

    Counter *ptr = &c;
    ptr->show();

    int Counter::*pm = &Counter::val; // pointer to data member
    cout << "Via .*pm: " << c.*pm << " | Via ->*pm: " << ptr->*pm << endl;
    return 0;
}`,
        codeOutput: `Counter = 18
Via .*pm: 18 | Via ->*pm: 18`,
      },
      {
        id: "u2_c3",
        title: "Standard `std::string` Class & Multidimensional Arrays",
        readMin: 15,
        summary: "Defining, inspecting & modifying `std::string`, and processing 2D arrays inside `main` and classes.",
        notes: [
          "C++ `std::string` (`<string>`): Dynamically resized, memory-safe replacement for C-style null-terminated `char[]` arrays. Supports direct assignment (`=`), concatenation (`+`), lexicographical comparisons (`==`, `<`, `>`), and bounds-checked access (`s.at(i)`).",
          "Essential Member Functions: `length()`/`size()` (character count), `empty()` (true if length 0), `substr(pos, len)` (extracts slice), `find(target)` (returns index or `string::npos`), `compare(other)`.",
          "Modifiers of `std::string`: `append(str)`, `push_back(ch)`, `pop_back()`, `insert(pos, str)`, `erase(pos, len)`, `replace(pos, len, str)`, and `clear()`.",
          "Reading Full Lines: `cin >> s` stops at the first whitespace/space. Always use `getline(cin, s)` when reading sentences containing spaces.",
          "Multidimensional Arrays: Stored contiguously in **row-major order** (`int mat[2][3]` stores row 0 completely before row 1). Can be declared inside `main()` for quick scripts or encapsulated inside a `class Matrix` to support clean `add()`, `transpose()`, and `display()` methods.",
        ],
        codeTitle: "Complete Example: `std::string` Modifiers & 2D Matrix Inside Class",
        codeExample: `#include <iostream>
#include <string>
using namespace std;

class Matrix2x2 {
    int a[2][2];
public:
    Matrix2x2(int p, int q, int r, int s) {
        a[0][0] = p; a[0][1] = q; a[1][0] = r; a[1][1] = s;
    }
    void show() const {
        for (int i = 0; i < 2; i++) {
            for (int j = 0; j < 2; j++) cout << a[i][j] << " ";
            cout << endl;
        }
    }
};

int main() {
    string s = "Code";
    s.append("Soch");
    s.push_back('!');
    cout << s << " (len=" << s.size() << ")" << endl;
    cout << "Substring: " << s.substr(4, 4) << endl;
    s.replace(0, 4, "Learn");
    cout << "After replace: " << s << endl;

    Matrix2x2 m(1, 2, 3, 4);
    cout << "Matrix:\n";
    m.show();
    return 0;
}`,
        codeOutput: `CodeSoch! (len=9)
Substring: Soch
After replace: LearnSoch!
Matrix:
1 2 
3 4 `,
      },
    ],
    codingTasks: [
      { id: "u2_code1", title: "Reverse Array Using Pointer Arithmetic", difficulty: "EASY", statement: "Reverse an integer array in-place using two pointers (`left` and `right`) without array index `[]` notation.", sampleInput: "5\n1 2 3 4 5", sampleOutput: "5 4 3 2 1", starterCode: `#include <iostream>\nusing namespace std;\nint main() {\n    int n; cin >> n;\n    int a[100];\n    for (int i = 0; i < n; i++) cin >> *(a + i);\n    // TODO: swap using pointers\n    return 0;\n}`, hint: "Use `int *l = a, *r = a + n - 1;` and loop while `l < r`." },
      { id: "u2_code2", title: "Array of Objects — Top Scoring Student", difficulty: "EASY", statement: "Create a `Student` class with `name`, `roll`, `marks`. Store `n` students in an array of objects and display the topper using a pointer to object.", sampleInput: "2\nAarav 1 88\nAnanya 2 95", sampleOutput: "Topper: Ananya (95)", starterCode: `#include <iostream>\n#include <string>\nusing namespace std;\nclass Student { /* TODO */ };\nint main() { return 0; }`, hint: "Keep a `Student *best = &arr[0];` and update whenever `arr[i].marks > best->marks`." },
      { id: "u2_code3", title: "Fluent Builder Using `this` Pointer Chaining", difficulty: "MEDIUM", statement: "Implement a `Calculator` class whose `add(x)`, `sub(x)`, and `mul(x)` return `Calculator&` (`*this`) so calls chain cleanly.", sampleInput: "start=10 -> add(5) -> mul(3) -> sub(7)", sampleOutput: "38", starterCode: `#include <iostream>\nusing namespace std;\nclass Calculator {\n    int val;\npublic:\n    Calculator(int v = 0) : val(v) {}\n    // TODO\n};\nint main() { return 0; }`, hint: "Each method mutates `this->val` and ends with `return *this;`." },
      { id: "u2_code4", title: "String Palindrome & Modifier Tool", difficulty: "EASY", statement: "Read a string, erase all spaces using `std::string::erase`, convert to lowercase, and check if it is a palindrome.", sampleInput: "never odd or even", sampleOutput: "Palindrome", starterCode: `#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string s; getline(cin, s);\n    return 0;\n}`, hint: "Compare characters from both ends using `l++` and `r--`." },
      { id: "u2_code5", title: "Matrix Addition Inside a Class", difficulty: "MEDIUM", statement: "Create a `Matrix` class containing a 2D array member and methods `read()`, `add(const Matrix&)`, and `display()`.", sampleInput: "2 2\n1 2 3 4\n5 6 7 8", sampleOutput: "6 8\n10 12", starterCode: `#include <iostream>\nusing namespace std;\nclass Matrix {\n    int r, c, a[10][10];\npublic:\n    // TODO\n};\nint main() { return 0; }`, hint: "Ensure both matrices share identical dimensions `r` and `c`." },
    ],
    mcqs: [
      { id: "u2_q1", question: "A pointer pointing to freed memory is called a:", options: ["Wild pointer", "Void pointer", "Dangling pointer", "Null pointer"], correctIndex: 2, explanation: "A dangling pointer still holds the old address after `delete` or stack frame exit." },
      { id: "u2_q2", question: "An uninitialized pointer holding a random address is a:", options: ["Null pointer", "Wild pointer", "Dangling pointer", "Generic pointer"], correctIndex: 1, explanation: "Wild pointers are uninitialized and cause undefined behavior if dereferenced." },
      { id: "u2_q3", question: "If `int *p = 0x1000` (4-byte int), what is `p + 2`?", options: ["0x1002", "0x1004", "0x1008", "0x1010"], correctIndex: 2, explanation: "Pointer arithmetic scales by `sizeof(int)` = 4, so `2 * 4 = 8` bytes." },
      { id: "u2_q4", question: "What is the type of the `this` pointer inside a non-const member function of class `Foo`?", options: ["Foo*", "Foo * const", "const Foo*", "Foo&"], correctIndex: 1, explanation: "`this` is a constant pointer to the invoking object (`Foo* const`)." },
      { id: "u2_q5", question: "Which operator accesses a member through a pointer to data member `pm` on object `obj`?", options: ["obj->pm", "obj.*pm", "obj::pm", "(*obj).pm"], correctIndex: 1, explanation: "Pointer-to-member operators are `.*` (object) and `->*` (pointer to object)." },
      { id: "u2_q6", question: "Can a `void*` pointer be dereferenced directly without casting?", options: ["Yes", "No", "Only for integers", "Only in classes"], correctIndex: 1, explanation: "`void*` has no type size information, so it must be cast before dereferencing." },
      { id: "u2_q7", question: "Which `std::string` function reads a complete line including spaces?", options: ["cin >> s", "cin.get(s)", "getline(cin, s)", "scanf(s)"], correctIndex: 2, explanation: "`getline(cin, s)` reads until newline." },
      { id: "u2_q8", question: "Which `std::string` method extracts a slice of characters?", options: ["slice()", "substr()", "split()", "trim()"], correctIndex: 1, explanation: "`s.substr(pos, len)` returns the requested substring." },
      { id: "u2_q9", question: "Do `static` member functions receive a `this` pointer?", options: ["Yes", "No", "Only when public", "Only inside constructors"], correctIndex: 1, explanation: "Static member functions are not tied to an instance, so they have no `this` pointer." },
      { id: "u2_q10", question: "In C++, 2D arrays are stored in memory in:", options: ["Column-major order", "Row-major order", "Random order", "Linked list order"], correctIndex: 1, explanation: "C and C++ always store multidimensional arrays in row-major contiguous layout." },
    ],
  },

  // ════════════════════════════════════════════════════════════
  // UNIT III
  // ════════════════════════════════════════════════════════════
  {
    number: 3,
    code: "UNIT III",
    title: "Data File Operations, Constructors & Destructors",
    subtitle: "File streams, modes, binary/random access, manager functions, copy constructor & initializer lists.",
    chapters: [
      {
        id: "u3_c1",
        title: "File Streams, Opening Modes, Sequential & Random Access & Binary Files",
        readMin: 18,
        summary: "`ifstream`, `ofstream`, `fstream`, modes, `seekg`/`tellg`, sequential vs random access, and binary class/struct file I/O.",
        notes: [
          "File Stream Hierarchy (`<fstream>`): `ofstream` (output/write only), `ifstream` (input/read only), and `fstream` (both read and write). Files can be opened via constructor (`ifstream fin(\"a.txt\");`) or `open()` method. Always check `if (!fin)` to verify opening succeeded, and call `close()` when finished.",
          "Common File Opening Modes: `ios::in` (read), `ios::out` (write), `ios::app` (append at end — never overwrites existing data), `ios::ate` (position cursor at end upon opening), `ios::trunc` (discard previous contents), `ios::binary` (raw byte mode — disables newline translation).",
          "Sequential vs Random Access: Sequential access reads/writes data linearly from start to end (e.g., `getline()` line by line). Random access jumps directly to any byte offset without reading earlier records — essential for large student/employee databases.",
          "File Position Pointers: Input stream maintains the **get pointer** controlled by `seekg(offset, dir)` and inspected by `tellg()`. Output stream maintains the **put pointer** controlled by `seekp(offset, dir)` and inspected by `tellp()`. Anchor directions: `ios::beg` (start), `ios::cur` (current position), `ios::end` (end of file).",
          "Binary File Operations: `write(reinterpret_cast<char*>(&obj), sizeof(obj))` writes exact raw bytes; `read(reinterpret_cast<char*>(&obj), sizeof(obj))` reads them back. Much faster and more compact than text formatting.",
          "Important Caution with Classes/Structs in Binary Files: NEVER store `std::string` or raw heap pointers inside a struct/class written directly with `write(&obj, sizeof(obj))` — only the pointer address gets saved, not the characters! Use fixed `char name[30];` arrays instead.",
        ],
        codeTitle: "Complete Example: Binary Write, Random Access (`seekg`) & Read",
        codeExample: `#include <iostream>
#include <fstream>
using namespace std;

struct Record {
    int id;
    double score;
};

int main() {
    Record arr[2] = {{101, 88.5}, {102, 95.0}};
    ofstream fout("students.bin", ios::binary | ios::trunc);
    fout.write(reinterpret_cast<char*>(arr), sizeof(arr));
    fout.close();

    // Jump directly to the 2nd record (random access)
    Record r{};
    ifstream fin("students.bin", ios::binary);
    fin.seekg(sizeof(Record), ios::beg);
    cout << "Cursor byte offset: " << fin.tellg() << endl;
    fin.read(reinterpret_cast<char*>(&r), sizeof(r));
    fin.close();

    cout << "Record #2 -> ID: " << r.id << ", Score: " << r.score << endl;
    return 0;
}`,
        codeOutput: `Cursor byte offset: 16
Record #2 -> ID: 102, Score: 95`,
      },
      {
        id: "u3_c2",
        title: "Constructors, Destructors, Copy Constructor & Initializer Lists",
        readMin: 18,
        summary: "Manager functions: default, default-arg, parameterized & copy constructors, deep vs shallow copy, destructors & initializer lists.",
        notes: [
          "Constructors (Manager Functions): Special member functions with the EXACT same name as the class and NO return type (not even `void`). Invoked automatically whenever an object is created. Can be overloaded.",
          "Types of Constructors: (1) Default Constructor `A()` (takes 0 args — compiler supplies one only if you define none), (2) Parameterized Constructor `A(int x)` (initializes with caller values), (3) Constructor with Default Arguments `A(int x = 0, int y = 0)` (acts as both default and parameterized), (4) Copy Constructor `A(const A &other)` (creates a new object as a copy of an existing object).",
          "Why Copy Constructor takes `const ClassName&`: Passing by value (`A(A other)`) would invoke the copy constructor again to copy the parameter, causing infinite recursion!",
          "Shallow Copy vs Deep Copy: Compiler-generated copy constructor performs a **shallow copy** (copies raw pointer addresses bit-by-bit). If the class owns heap memory (`new`), both objects point to the same address — modifying one mutates the other, and both destructors call `delete`, crashing with **double free**. Write a custom **deep copy constructor** that allocates fresh memory and copies the actual values.",
          "Member Initializer Lists (`Sample(int i, int d) : id(i), data(new int(d)) {}`): Initialize data members directly at creation time BEFORE the constructor body `{}` runs. MANDATORY for `const` data members, reference members, and base classes without a default constructor.",
          "Destructor (`~ClassName()`): Automatically cleans up resources (heap memory, open files) when an object leaves scope or is `delete`d. Takes NO parameters, has NO return type, CANNOT be overloaded, and executes in strict reverse (LIFO) order of construction.",
        ],
        codeTitle: "Complete Example: Initializer List, Deep Copy Constructor & LIFO Destructor",
        codeExample: `#include <iostream>
using namespace std;

class Sample {
    const int id; // MUST be initialized via initializer list
    int *data;
public:
    Sample(int i, int d) : id(i), data(new int(d)) {
        cout << "Constructed Sample " << id << endl;
    }
    // Deep Copy Constructor
    Sample(const Sample &other) : id(other.id + 10), data(new int(*other.data)) {
        cout << "Deep Copied into Sample " << id << endl;
    }
    void setData(int d) { *data = d; }
    void show() const { cout << "Sample " << id << " -> " << *data << endl; }
    ~Sample() {
        cout << "Destroyed Sample " << id << endl;
        delete data;
    }
};

int main() {
    Sample a(1, 50);
    Sample b = a;   // invokes deep copy constructor
    b.setData(99);  // does NOT affect 'a'
    a.show();
    b.show();
    return 0;       // b destroyed first, then a (LIFO)
}`,
        codeOutput: `Constructed Sample 1
Deep Copied into Sample 11
Sample 1 -> 50
Sample 11 -> 99
Destroyed Sample 11
Destroyed Sample 1`,
      },
    ],
    codingTasks: [
      { id: "u3_code1", title: "Count Lines, Words & Characters in a File", difficulty: "EASY", statement: "Write a program that reads `notes.txt` using `ifstream` and outputs total lines, words, and characters.", sampleInput: "notes.txt", sampleOutput: "Lines: 3 | Words: 12 | Chars: 68", starterCode: `#include <iostream>\n#include <fstream>\n#include <string>\nusing namespace std;\nint main() { return 0; }`, hint: "Use `getline(fin, line)` for lines and `stringstream` to count words." },
      { id: "u3_code2", title: "Student Binary File Store & Search", difficulty: "MEDIUM", statement: "Save `Student` struct records to `students.bin` in binary mode and search by `rollNo` using `seekg`.", sampleInput: "Search roll=102", sampleOutput: "Found: Ananya (95)", starterCode: `#include <iostream>\n#include <fstream>\nusing namespace std;\nstruct Student { int roll; char name[30]; float marks; };\nint main() { return 0; }`, hint: "Avoid `std::string` inside binary struct records; use fixed `char[]`." },
      { id: "u3_code3", title: "Deep Copy Constructor for Dynamic Array", difficulty: "MEDIUM", statement: "Create an `IntArray` class allocating memory with `new int[n]`. Implement a deep copy constructor and destructor so modifying the copy does not mutate the original.", sampleInput: "arr1=[1,2,3], copy[0]=99", sampleOutput: "orig[0]=1 copy[0]=99", starterCode: `#include <iostream>\nusing namespace std;\nclass IntArray { /* TODO */ };\nint main() { return 0; }`, hint: "Allocate a fresh `new int[size]` inside `IntArray(const IntArray&)` and copy each element." },
      { id: "u3_code4", title: "Const & Reference Member via Initializer List", difficulty: "EASY", statement: "Build a `Config` class holding a `const int maxUsers` and `int &activeRef` initialized strictly via constructor initializer list.", sampleInput: "maxUsers=500, active=120", sampleOutput: "500 120", starterCode: `#include <iostream>\nusing namespace std;\nclass Config { /* TODO */ };\nint main() { return 0; }`, hint: "Const and reference members cannot be assigned inside the `{}` constructor body." },
      { id: "u3_code5", title: "Track Constructor & Destructor Execution Order", difficulty: "EASY", statement: "Create a `Tracker` class that logs its ID when constructed and destroyed inside nested scopes.", sampleInput: "Create T1, inner scope T2, T3", sampleOutput: "Built 1,2,3 | Destroyed 3,2,1", starterCode: `#include <iostream>\nusing namespace std;\nclass Tracker { int id; public: /* TODO */ };\nint main() { return 0; }`, hint: "Stack objects are always destroyed in LIFO (reverse) order." },
    ],
    mcqs: [
      { id: "u3_q1", question: "Which header defines `ifstream`, `ofstream`, and `fstream`?", options: ["<iostream>", "<fstream>", "<file>", "<iomanip>"], correctIndex: 1, explanation: "`<fstream>` contains all C++ file stream classes." },
      { id: "u3_q2", question: "Which file mode appends new data at the end without erasing existing data?", options: ["ios::trunc", "ios::in", "ios::app", "ios::out"], correctIndex: 2, explanation: "`ios::app` forces all writes to occur at the end of the file." },
      { id: "u3_q3", question: "Which function returns the current read pointer position in an input file?", options: ["seekg()", "tellg()", "seekp()", "tellp()"], correctIndex: 1, explanation: "`tellg()` returns the current get-pointer (input) position." },
      { id: "u3_q4", question: "How many destructors can a C++ class have?", options: ["0", "1", "2", "Unlimited"], correctIndex: 1, explanation: "A class can have only one destructor; it cannot be overloaded." },
      { id: "u3_q5", question: "Which parameter signature is required for a copy constructor of `Box`?", options: ["Box(Box b)", "Box(const Box& b)", "Box(Box* b)", "Box()"], correctIndex: 1, explanation: "Passing by value would cause infinite recursion; `const Box&` is standard." },
      { id: "u3_q6", question: "Initializer lists are MANDATORY for initializing:", options: ["Static members", "Public integers", "Const & reference data members", "Pointers"], correctIndex: 2, explanation: "`const` and reference members must be initialized before the constructor body executes." },
      { id: "u3_q7", question: "In what order are local stack objects destroyed?", options: ["Same order created", "Reverse order created (LIFO)", "Alphabetical order", "Random order"], correctIndex: 1, explanation: "Destructors run in LIFO order when leaving scope." },
      { id: "u3_q8", question: "What is the return type of a constructor?", options: ["void", "int", "Object type", "No return type"], correctIndex: 3, explanation: "Constructors have no return type, not even `void`." },
      { id: "u3_q9", question: "What happens with shallow copy when two objects share a `new`-allocated pointer?", options: ["Faster compilation", "Double-free / dangling pointer crash", "Memory doubles safely", "No issue"], correctIndex: 1, explanation: "Both destructors try to `delete` the exact same heap address." },
      { id: "u3_q10", question: "Which mode opens a file for raw byte operations without newline translation?", options: ["ios::text", "ios::raw", "ios::binary", "ios::bytes"], correctIndex: 2, explanation: "`ios::binary` disables text newline conversion." },
    ],
  },
];
