import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'

const TOPIC_CONTENT = {
  'sequence-selection-repetition': {
    moduleName: 'Problem Solving',
    topicName: 'Sequence, Selection, Repetition',
    description:
      'Algorithms are step by step instructions to solve a problem. Every algorithm has three building blocks - Sequence (steps in order), Selection (choosing a path) and Repetition (repeating steps).',
    keyPoint:
      'Order of steps matters! Changing the sequence changes the result.',
    codeExample: `step1: Get two numbers
step2: Add them together
step3: Print the result`,
    gameRoute: '/game/fix-the-flow',
  },
  'expressions-logic': {
    moduleName: 'Problem Solving',
    topicName: 'Expressions & Logic',
    description:
      'Expressions combine values and operators to produce a result. Logic helps computers make decisions by evaluating conditions as True or False. Understanding how expressions work is key to predicting program output.',
    keyPoint:
      'The + operator adds numbers together. x + y with x=5 and y=3 gives 8, not 53 or 35.',
    codeExample: `x = 5
y = 3
print(x + y)`,
    gameRoute: '/game/predict-the-output',
  },
  'selection-conditions': {
    moduleName: 'Problem Solving',
    topicName: 'Selection & Conditions',
    description:
      'Selection lets a program choose different paths using if/else statements. The computer checks a condition and runs only the block that matches — either the if branch or the else branch.',
    keyPoint:
      'Only one path runs! If the condition is False, the else block executes instead.',
    codeExample: `age = 15
if age > 18:
    print("Adult")
else:
    print("Minor")`,
    gameRoute: '/game/which-path',
  },
  'variables-data-organization': {
    moduleName: 'Problem Solving',
    topicName: 'Variables & Data Organization',
    description:
      'Variables are named containers that store data. Each variable has a data type — such as String, Integer, Float, or Boolean — that tells the computer what kind of value it holds and how to use it.',
    keyPoint:
      'Match the value to its type: text in quotes is a String, whole numbers are Integers, decimals are Floats, and True/False are Booleans.',
    codeExample: `name = "Alex"        # String
age = 15             # Integer
price = 9.99         # Float
is_student = True    # Boolean`,
    gameRoute: '/game/name-that-variable',
  },
  'python-syntax': {
    moduleName: 'Python Basics',
    topicName: 'Python Syntax',
    description:
      'Python syntax defines the rules for writing valid code. Every function definition must end with a colon, and indentation shows which lines belong together. A small syntax error can prevent your entire program from running.',
    keyPoint:
      'Function definitions always need a colon at the end: def name(): — missing it causes a SyntaxError.',
    codeExample: `def add(a, b):
    return a + b`,
    gameRoute: '/game/debug-or-die',
  },
  'variables-data-types': {
    moduleName: 'Python Basics',
    topicName: 'Variables & Data Types',
    description:
      'Python automatically assigns a type to every value. Strings hold text, integers hold whole numbers, floats hold decimals, and booleans hold True or False. Knowing types helps you avoid bugs.',
    keyPoint:
      'Quotes mean String, whole numbers are Integers, decimals are Floats, and True/False are Booleans.',
    codeExample: `"Hello"   → String
42        → Integer
3.14      → Float
True      → Boolean`,
    gameRoute: '/game/type-sorting',
  },
  functions: {
    moduleName: 'Python Basics',
    topicName: 'Functions',
    description:
      'Functions are reusable blocks of code that perform a task. They start with def, take parameters in parentheses, run indented code, and optionally return a value with return.',
    keyPoint:
      'Order matters: define the function first, compute inside it, then return the result.',
    codeExample: `def calculate(a, b):
    result = a + b
    return result`,
    gameRoute: '/game/function-builder',
  },
  loops: {
    moduleName: 'Python Basics',
    topicName: 'Loops',
    description:
      'Loops repeat code multiple times. A for loop runs once for each item in a sequence. range(4) produces 0, 1, 2, 3 — so the loop body runs 4 times with i taking each value.',
    keyPoint:
      'Trace i step by step: when i=0 print 0*2=0, when i=1 print 2, and so on.',
    codeExample: `for i in range(4):
    print(i * 2)`,
    gameRoute: '/game/loop-tracer',
  },
  recursion: {
    moduleName: 'Python Basics',
    topicName: 'Recursion',
    description:
      'Recursion is when a function calls itself. Each call works on a smaller problem until a base case stops it. countdown(3) prints 3, then calls countdown(2), which prints 2, then countdown(1) prints 1, then countdown(0) stops.',
    keyPoint:
      'Recursion unwinds from the biggest call down: countdown(3) prints 3, 2, 1 in that order.',
    codeExample: `def countdown(n):
    if n == 0:
        return
    print(n)
    countdown(n-1)`,
    gameRoute: '/game/recursion-unravel',
  },
  oop: {
    moduleName: 'Advanced Concepts',
    topicName: 'OOP',
    description:
      'Object-Oriented Programming (OOP) organizes code into classes and objects. A class is a blueprint, and an object is an instance of that class. The __init__ method initializes object attributes, and self refers to the current instance.',
    keyPoint:
      'Classes start with the class keyword, __init__ initializes attributes, and self always refers to the current object.',
    codeExample: `class Student:
  def __init__(self, name, age):
    self.name = name`,
    gameRoute: '/game/build-the-class',
  },
  'errors-debugging': {
    moduleName: 'Advanced Concepts',
    topicName: 'Errors & Debugging',
    description:
      'Errors are problems that prevent code from running correctly. NameError occurs when a variable is not defined, TypeError happens with incorrect operations between types, and IndentationError arises from inconsistent spacing in Python.',
    keyPoint:
      'Learn to recognize error types: undefined variables cause NameError, type mismatches cause TypeError, and wrong indentation causes IndentationError.',
    codeExample: `print(undefined_variable)  # NameError
x = "5" + 3              # TypeError
if True:\nprint("Hello")   # IndentationError`,
    gameRoute: '/game/error-hunter',
  },
  'file-handling': {
    moduleName: 'Advanced Concepts',
    topicName: 'File Handling',
    description:
      'File handling allows reading from and writing to files. Use open() with a mode like "r" for reading. The with statement ensures files are properly closed. Methods like strip() remove whitespace from strings.',
    keyPoint:
      'Use "r" mode to read files, and strip() to clean up whitespace from lines you read.',
    codeExample: `with open("data.txt", "r") as f:
    print(line.strip())`,
    gameRoute: '/game/real-world-mission',
  },
  'python-packages': {
    moduleName: 'Advanced Concepts',
    topicName: 'Python Packages',
    description:
      'Python packages are collections of modules that provide pre-built functionality. numpy handles numerical operations, pandas is for data analysis, matplotlib creates plots and charts, and requests makes web requests.',
    keyPoint:
      'Match packages to their purpose: numpy for numbers, pandas for data analysis, matplotlib for plotting, requests for web requests.',
    codeExample: `import numpy
import pandas
import matplotlib
import requests`,
    gameRoute: '/game/package-quest',
  },
}

function TopicPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const [professorContent, setProfessorContent] = useState(null)

  useEffect(() => {
    try {
      const defaultContent = TOPIC_CONTENT[topicSlug]
      if (defaultContent) {
        const key = `learnquest_content_${defaultContent.moduleName}_${defaultContent.topicName}`
        const savedContent = localStorage.getItem(key)
        if (savedContent) {
          setProfessorContent(JSON.parse(savedContent))
        }
      }
    } catch (error) {
      console.error('Failed to load professor content:', error)
    }
  }, [topicSlug])

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  const defaultContent = TOPIC_CONTENT[topicSlug]
  
  // If professor uploaded files, show file names instead of default content
  const displayContent = professorContent ? {
    ...defaultContent,
    hasProfessorContent: true,
    topicFiles: professorContent.topicFiles || [],
    questionFiles: professorContent.questionFiles || [],
  } : defaultContent

  if (!displayContent) {
    return <Navigate to="/map" replace state={user} />
  }

  const handleBack = () => {
    navigate('/map', { state: user })
  }

  const handlePlay = () => {
    navigate(`/practice/${topicSlug}`, { state: { user, topicSlug } })
  }

  return (
    <div className="min-h-screen w-full bg-gray-50 flex flex-col">
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-6 flex flex-col">
        <section className="mb-6">
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors mb-4"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            <span className="text-sm font-medium">Back to World Map</span>
          </button>

          <p className="text-xs font-semibold text-[#F5C842] uppercase tracking-wide">
            {displayContent.moduleName}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mt-1">
            {displayContent.topicName}
          </h1>
          {displayContent.hasProfessorContent ? (
            <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed">
              Professor has uploaded content for this topic.
            </p>
          ) : (
            <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed">
              {displayContent.description}
            </p>
          )}
        </section>

        <section className="flex-1 space-y-4">
          {displayContent.hasProfessorContent ? (
            <>
              <div className="bg-[#E8F5E9] border border-[#4CAF50]/30 rounded-xl p-4 sm:p-5">
                <p className="text-xs font-bold text-[#F5C842] uppercase tracking-wide mb-2">
                  Topic Content Files
                </p>
                {displayContent.topicFiles.length > 0 ? (
                  <ul className="space-y-1">
                    {displayContent.topicFiles.map((file, index) => (
                      <li key={index} className="text-sm text-gray-800">
                        📄 {file}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-600">No files uploaded</p>
                )}
              </div>

              <div className="bg-gray-900 rounded-xl p-4 sm:p-5">
                <p className="text-xs font-bold text-green-400 uppercase tracking-wide mb-2">
                  Question Files
                </p>
                {displayContent.questionFiles.length > 0 ? (
                  <ul className="space-y-1">
                    {displayContent.questionFiles.map((file, index) => (
                      <li key={index} className="text-sm text-green-400">
                        📄 {file}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-400">No files uploaded</p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="bg-[#E8F5E9] border border-[#4CAF50]/30 rounded-xl p-4 sm:p-5">
                <p className="text-xs font-bold text-[#F5C842] uppercase tracking-wide mb-2">
                  Key Point
                </p>
                <p className="text-sm sm:text-base text-gray-800 font-medium leading-relaxed">
                  {displayContent.keyPoint}
                </p>
              </div>

              <div className="bg-gray-900 rounded-xl p-4 sm:p-5 overflow-x-auto">
                <pre className="font-mono text-sm sm:text-base text-green-400 leading-relaxed whitespace-pre-wrap">
                  {displayContent.codeExample}
                </pre>
              </div>
            </>
          )}
        </section>

        <section className="mt-8 pb-6">
          <button
            type="button"
            onClick={handlePlay}
            className="w-full py-3.5 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#388E3C] transition-colors text-sm sm:text-base"
          >
            I understand, Let&apos;s Play!
          </button>
        </section>
      </main>
    </div>
  )
}

export default TopicPage
