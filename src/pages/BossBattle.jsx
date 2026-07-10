import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { markTopicComplete, markBossDefeated } from '../utils/progress'
import { useGame } from '../context/GameContext'
import supabase from '../supabase'
import { selectExamQuestions, shuffleArray } from '../utils/questions'

const MODULE_TOPICS = {
  1: [
    'Sequence, Selection, Repetition',
    'Expressions & Logic',
    'Selection & Conditions',
    'Variables & Data Organization'
  ],
  2: [
    'Python Syntax & Basic Structure',
    'Variables & Data Types',
    'Functions',
    'Loops & Iterations',
    'Recursion'
  ],
  3: [
    'Object Oriented Programming',
    'Errors & Debugging',
    'Reading & Writing Data',
    'Python Packages'
  ]
}

const BOSS_DATA = {
  1: {
    name: 'Algorithm Master',
    xpReward: 300
  },
  2: {
    name: 'Recursion Dragon',
    xpReward: 300
  },
  3: {
    name: 'The Final Program',
    xpReward: 500
  }
}

const PASS_SCORE = 6
const TIMER_MINUTES = 15

function BossBattle() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, moduleId } = location.state || {}
  const { addXP } = useGame()

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [score, setScore] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [timeLeft, setTimeLeft] = useState(TIMER_MINUTES * 60)
  const [battleComplete, setBattleComplete] = useState(false)
  const [finalScore, setFinalScore] = useState(0)
  const [wrongTopics, setWrongTopics] = useState([])
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCompletionModal, setShowCompletionModal] = useState(false)

  const bossData = BOSS_DATA[moduleId]
  const topics = MODULE_TOPICS[moduleId] || []

  useEffect(() => {
    fetchQuestions()
  }, [moduleId])

  const fetchQuestions = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .in('topic', topics)

      if (error) throw error

      // Select exam questions: 3 per topic
      const selectedQuestions = selectExamQuestions(data || [], topics)

      if (selectedQuestions.length === 0) {
        // Fallback to hardcoded questions if database is empty
        setQuestions(getFallbackQuestions(moduleId))
      } else {
        setQuestions(selectedQuestions)
      }
    } catch (error) {
      console.error('Error fetching questions:', error)
      // Fallback to hardcoded questions on error
      setQuestions(getFallbackQuestions(moduleId))
    } finally {
      setLoading(false)
    }
  }

  const getFallbackQuestions = (modId) => {
    // Fallback questions for each module if database is empty
    const fallbackQuestions = {
      1: [
        { id: 1, question: 'What is the correct order of steps in an algorithm?', option_a: 'Any order works', option_b: 'Sequence matters', option_c: 'Random order', option_d: 'No order needed', correct_answer: 'B', topic: 'Sequence, Selection, Repetition' },
        { id: 2, question: 'What does x + y evaluate to when x = 5 and y = 3?', option_a: '53', option_b: '35', option_c: '8', option_d: '15', correct_answer: 'C', topic: 'Expressions & Logic' },
        { id: 3, question: 'In an if/else statement, how many paths execute?', option_a: 'Both paths', option_b: 'Only the if path', option_c: 'Only one path', option_d: 'Neither path', correct_answer: 'C', topic: 'Selection & Conditions' },
        { id: 4, question: 'What data type is "Hello"?', option_a: 'Integer', option_b: 'Float', option_c: 'Boolean', option_d: 'String', correct_answer: 'D', topic: 'Variables & Data Organization' },
        { id: 5, question: 'What is the result of 10 > 5?', option_a: 'False', option_b: 'True', option_c: 'Error', option_d: 'Undefined', correct_answer: 'B', topic: 'Expressions & Logic' },
        { id: 6, question: 'Which building block repeats steps?', option_a: 'Sequence', option_b: 'Selection', option_c: 'Repetition', option_d: 'None', correct_answer: 'C', topic: 'Sequence, Selection, Repetition' },
        { id: 7, question: 'What data type is 3.14?', option_a: 'Integer', option_b: 'Float', option_c: 'String', option_d: 'Boolean', correct_answer: 'B', topic: 'Variables & Data Organization' },
        { id: 8, question: 'What happens if the if condition is False?', option_a: 'If block runs', option_b: 'Else block runs', option_c: 'Both run', option_d: 'Error', correct_answer: 'B', topic: 'Selection & Conditions' },
        { id: 9, question: 'What data type is True?', option_a: 'String', option_b: 'Integer', option_c: 'Float', option_d: 'Boolean', correct_answer: 'D', topic: 'Variables & Data Organization' },
        { id: 10, question: 'What is the result of 2 * 3?', option_a: '5', option_b: '6', option_c: '23', option_d: '32', correct_answer: 'B', topic: 'Expressions & Logic' },
        { id: 11, question: 'What is selection in algorithms?', option_a: 'Repeating steps', option_b: 'Choosing a path', option_c: 'Ordering steps', option_d: 'Defining variables', correct_answer: 'B', topic: 'Selection & Conditions' },
        { id: 12, question: 'Which represents a sequence?', option_a: 'if/else', option_b: 'for loop', option_c: 'Step 1, Step 2, Step 3', option_d: 'function call', correct_answer: 'C', topic: 'Sequence, Selection, Repetition' },
      ],
      2: [
        { id: 1, question: 'What must every function definition end with?', option_a: 'Semicolon', option_b: 'Colon', option_c: 'Period', option_d: 'Comma', correct_answer: 'B', topic: 'Python Syntax & Basic Structure' },
        { id: 2, question: 'What data type is 42?', option_a: 'String', option_b: 'Integer', option_c: 'Float', option_d: 'Boolean', correct_answer: 'B', topic: 'Variables & Data Types' },
        { id: 3, question: 'What keyword defines a function?', option_a: 'function', option_b: 'func', option_c: 'def', option_d: 'define', correct_answer: 'C', topic: 'Functions' },
        { id: 4, question: 'What does range(4) produce?', option_a: '1, 2, 3, 4', option_b: '0, 1, 2, 3', option_c: '0, 1, 2, 3, 4', option_d: '1, 2, 3', correct_answer: 'B', topic: 'Loops & Iterations' },
        { id: 5, question: 'What stops a recursive function?', option_a: 'Return statement', option_b: 'Base case', option_c: 'Loop', option_d: 'Print', correct_answer: 'B', topic: 'Recursion' },
        { id: 6, question: 'What error occurs with a missing colon?', option_a: 'NameError', option_b: 'TypeError', option_c: 'SyntaxError', option_d: 'IndentationError', correct_answer: 'C', topic: 'Python Syntax & Basic Structure' },
        { id: 7, question: 'What does a function return if no return statement?', option_a: '0', option_b: 'None', option_c: 'Error', option_d: 'True', correct_answer: 'B', topic: 'Functions' },
        { id: 8, question: 'What does countdown(3) print first?', option_a: '0', option_b: '1', option_c: '2', option_d: '3', correct_answer: 'D', topic: 'Recursion' },
        { id: 9, question: 'What is the result of "5" + 3?', option_a: '8', option_b: '"53"', option_c: 'Error', option_d: '53', correct_answer: 'C', topic: 'Variables & Data Types' },
        { id: 10, question: 'How many times does for i in range(3) run?', option_a: '2 times', option_b: '3 times', option_c: '4 times', option_d: '1 time', correct_answer: 'B', topic: 'Loops & Iterations' },
        { id: 11, question: 'What is the purpose of a function parameter?', option_a: 'To print output', option_b: 'To pass data into function', option_c: 'To define variables', option_d: 'To stop execution', correct_answer: 'B', topic: 'Functions' },
        { id: 12, question: 'What is the base case in recursion?', option_a: 'First call', option_b: 'Stopping condition', option_c: 'Last call', option_d: 'Error handler', correct_answer: 'B', topic: 'Recursion' },
        { id: 13, question: 'What keyword imports a module?', option_a: 'include', option_b: 'import', option_c: 'require', option_d: 'using', correct_answer: 'B', topic: 'Python Syntax & Basic Structure' },
        { id: 14, question: 'What data type is [1, 2, 3]?', option_a: 'String', option_b: 'Integer', option_c: 'List', option_d: 'Tuple', correct_answer: 'C', topic: 'Variables & Data Types' },
        { id: 15, question: 'What does while True: do?', option_a: 'Runs once', option_b: 'Infinite loop', option_c: 'Never runs', option_d: 'Error', correct_answer: 'B', topic: 'Loops & Iterations' },
      ],
      3: [
        { id: 1, question: 'What keyword starts a class definition?', option_a: 'class', option_b: 'def', option_c: 'object', option_d: 'new', correct_answer: 'A', topic: 'Object Oriented Programming' },
        { id: 2, question: 'What does self refer to in a class?', option_a: 'The class', option_b: 'The current instance', option_c: 'The parent', option_d: 'A variable', correct_answer: 'B', topic: 'Object Oriented Programming' },
        { id: 3, question: 'What error occurs when using an undefined variable?', option_a: 'TypeError', option_b: 'NameError', option_c: 'IndentationError', option_d: 'SyntaxError', correct_answer: 'B', topic: 'Errors & Debugging' },
        { id: 4, question: 'What mode is used to read a file?', option_a: '"w"', option_b: '"a"', option_c: '"r"', option_d: '"x"', correct_answer: 'C', topic: 'Reading & Writing Data' },
        { id: 5, question: 'What package is used for numerical operations?', option_a: 'pandas', option_b: 'matplotlib', option_c: 'numpy', option_d: 'requests', correct_answer: 'C', topic: 'Python Packages' },
        { id: 6, question: 'What method removes whitespace from a string?', option_a: 'trim()', option_b: 'remove()', option_c: 'strip()', option_d: 'clean()', correct_answer: 'C', topic: 'Reading & Writing Data' },
        { id: 7, question: 'What error occurs with wrong indentation?', option_a: 'NameError', option_b: 'TypeError', option_c: 'IndentationError', option_d: 'SyntaxError', correct_answer: 'C', topic: 'Errors & Debugging' },
        { id: 8, question: 'What package is used for data analysis?', option_a: 'numpy', option_b: 'pandas', option_c: 'matplotlib', option_d: 'requests', correct_answer: 'B', topic: 'Python Packages' },
        { id: 9, question: 'What initializes object attributes in a class?', option_a: '__init__', option_b: '__new__', option_c: '__str__', option_d: '__repr__', correct_answer: 'A', topic: 'Object Oriented Programming' },
        { id: 10, question: 'What package is used for web requests?', option_a: 'numpy', option_b: 'pandas', option_c: 'matplotlib', option_d: 'requests', correct_answer: 'D', topic: 'Python Packages' },
        { id: 11, question: 'What is inheritance in OOP?', option_a: 'Creating objects', option_b: 'One class inherits from another', option_c: 'Defining methods', option_d: 'Deleting objects', correct_answer: 'B', topic: 'Object Oriented Programming' },
        { id: 12, question: 'What does try/except handle?', option_a: 'Loops', option_b: 'Errors/Exceptions', option_c: 'Functions', option_d: 'Variables', correct_answer: 'B', topic: 'Errors & Debugging' },
      ],
    }
    return fallbackQuestions[modId] || []
  }

  if (!user?.email) return <Navigate to="/" replace />
  if (user.role !== 'student') return <Navigate to="/professor" replace state={user} />
  if (!bossData) return <Navigate to="/map" replace state={user} />
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex items-center justify-center">
        <p className="text-gray-600">Loading questions...</p>
      </div>
    )
  }

  useEffect(() => {
    if (timeLeft > 0 && !battleComplete && !showResult) {
      const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000)
      return () => clearInterval(timer)
    } else if (timeLeft === 0 && !battleComplete) {
      handleTimeUp()
    }
  }, [timeLeft, battleComplete, showResult])

  const handleTimeUp = () => {
    setBattleComplete(true)
    setFinalScore(score)
    const wrong = questions.filter((q, i) => {
      const userAnswer = i < currentQuestion ? (questions[i].userAnswer || null) : null
      return userAnswer !== q.correct_answer
    })
    setWrongTopics(wrong.map((q) => q.topic))
  }

  const handleAnswerSelect = (index) => {
    setSelectedAnswer(index)
  }

  const handleSubmit = () => {
    if (selectedAnswer === null) return

    const currentQ = questions[currentQuestion]
    const answerMap = { 0: 'A', 1: 'B', 2: 'C', 3: 'D' }
    const userAnswer = answerMap[selectedAnswer]
    const isCorrect = userAnswer === currentQ.correct_answer
    const newScore = isCorrect ? score + 1 : score

    questions[currentQuestion].userAnswer = userAnswer

    if (isCorrect) {
      setScore(newScore)
    }

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1)
      setSelectedAnswer(null)
    } else {
      setBattleComplete(true)
      setFinalScore(newScore)
      const wrong = questions.filter((q) => q.userAnswer !== q.correct_answer)
      setWrongTopics(wrong.map((q) => q.topic))
    }
  }

  const handleRetry = () => {
    setCurrentQuestion(0)
    setSelectedAnswer(null)
    setScore(0)
    setShowResult(false)
    setBattleComplete(false)
    setFinalScore(0)
    setWrongTopics([])
    setTimeLeft(TIMER_MINUTES * 60)
    questions.forEach((q) => delete q.userAnswer)
  }

  const handleBackToMap = () => {
    navigate('/map', { state: user })
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const saveModuleStartDate = async (email, moduleId) => {
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single()

      if (userData) {
        const columnMap = {
          1: 'module1_start_date',
          2: 'module2_start_date',
          3: 'module3_start_date'
        }
        const column = columnMap[moduleId]
        
        if (column) {
          await supabase
            .from('users')
            .update({ [column]: new Date().toISOString() })
            .eq('id', userData.id)
        }
      }
    } catch (error) {
      console.error('Error saving module start date:', error)
    }
  }

  const setCourseCompleted = async (email) => {
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('email', email)
        .single()

      if (userData) {
        await supabase
          .from('users')
          .update({ course_completed: true })
          .eq('id', userData.id)
      }
    } catch (error) {
      console.error('Error setting course completed:', error)
    }
  }

  const passed = finalScore >= PASS_SCORE

  if (battleComplete) {
    if (passed) {
      markBossDefeated(user.email, moduleId)
      addXP(bossData.xpReward)
      
      // Save start date for next module when boss is defeated
      if (moduleId < 3) {
        saveModuleStartDate(user.email, moduleId + 1)
      }
      
      // Set course completed when Module 3 boss is defeated
      if (moduleId === 3) {
        setCourseCompleted(user.email)
        setShowCompletionModal(true)
      }
    }

    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
        <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
          <section className="text-center mb-6">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#F5A623]">
              {passed ? 'Victory!' : 'Defeat!'}
            </h1>
            <p className="mt-2 text-lg text-gray-700">
              {passed ? 'You defeated ' : 'You were defeated by '}
              <span className="font-bold">{bossData.name}</span>
            </p>
          </section>

          <div className="bg-white rounded-2xl border-2 shadow-lg p-6 mb-6">
            <div className="text-center mb-4">
              <p className="text-5xl font-bold text-gray-800">
                {finalScore}/{questions.length}
              </p>
              <p className="text-sm text-gray-500 mt-1">Final Score</p>
            </div>

            {passed && (
              <div className="bg-green-100 border border-green-300 rounded-xl p-4 text-center">
                <p className="text-lg font-bold text-green-700">+{bossData.xpReward} XP Earned!</p>
                {moduleId === 3 && (
                  <p className="text-sm text-green-600 mt-1 font-semibold">🎉 Course Complete!</p>
                )}
                {moduleId < 3 && (
                  <p className="text-sm text-green-600 mt-1 font-semibold">Module {moduleId + 1} Unlocked!</p>
                )}
              </div>
            )}

            {!passed && wrongTopics.length > 0 && (
              <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-amber-800 mb-2">Topics to revise:</p>
                <ul className="text-sm text-amber-700 space-y-1">
                  {wrongTopics.map((topic, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <span>•</span>
                      <span className="capitalize">{topic.replace(/-/g, ' ')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <section className="mt-8 pb-6 space-y-3">
            {!passed && (
              <button
                type="button"
                onClick={handleRetry}
                className="w-full py-3.5 bg-[#F5A623] text-white font-semibold rounded-xl hover:bg-[#e0951f] transition-colors text-sm sm:text-base"
              >
                Retry Battle
              </button>
            )}
            <button
              type="button"
              onClick={handleBackToMap}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base"
            >
              Back to World Map
            </button>
          </section>
        </main>
      </div>
    )
  }

  const currentQ = questions[currentQuestion]
  const progress = ((currentQuestion + 1) / questions.length) * 100

  return (
    <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-lg mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBackToMap}
            className="text-gray-600 hover:text-gray-800 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-[#F5A623]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
            </svg>
            <span className="text-lg font-bold text-gray-800">{formatTime(timeLeft)}</span>
          </div>
          <div className="w-6" />
        </div>
      </header>

      <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-6 flex flex-col">
        <section className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Boss Battle</h1>
          <p className="mt-1 text-lg text-gray-700 font-semibold">{bossData.name}</p>
        </section>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">
              Question {currentQuestion + 1} of {questions.length}
            </span>
            <span className="text-sm font-bold text-[#185FA5]">
              Score: {score}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-[#185FA5] h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <section className="flex-1">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">
              {currentQ.question}
            </h2>
          </div>

          <div className="space-y-3">
            {['option_a', 'option_b', 'option_c', 'option_d'].map((optionKey, index) => {
              const optionText = currentQ[optionKey]
              const optionLetter = String.fromCharCode(65 + index)
              
              let buttonClass = 'border-gray-200 bg-white hover:border-gray-300'
              if (selectedAnswer === index) {
                buttonClass = 'border-[#185FA5] bg-[#185FA5]/10'
              }

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleAnswerSelect(index)}
                  className={`w-full p-4 rounded-xl border-2 text-left transition-all ${buttonClass}`}
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 text-sm font-bold mr-3">
                    {optionLetter}
                  </span>
                  <span className="text-gray-800">{optionText}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="mt-8 pb-6">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedAnswer === null}
            className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            Submit Answer
          </button>
        </section>
      </main>

      {/* Course Completion Modal */}
      {showCompletionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center animate-scale-in">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-[#F5A623] mb-2">
              Congratulations!
            </h2>
            <p className="text-lg text-gray-700 mb-6">
              You've completed LearnQuest!
            </p>
            
            <div className="bg-gradient-to-r from-[#FF6B9D] to-[#4CAF50] rounded-xl p-6 mb-6">
              <div className="text-white">
                <p className="text-sm font-medium mb-2">Total XP Earned</p>
                <p className="text-3xl font-bold">{xp}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-2xl mb-1">📚</p>
                <p className="text-sm text-gray-600">Topics Mastered</p>
                <p className="text-xl font-bold text-gray-800">12</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-2xl mb-1">🏆</p>
                <p className="text-sm text-gray-600">Bosses Defeated</p>
                <p className="text-xl font-bold text-gray-800">3</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowCompletionModal(false)
                navigate('/map', { state: user })
              }}
              className="w-full py-3 bg-gradient-to-r from-[#FF6B9D] to-[#4CAF50] text-white font-semibold rounded-xl hover:opacity-90 transition-opacity"
            >
              Continue to Free Practice
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default BossBattle
