import type { CppUnit } from "./cpp-course-types";

export const CPP_UNITS_4_TO_6: CppUnit[] = [
  // ════════════════════════════════════════════════════════════
  // UNIT IV
  // ════════════════════════════════════════════════════════════
  {
    number: 4,
    code: "UNIT IV",
    title: "Operator Overloading, Type Conversion & Inheritance",
    subtitle: "Unary/binary overloading, type conversions, inheritance types/modes, virtual base class & composition.",
    chapters: [
      {
        id: "u4_c1",
        title: "Operator Overloading (Unary & Binary) and Type Conversions",
        readMin: 18,
        summary: "Unary/binary operator overloading rules, prefix vs postfix, basic-to-class & class-to-basic conversions.",
        notes: [
          "Operator Overloading: Lets user-defined types work with standard C++ operators (`+`, `-`, `==`, `++`, `<<`, `[]`) so code reads naturally (`Complex c = a + b;`). It is a form of compile-time polymorphism.",
          "Rules & Restrictions: You CANNOT invent new operator symbols, CANNOT change operator precedence/associativity/arity, and CANNOT overload these 5 operators: `::` (scope resolution), `.` (member access), `.*` (pointer-to-member), `?:` (ternary), and `sizeof`.",
          "Unary Operator Overloading: Member `Counter& operator++()` takes 0 arguments (prefix `++c`). Member `Counter operator++(int)` takes a dummy `int` parameter to distinguish postfix `c++`, saving and returning the old copy by value.",
          "Binary Operator Overloading: As a member function (`Complex operator+(const Complex &rhs) const`), the left operand is passed implicitly via `this` and the right operand is `rhs`. As a `friend` function (`friend Complex operator+(const Complex &lhs, const Complex &rhs)`), both operands are explicit parameters — required when the left operand is a basic type (e.g., `5 + c`).",
          "Type Conversion — Basic to Class: Handled automatically by a single-argument converting constructor (e.g., `Time(int totalMins)` lets you write `Time t = 135;`). Use `explicit` to prevent unintended implicit conversions.",
          "Type Conversion — Class to Basic: Handled by a conversion operator function (`operator int() const`). It has NO return type written before `operator` and takes NO parameters (e.g., `int mins = t;`).",
        ],
        codeTitle: "Complete Example: Binary `+`, Prefix/Postfix `++`, Basic↔Class Conversion",
        codeExample: `#include <iostream>
using namespace std;

class Complex {
    int r, i;
public:
    Complex(int r = 0, int i = 0) : r(r), i(i) {} // also int -> Complex
    Complex operator+(const Complex &o) const {
        return Complex(r + o.r, i + o.i);
    }
    Complex& operator++() { ++r; return *this; }         // prefix ++c
    Complex operator++(int) { Complex t = *this; r++; return t; } // postfix c++
    operator int() const { return r; }                   // Complex -> int
    void show() const { cout << r << " + " << i << "i" << endl; }
};

int main() {
    Complex a(3, 4), b(2, 5);
    Complex c = a + b;
    cout << "a + b = "; c.show();

    Complex old = c++;
    cout << "Returned by c++: "; old.show();
    cout << "After ++c:       "; (++c).show();

    int realPart = c; // invokes operator int()
    cout << "Converted to int (real part): " << realPart << endl;
    return 0;
}`,
        codeOutput: `a + b = 5 + 9i
Returned by c++: 5 + 9i
After ++c:       7 + 9i
Converted to int (real part): 7`,
      },
      {
        id: "u4_c2",
        title: "Inheritance Types, Modes, Constructor Order, Virtual Base Class & Composition",
        readMin: 18,
        summary: "Simple/multi-level/multiple/hierarchical inheritance, access modes, overriding, diamond ambiguity & aggregation vs composition.",
        notes: [
          "Inheritance Types: (1) Single/Simple (`A -> B`), (2) Multi-level (`A -> B -> C`), (3) Multiple (`A, B -> C`), (4) Hierarchical (`A -> B` and `A -> C`), (5) Hybrid (combination, often forming a Diamond `A -> B, C -> D`).",
          "Modes of Inheritance: `public` preserves base visibility (`public -> public`, `protected -> protected`). `protected` downgrades base `public` to `protected`. `private` (default for `class`) makes both `public` and `protected` base members `private` in the derived class. Base `private` members are NEVER directly accessible in any derived class.",
          "Function Overriding: A derived class redefines a base class member function with the exact same name and signature. Call the hidden base version explicitly with `Base::show();`.",
          "Constructor & Destructor Execution Order: Constructors always execute top-down from **Base to Derived** (`A -> B -> C`). Destructors always execute in exact reverse **Derived to Base** (`~C -> ~B -> ~A`).",
          "Diamond Ambiguity & Virtual Base Class: In `D : public B, public C` where both `B` and `C` inherit `A`, `D` accidentally receives TWO duplicate copies of `A` — accessing `d.x` is ambiguous! Marking both intermediate inheritances `virtual` (`class B : virtual public A`, `class C : virtual public A`) ensures only ONE shared copy of `A` exists in `D`.",
          "Aggregation vs Composition ('has-a' relationships): **Aggregation** is a weak relationship where the contained object can outlive the container (e.g., Department holds pointers to Teachers). **Composition** is strong ownership where the contained object is a member value created and destroyed with the owner (e.g., Car owns Engine).",
        ],
        codeTitle: "Complete Example: Virtual Base Class & Constructor/Destructor Order",
        codeExample: `#include <iostream>
using namespace std;

class Person {
public:
    string name;
    Person(string n = "Unknown") : name(n) { cout << "1. Person()\n"; }
    virtual ~Person() { cout << "4. ~Person()\n"; }
};

class Student : virtual public Person {
public:
    Student() { cout << "2. Student()\n"; }
    ~Student() { cout << "3. ~Student()\n"; }
};

class Employee : virtual public Person {
public:
    Employee() { cout << "2b. Employee()\n"; }
    ~Employee() { cout << "2c. ~Employee()\n"; }
};

class Intern : public Student, public Employee {
public:
    Intern(string n) : Person(n) { cout << "3. Intern()\n"; }
    ~Intern() { cout << "1. ~Intern()\n"; }
};

int main() {
    Intern i("Aarav");
    cout << "Unambiguous name: " << i.name << endl;
    return 0;
}`,
        codeOutput: `1. Person()
2. Student()
2b. Employee()
3. Intern()
Unambiguous name: Aarav
1. ~Intern()
2c. ~Employee()
3. ~Student()
4. ~Person()`,
      },
    ],
    codingTasks: [
      { id: "u4_code1", title: "Overload `+` and `==` for Complex Numbers", difficulty: "EASY", statement: "Create a `Complex` class and overload binary `+` and `==` operators.", sampleInput: "(3+4i) + (1+2i)", sampleOutput: "4 + 6i | Equal: false", starterCode: `#include <iostream>\nusing namespace std;\nclass Complex { /* TODO */ };\nint main() { return 0; }`, hint: "Return a new `Complex` from `operator+` and `bool` from `operator==`." },
      { id: "u4_code2", title: "Prefix & Postfix `++` Overloading", difficulty: "EASY", statement: "Implement both prefix `++c` and postfix `c++` on a `Counter` class.", sampleInput: "c = 5; print c++, then ++c", sampleOutput: "5\n7", starterCode: `#include <iostream>\nusing namespace std;\nclass Counter { /* TODO */ };\nint main() { return 0; }`, hint: "Postfix takes a dummy `int` parameter and returns the old copy by value." },
      { id: "u4_code3", title: "Class-to-Basic Time Conversion", difficulty: "MEDIUM", statement: "Convert a `Time(hours, mins)` object to total minutes `int` using `operator int() const`, and construct `Time` from integer minutes.", sampleInput: "135 mins", sampleOutput: "2h 15m -> 135 mins", starterCode: `#include <iostream>\nusing namespace std;\nclass Time { /* TODO */ };\nint main() { return 0; }`, hint: "Constructor `Time(int totalMins)` handles basic-to-class conversion." },
      { id: "u4_code4", title: "Diamond Problem with Virtual Base Class", difficulty: "MEDIUM", statement: "Build `Person` → `Student` & `Employee` → `Intern` using `virtual public Person` to avoid duplicate `name` ambiguity.", sampleInput: "Intern Aarav", sampleOutput: "Intern: Aarav", starterCode: `#include <iostream>\nusing namespace std;\nclass Person { /* TODO */ };\nint main() { return 0; }`, hint: "Add `virtual` on both intermediate inheritances." },
      { id: "u4_code5", title: "Multi-level Constructor Execution Order", difficulty: "EASY", statement: "Create `A -> B -> C` printing messages in constructors and destructors to prove execution order.", sampleInput: "Create C obj", sampleOutput: "A B C ~C ~B ~A", starterCode: `#include <iostream>\nusing namespace std;\nclass A {};\nint main() { return 0; }`, hint: "Base constructs first and destructs last." },
    ],
    mcqs: [
      { id: "u4_q1", question: "Which operator CANNOT be overloaded in C++?", options: ["+", "==", "::", "[]"], correctIndex: 2, explanation: "Scope resolution (`::`), `.`, `.*`, `?:`, and `sizeof` cannot be overloaded." },
      { id: "u4_q2", question: "How does C++ distinguish postfix `++` from prefix `++`?", options: ["Return type", "Dummy `int` parameter", "`const` keyword", "`static` keyword"], correctIndex: 1, explanation: "Postfix uses `operator++(int)`." },
      { id: "u4_q3", question: "Which feature resolves the Diamond Inheritance ambiguity?", options: ["Inline function", "Virtual base class", "Static member", "Manipulator"], correctIndex: 1, explanation: "`virtual` inheritance ensures only a single shared base subobject exists." },
      { id: "u4_q4", question: "When `C` inherits `B` which inherits `A`, which constructor runs FIRST?", options: ["C", "B", "A", "Random"], correctIndex: 2, explanation: "Always base-to-derived: A → B → C." },
      { id: "u4_q5", question: "In `private` inheritance, public members of the base class become:", options: ["public", "protected", "private", "static"], correctIndex: 2, explanation: "Private inheritance makes both public and protected base members private in the derived class." },
      { id: "u4_q6", question: "Basic-to-class type conversion is achieved via:", options: ["Destructor", "Single-argument constructor", "Friend class", "Virtual function"], correctIndex: 1, explanation: "A converting constructor accepting a basic type converts it to the class type." },
      { id: "u4_q7", question: "Class-to-basic conversion is written using:", options: ["operator type() const", "void convert()", "friend type()", "static cast()"], correctIndex: 0, explanation: "Conversion operator syntax has no explicit return type before `operator`." },
      { id: "u4_q8", question: "Strong 'has-a' ownership where part dies with whole is called:", options: ["Aggregation", "Composition", "Overloading", "Polymorphism"], correctIndex: 1, explanation: "Composition ties the child object's lifetime to the parent." },
      { id: "u4_q9", question: "Are private members of a base class directly accessible in a publicly derived class?", options: ["Yes", "No", "Only if virtual", "Only in constructors"], correctIndex: 1, explanation: "Derived classes can only directly access `public` and `protected` members." },
      { id: "u4_q10", question: "What is the destructor order for `A -> B -> C`?", options: ["~A ~B ~C", "~C ~B ~A", "~B ~A ~C", "Unspecified"], correctIndex: 1, explanation: "Destructors always execute in exact reverse order of constructors." },
    ],
  },

  // ════════════════════════════════════════════════════════════
  // UNIT V
  // ════════════════════════════════════════════════════════════
  {
    number: 5,
    code: "UNIT V",
    title: "Dynamic Memory Management & Polymorphism",
    subtitle: "`new`/`delete`, virtual destructors, early vs late binding, abstract classes, pure virtual & memory leaks.",
    chapters: [
      {
        id: "u5_c1",
        title: "Dynamic Memory Management (`new`/`delete`), Leaks & Self-Referential Classes",
        readMin: 16,
        summary: "Heap allocation with `new`/`delete`, dynamic constructors, allocation failures, memory leaks & self-referential nodes.",
        notes: [
          "Stack vs Heap Memory: Stack memory is allocated automatically for local variables and freed on scope exit (fast, fixed size). Heap (free store) memory is allocated manually at runtime using `new` and remains alive until freed with `delete`.",
          "`new` / `delete` vs `malloc` / `free`: `new` is a type-safe C++ operator that allocates memory AND calls the object's constructor. `delete` calls the destructor AND frees memory. Always pair `new` with `delete`, and `new[]` with `delete[]` — mismatching them causes undefined behavior!",
          "Allocation Failure Handling: Standard `new` throws `std::bad_alloc` if the system runs out of memory. Alternatively, `int *p = new(std::nothrow) int[n];` suppresses the exception and returns `nullptr` on failure.",
          "Memory Leak: Happens whenever dynamically allocated memory is no longer reachable by any pointer before `delete` is called (e.g., overwriting `p = new int(5);` or returning early before `delete p;`). Over time, leaks exhaust RAM.",
          "Dynamic Constructor: A constructor that allocates heap memory using `new` so each object can reserve exactly the amount of memory it needs at runtime (e.g., dynamic array or C-string buffer).",
          "Self-Referential Class: A class that contains a pointer to an object of its own type (`Node *next;`). Note: it CANNOT contain a non-pointer object of itself (that would require infinite size!). Self-referential classes form Linked Lists, Stacks, Queues, Trees, and Graphs.",
        ],
        codeTitle: "Complete Example: Dynamic Allocation, Self-Referential Node & Clean Free",
        codeExample: `#include <iostream>
#include <new>
using namespace std;

class Node {
public:
    int data;
    Node *next; // self-referential pointer
    Node(int d) : data(d), next(nullptr) {}
};

int main() {
    Node *head = new Node(10);
    head->next = new Node(20);
    head->next->next = new Node(30);

    // Traverse list
    for (Node *cur = head; cur != nullptr; cur = cur->next) {
        cout << cur->data << (cur->next ? " -> " : "\n");
    }

    // Safely free every node to prevent memory leak
    Node *cur = head;
    while (cur != nullptr) {
        Node *nxt = cur->next;
        delete cur;
        cur = nxt;
    }

    // Allocation failure check example
    int *big = new(nothrow) int[5];
    if (big != nullptr) {
        cout << "Dynamic array allocated cleanly." << endl;
        delete[] big;
    }
    return 0;
}`,
        codeOutput: `10 -> 20 -> 30
Dynamic array allocated cleanly.`,
      },
      {
        id: "u5_c2",
        title: "Polymorphism, Virtual Functions, Abstract Classes & Virtual Destructors",
        readMin: 18,
        summary: "Early vs late binding, `vtable`/`vptr`, pure virtual functions, abstract vs concrete classes & virtual destructors.",
        notes: [
          "Compile-Time Polymorphism (Early / Static Binding): Function call target is resolved by the compiler before the program runs — includes Function Overloading, Operator Overloading, and Templates. Zero runtime overhead.",
          "Runtime Polymorphism (Late / Dynamic Binding): Function call target is resolved at runtime based on the ACTUAL object type pointed to by a Base class pointer or reference (`Base *b = new Derived(); b->draw();`). Achieved using the `virtual` keyword.",
          "How Virtual Functions Work (`vtable` & `vptr`): Every class with at least one `virtual` function has a hidden lookup table (`vtable`) of function pointers. Each object carries a hidden pointer (`vptr`) pointing to its class's `vtable`. Calling `b->show()` jumps through `b->vptr` at runtime.",
          "Pure Virtual Function (`virtual double area() const = 0;`): Declares an interface contract with NO implementation in the base class.",
          "Abstract vs Concrete Class: Any class with at least one pure virtual function is **Abstract** — you CANNOT create objects of it directly (only pointers/references to it). A derived class that overrides ALL inherited pure virtual functions becomes **Concrete** and can be instantiated. If a derived class skips even one pure virtual function, it stays abstract too.",
          "Virtual Destructor (`virtual ~Base() {}`): Mandatory whenever a class has virtual functions and may be deleted through a base pointer (`delete basePtr;`). Without `virtual`, ONLY `~Base()` runs and `~Derived()` is skipped — leaking derived resources!",
        ],
        codeTitle: "Complete Example: Abstract Class, Pure Virtual, `override` & Virtual Destructor",
        codeExample: `#include <iostream>
using namespace std;

class Shape {
public:
    virtual double area() const = 0; // pure virtual -> Shape is abstract
    virtual ~Shape() { cout << "~Shape()\n"; }
};

class Circle : public Shape {
    double r;
public:
    Circle(double radius) : r(radius) {}
    double area() const override { return 3.14159 * r * r; }
    ~Circle() override { cout << "~Circle()\n"; }
};

class Rectangle : public Shape {
    double w, h;
public:
    Rectangle(double width, double height) : w(width), h(height) {}
    double area() const override { return w * h; }
    ~Rectangle() override { cout << "~Rectangle()\n"; }
};

int main() {
    Shape *shapes[2] = { new Circle(5.0), new Rectangle(4.0, 6.0) };
    for (int i = 0; i < 2; i++) {
        cout << "Area = " << shapes[i]->area() << endl;
        delete shapes[i]; // safely calls Derived destructor THEN ~Shape()
    }
    return 0;
}`,
        codeOutput: `Area = 78.5397
~Circle()
~Shape()
Area = 24
~Rectangle()
~Shape()`,
      },
    ],
    codingTasks: [
      { id: "u5_code1", title: "Runtime Polymorphism with `Shape*` Array", difficulty: "EASY", statement: "Create abstract `Shape` with pure virtual `area()`, derive `Circle` and `Rectangle`, and print areas through a `Shape*[]` array.", sampleInput: "Circle(3), Rect(4,5)", sampleOutput: "28.27\n20.00", starterCode: `#include <iostream>\nusing namespace std;\nclass Shape { public: virtual double area() const = 0; virtual ~Shape() {} };\nint main() { return 0; }`, hint: "Use `override` on derived methods and `delete` every allocated shape." },
      { id: "u5_code2", title: "Dynamic Constructor String Wrapper", difficulty: "MEDIUM", statement: "Create a `MyString` class whose constructor allocates `new char[len+1]` dynamically and destructor frees it with `delete[]`.", sampleInput: "CodeSoch", sampleOutput: "CodeSoch (len=8)", starterCode: `#include <iostream>\n#include <cstring>\nusing namespace std;\nclass MyString { /* TODO */ };\nint main() { return 0; }`, hint: "Always pair `new char[]` with `delete[]`." },
      { id: "u5_code3", title: "Self-Referential Linked List Traversal", difficulty: "EASY", statement: "Build a 3-node singly linked list using a self-referential `Node` class, print elements, and delete all nodes cleanly.", sampleInput: "10 20 30", sampleOutput: "10 -> 20 -> 30", starterCode: `#include <iostream>\nusing namespace std;\nclass Node { public: int data; Node *next; };\nint main() { return 0; }`, hint: "Store `Node *next = cur->next;` before calling `delete cur;`." },
      { id: "u5_code4", title: "Prove Virtual Destructor Prevents Leak", difficulty: "EASY", statement: "Create `Base` and `Derived` logging destructor calls. Delete a `Derived` object through a `Base*` pointer.", sampleInput: "delete basePtr;", sampleOutput: "~Derived called\n~Base called", starterCode: `#include <iostream>\nusing namespace std;\nclass Base { public: virtual ~Base() {} };\nint main() { return 0; }`, hint: "Remove `virtual` temporarily to see `~Derived()` gets skipped!" },
      { id: "u5_code5", title: "Safe `new(nothrow)` Allocation Handler", difficulty: "MEDIUM", statement: "Demonstrate handling dynamic allocation failure gracefully using `std::bad_alloc` catch block.", sampleInput: "Allocate array size n", sampleOutput: "Allocated cleanly or caught bad_alloc", starterCode: `#include <iostream>\n#include <new>\nusing namespace std;\nint main() { return 0; }`, hint: "Wrap `new int[n]` inside `try { ... } catch (const bad_alloc& e)`." },
    ],
    mcqs: [
      { id: "u5_q1", question: "Which operator frees an array allocated with `new int[10]`?", options: ["free()", "delete ptr", "delete[] ptr", "remove ptr"], correctIndex: 2, explanation: "Always match `new[]` with `delete[]`." },
      { id: "u5_q2", question: "What exception does standard `new` throw when allocation fails?", options: ["std::null_error", "std::bad_alloc", "std::out_of_range", "std::overflow"], correctIndex: 1, explanation: "`std::bad_alloc` is thrown on heap exhaustion." },
      { id: "u5_q3", question: "Runtime polymorphism in C++ uses:", options: ["Early binding", "Static binding", "Late (dynamic) binding via `virtual`", "Macros"], correctIndex: 2, explanation: "`virtual` functions use a vtable for runtime dispatch." },
      { id: "u5_q4", question: "A class containing at least one pure virtual function (`= 0`) is called:", options: ["Concrete class", "Abstract class", "Final class", "Friend class"], correctIndex: 1, explanation: "Abstract classes cannot be instantiated directly." },
      { id: "u5_q5", question: "Why should a polymorphic base class declare a `virtual` destructor?", options: ["Faster compilation", "To ensure Derived destructor runs when deleted via Base*", "To allow overloading", "To prevent inheritance"], correctIndex: 1, explanation: "Without a virtual destructor, deleting through a base pointer causes undefined behavior and leaks." },
      { id: "u5_q6", question: "Which class contains a pointer to an instance of itself?", options: ["Abstract class", "Self-referential class", "Static class", "Union"], correctIndex: 1, explanation: "Linked list/tree nodes are classic self-referential classes." },
      { id: "u5_q7", question: "Which is an example of compile-time polymorphism?", options: ["Virtual functions", "Function overloading", "Dynamic cast", "Pure virtual functions"], correctIndex: 1, explanation: "Overloading is resolved completely at compile time." },
      { id: "u5_q8", question: "A memory leak happens when:", options: ["A stack variable exits scope", "Heap memory is allocated with `new` and never deleted", "A variable is unused", "A pointer is set to nullptr before new"], correctIndex: 1, explanation: "Unfreed heap allocations stay occupied until the program terminates." },
      { id: "u5_q9", question: "What happens if a derived class does NOT override an inherited pure virtual function?", options: ["It compiles as concrete", "It also remains abstract", "It becomes a friend class", "Compiler auto-generates body"], correctIndex: 1, explanation: "Any class with unimplemented pure virtual functions stays abstract." },
      { id: "u5_q10", question: "`new(std::nothrow)` returns what value on failure?", options: ["0xFFFF", "-1", "nullptr", "Throws bad_alloc"], correctIndex: 2, explanation: "`nothrow` suppresses the exception and returns `nullptr`." },
    ],
  },

  // ════════════════════════════════════════════════════════════
  // UNIT VI
  // ════════════════════════════════════════════════════════════
  {
    number: 6,
    code: "UNIT VI",
    title: "Exception Handling, Templates & Standard Template Library (STL)",
    subtitle: "`try`/`catch`/`throw`, rethrowing, function/class templates, inheritance with templates, `vector` & `list`.",
    chapters: [
      {
        id: "u6_c1",
        title: "Exception Handling Mechanism & Rethrowing",
        readMin: 15,
        summary: "`try`, `throw`, `catch`, multiple/catch-all handlers, stack unwinding, and rethrowing exceptions cleanly.",
        notes: [
          "Why Exception Handling? Separates normal business logic from runtime error handling (division by zero, invalid index, file not found, out-of-memory) without cluttering every function with magic `-1` return codes.",
          "Three Keywords: `try { ... }` wraps risky code; `throw value;` signals an error and immediately transfers control out of the block; `catch (Type e) { ... }` intercepts and handles matching exceptions.",
          "Multiple Catch Blocks & `catch(...)`: Handlers are matched strictly top-to-bottom. Always place specific exception types (`const invalid_argument&`, `const runtime_error&`) FIRST, and the catch-all ellipsis handler `catch(...)` LAST (otherwise specific blocks become unreachable!).",
          "Catch by Const Reference: Always catch standard exceptions by `const runtime_error &e` instead of by value to avoid unnecessary copying and object slicing.",
          "Rethrowing an Exception (`throw;`): Inside a `catch` block, a bare `throw;` (with NO operand!) rethrows the EXACT current exception preserving its original dynamic type and message to an outer caller. Useful for logging an error locally before propagating it up.",
          "Uncaught Exceptions: If an exception is thrown and no matching `catch` block exists anywhere up the call stack, C++ invokes `std::terminate()` and aborts the program.",
        ],
        codeTitle: "Complete Example: Multiple Catches & Safe Rethrowing",
        codeExample: `#include <iostream>
#include <stdexcept>
using namespace std;

double divide(double a, double b) {
    try {
        if (b == 0) throw runtime_error("Division by zero!");
        if (a < 0)  throw invalid_argument("Negative numerator not allowed.");
        return a / b;
    } catch (const runtime_error &) {
        cout << "[LOG] Caught inside divide(), rethrowing..." << endl;
        throw; // bare throw preserves exact original exception
    }
}

int main() {
    try {
        cout << divide(10, 0) << endl;
    } catch (const invalid_argument &e) {
        cout << "Invalid Argument: " << e.what() << endl;
    } catch (const runtime_error &e) {
        cout << "Caught in main: " << e.what() << endl;
    } catch (...) {
        cout << "Unknown exception caught." << endl;
    }
    return 0;
}`,
        codeOutput: `[LOG] Caught inside divide(), rethrowing...
Caught in main: Division by zero!`,
      },
      {
        id: "u6_c2",
        title: "Function Templates, Class Templates & Template Inheritance",
        readMin: 16,
        summary: "Generic programming with `template <typename T>`, class templates, and inheriting from templated base classes.",
        notes: [
          "Generic Programming with Templates: Write type-independent logic ONCE, and the compiler generates strongly typed versions on demand (compile-time instantiation) — zero runtime overhead and full type safety.",
          "Function Template (`template <typename T>`): Works with any type supporting the required operations (e.g., `>` or `=`). You can call `myMax(3, 7)` (type deduced automatically) or `myMax<double>(3.5, 7.2)`. Multiple type parameters are allowed (`template <typename T, typename U>`).",
          "Class Template (`template <class T> class Box`): Lets you build reusable containers (`Stack<int>`, `Stack<string>`, `Pair<string, double>`). Note: `typename` and `class` are interchangeable inside `template <...>`.",
          "Class Template with Inheritance: Two common patterns: (1) Derive a concrete class from a specialized template (`class IntBox : public Box<int>`), or (2) Derive a new class template from a base class template (`template <typename T> class PrintBox : public Box<T>`). Inside derived templates, access inherited members using `this->value` or `Box<T>::value` (two-phase name lookup rule!).",
        ],
        codeTitle: "Complete Example: Function Template & Derived Class Template",
        codeExample: `#include <iostream>
#include <string>
using namespace std;

template <typename T>
T myMax(T a, T b) {
    return (a > b) ? a : b;
}

template <typename T>
class Box {
protected:
    T value;
public:
    Box(T v) : value(v) {}
    T get() const { return value; }
};

template <typename T>
class PrintBox : public Box<T> {
public:
    PrintBox(T v) : Box<T>(v) {}
    void show() const {
        cout << "Box holds: " << this->value << endl;
    }
};

int main() {
    cout << "Max int: " << myMax(12, 25) << endl;
    cout << "Max dbl: " << myMax(3.4, 1.9) << endl;

    PrintBox<int> b1(42);
    PrintBox<string> b2("CodeSoch");
    b1.show();
    b2.show();
    return 0;
}`,
        codeOutput: `Max int: 25
Max dbl: 3.4
Box holds: 42
Box holds: CodeSoch`,
      },
      {
        id: "u6_c3",
        title: "STL Architecture: Containers (`vector` & `list`), Iterators & Algorithms",
        readMin: 16,
        summary: "How STL connects containers, algorithms & iterators, plus `std::vector` vs `std::list` operations and complexity.",
        notes: [
          "Three Pillars of STL (Standard Template Library): (1) **Containers** — data structures that store collections (`vector`, `list`, `deque`, `map`, `set`); (2) **Algorithms** — generic operations in `<algorithm>` (`sort`, `find`, `reverse`, `binary_search`, `count`); (3) **Iterators** — generalized pointers (`begin()`, `end()`) that connect containers to algorithms uniformly.",
          "`std::vector<T>` (`<vector>`): Dynamic contiguous array that grows automatically (typically 2× capacity). Provides **O(1)** random access (`v[i]`, `v.at(i)`), amortized **O(1)** `push_back()`/`pop_back()`, and **O(n)** middle insert/erase. Best default sequence container for cache locality and speed!",
          "`std::list<T>` (`<list>`): Doubly linked list where each element lives in a separate heap node with `prev` and `next` pointers. Provides **O(1)** `push_front()`, `push_back()`, `pop_front()`, `pop_back()`, and insert/erase at a known iterator — but **NO random access (`[]` is unsupported)** and higher memory overhead per element.",
          "Vector vs List Summary: Choose `vector` when you iterate often, sort with `std::sort`, or need `v[i]` access. Choose `list` when you frequently insert/delete in the middle or at the front using iterators without shifting elements.",
        ],
        codeTitle: "Complete Example: `std::vector`, `std::list`, Iterators & `std::sort`",
        codeExample: `#include <iostream>
#include <vector>
#include <list>
#include <algorithm>
#include <string>
using namespace std;

int main() {
    vector<int> v = {40, 10, 30, 20};
    v.push_back(5);
    sort(v.begin(), v.end()); // requires random-access iterator

    cout << "Sorted vector: ";
    for (auto it = v.begin(); it != v.end(); ++it) {
        cout << *it << " ";
    }
    cout << endl;

    list<string> lst = {"OS", "Networks"};
    lst.push_front("DSA");           // O(1)
    lst.push_back("System Design");  // O(1)
    lst.remove("OS");

    cout << "Doubly linked list: ";
    for (const auto &topic : lst) {
        cout << topic << " | ";
    }
    cout << endl;
    return 0;
}`,
        codeOutput: `Sorted vector: 5 10 20 30 40 
Doubly linked list: DSA | Networks | System Design | `,
      },
    ],
    codingTasks: [
      { id: "u6_code1", title: "Safe Calculator with Exception Rethrowing", difficulty: "EASY", statement: "Write `divide(a, b)` throwing `runtime_error` on zero denominator, log inside inner `catch`, rethrow with `throw;`, and catch in `main()`.", sampleInput: "10 0", sampleOutput: "Logged error -> Caught: Division by zero", starterCode: `#include <iostream>\n#include <stdexcept>\nusing namespace std;\nint main() { return 0; }`, hint: "Use bare `throw;` (not `throw e;`) to avoid slicing." },
      { id: "u6_code2", title: "Generic `mySwap` & `findMax` Function Templates", difficulty: "EASY", statement: "Implement template functions `mySwap(T&, T&)` and `findMax(T[], int)` and test with `int` and `double`.", sampleInput: "3, 9, 2, 7", sampleOutput: "Max = 9", starterCode: `#include <iostream>\nusing namespace std;\ntemplate <typename T>\nvoid mySwap(T &a, T &b) {}\nint main() { return 0; }`, hint: "Pass array size alongside `T arr[]`." },
      { id: "u6_code3", title: "Generic `Stack<T>` Class Template", difficulty: "MEDIUM", statement: "Build a class template `Stack<T>` supporting `push()`, `pop()`, `top()`, and `empty()` using an internal `std::vector<T>`.", sampleInput: "push 10, push 20, pop", sampleOutput: "Top: 20 -> 10", starterCode: `#include <iostream>\n#include <vector>\nusing namespace std;\ntemplate <typename T>\nclass Stack { /* TODO */ };\nint main() { return 0; }`, hint: "Throw `std::out_of_range` if `pop()` or `top()` is called on an empty stack." },
      { id: "u6_code4", title: "STL `vector` Sort & Deduplicate", difficulty: "EASY", statement: "Read `n` integers into a `std::vector<int>`, sort them with `std::sort`, and remove duplicates using `std::unique` + `erase`.", sampleInput: "6\n3 1 2 3 2 1", sampleOutput: "1 2 3", starterCode: `#include <iostream>\n#include <vector>\n#include <algorithm>\nusing namespace std;\nint main() { return 0; }`, hint: "`v.erase(unique(v.begin(), v.end()), v.end());`." },
      { id: "u6_code5", title: "Task Queue with STL `std::list`", difficulty: "MEDIUM", statement: "Use `std::list<string>` to support urgent tasks (`push_front`), regular tasks (`push_back`), and removing the first task (`pop_front`).", sampleInput: "add B, urgent A, add C", sampleOutput: "A -> B -> C", starterCode: `#include <iostream>\n#include <list>\n#include <string>\nusing namespace std;\nint main() { return 0; }`, hint: "`std::list` supports O(1) insert/remove at both ends." },
    ],
    mcqs: [
      { id: "u6_q1", question: "Which catch block catches ANY exception type?", options: ["catch(all)", "catch(...)", "catch(*)", "catch(Exception)"], correctIndex: 1, explanation: "Ellipsis `catch(...)` acts as the catch-all handler." },
      { id: "u6_q2", question: "How do you rethrow the currently caught exception preserving its exact type?", options: ["rethrow;", "throw e;", "throw;", "return e;"], correctIndex: 2, explanation: "A bare `throw;` rethrows the original exception without slicing." },
      { id: "u6_q3", question: "Where should `catch(...)` be placed relative to specific catch blocks?", options: ["First", "In the middle", "Last", "Outside try"], correctIndex: 2, explanation: "Placing `catch(...)` first prevents specific handlers below it from ever running." },
      { id: "u6_q4", question: "Which keyword declares a generic template parameter?", options: ["generic", "typename / class", "auto", "var"], correctIndex: 1, explanation: "Both `typename` and `class` are valid inside `template <...>`." },
      { id: "u6_q5", question: "Which STL container guarantees O(1) random access via `[]`?", options: ["std::list", "std::forward_list", "std::vector", "std::queue"], correctIndex: 2, explanation: "`std::vector` stores elements contiguously in memory." },
      { id: "u6_q6", question: "Which STL container is internally implemented as a doubly linked list?", options: ["std::vector", "std::array", "std::list", "std::stack"], correctIndex: 2, explanation: "`std::list` is a doubly linked list supporting O(1) `push_front`/`push_back`." },
      { id: "u6_q7", question: "Which header contains `std::sort` and `std::find`?", options: ["<vector>", "<algorithm>", "<iterator>", "<list>"], correctIndex: 1, explanation: "STL generic algorithms live in `<algorithm>`." },
      { id: "u6_q8", question: "What are the three core components of C++ STL?", options: ["Classes, Objects, Methods", "Containers, Algorithms, Iterators", "Stack, Heap, Queue", "Headers, Macros, Types"], correctIndex: 1, explanation: "STL decouples Containers and Algorithms via Iterators." },
      { id: "u6_q9", question: "Can a derived class inherit from a base class template?", options: ["Yes", "No", "Only for `int`", "Only privately"], correctIndex: 0, explanation: "Yes — either specializing the base (`Box<int>`) or propagating the template parameter (`Box<T>`)." },
      { id: "u6_q10", question: "What happens if an exception is thrown and never caught anywhere?", options: ["Program continues silently", "std::terminate() aborts the program", "Returns 0", "Retries try block"], correctIndex: 1, explanation: "Uncaught exceptions invoke `std::terminate()`." },
    ],
  },
];
