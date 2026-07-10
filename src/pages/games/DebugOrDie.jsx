import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'
import { getCombinedQuestions } from '../../utils/questionHelpers'

const GAME_NAME = 'Debug or Die'

const QUESTIONS = [
  {
    id: 1,
    code: `def add(a, b)
    return a + b`,
    options: [
      { label: 'A', value: 'A', text: 'Missing return' },
      { label: 'B', value: 'B', text: 'Missing colon after (a,b)' },
      { label: 'C', value: 'C', text: 'Wrong indentation' },
      { label: 'D', value: 'D', text: 'Wrong function name' },
    ],
    correct: 'B',
    explanation: 'Function definitions must end with a colon.',
  },
  {
    id: 2,
    code: `if x = 5:
    print("x is 5")`,
    options: [
      { label: 'A', value: 'A', text: 'Missing colon' },
      { label: 'B', value: 'B', text: 'Should use == instead of =' },
      { label: 'C', value: 'C', text: 'Wrong indentation' },
      { label: 'D', value: 'D', text: 'Missing quotes' },
    ],
    correct: 'B',
    explanation: '= is assignment, == is comparison.',
  },
  {
    id: 3,
    code: `for i in range(5)
    print(i)`,
    options: [
      { label: 'A', value: 'A', text: 'Missing colon' },
      { label: 'B', value: 'B', text: 'Wrong range value' },
      { label: 'C', value: 'C', text: 'Wrong indentation' },
      { label: 'D', value: 'D', text: 'Missing print' },
    ],
    correct: 'A',
    explanation: 'for loops must end with a colon.',
  },
  {
    id: 4,
    code: `x = "Hello"
print(x[10])`,
    options: [
      { label: 'A', value: 'A', text: 'Index out of range' },
      { label: 'B', value: 'B', text: 'Missing quotes' },
      { label: 'C', value: 'C', text: 'Wrong variable name' },
      { label: 'D', value: 'D', text: 'Missing print' },
    ],
    correct: 'A',
    explanation: 'String "Hello" only has indices 0-4.',
  },
  {
    id: 5,
    code: `def test():
x = 5
    print(x)`,
    options: [
      { label: 'A', value: 'A', text: 'Wrong indentation' },
      { label: 'B', value: 'B', text: 'Missing colon' },
      { label: 'C', value: 'C', text: 'Wrong variable' },
      { label: 'D', value: 'D', text: 'Missing return' },
    ],
    correct: 'A',
    explanation: 'x = 5 should be indented to be inside the function.',
  },
]

function DebugOrDie() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP, getXPForGameScore } = useGame()

  const [questions, setQuestions] = useState(QUESTIONS)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selected, setSelected] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResults, setShowResults] = useState(false)

  useEffect(() => {
    const combined = getCombinedQuestions(QUESTIONS, GAME_NAME)
    setQuestions(combined)
  }, [])

  if (!user?.email) return <Navigate to="/" replace />
  if (user.role !== 'student') return <Navigate to="/professor" replace state={user} />

  const question = questions[currentQuestion]

  const handleSubmit = () => {
    if (!selected) return

    const correct = selected === question.correct
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswers([...answers, { questionId: question.id, selected, correct, correctAnswer: question.correct }])
  }

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSelected('')
      setShowFeedback(false)
    } else {
      setShowResults(true)
      const score = answers.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
      const xpEarned = getXPForGameScore(score, questions.length)
      addXP(xpEarned)
      
      try {
        const scores = JSON.parse(localStorage.getItem('learnquest_scores') || '{}')
        scores[GAME_NAME] = score
        localStorage.setItem('learnquest_scores', JSON.stringify(scores))
      } catch (error) {
        console.error('Failed to save score:', error)
      }
      
      completeGame(navigate, user, topicSlug, GAME_NAME)
    }
  }

  const handleBackToMap = () => {
    navigate('/map', { state: user })
  }

  if (showResults) {
    const score = answers.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
    const xpEarned = getXPForGameScore(score, QUESTIONS.length)
    const wrongAnswers = answers.filter((a) => !a.correct)

    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
        <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
          <section className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Game Complete!</h1>
          </section>

          <section className="bg-white rounded-xl p-6 shadow-sm mb-6">
            <div className="text-center">
              <p className="text-4xl font-bold text-gray-800">{score}/{QUESTIONS.length}</p>
              <p className="text-gray-600 mt-2">Correct Answers</p>
            </div>
            <div className="mt-4 text-center">
              <p className="text-2xl font-bold text-green-600">+{xpEarned} XP</p>
            </div>
          </section>

          {wrongAnswers.length > 0 && (
            <section className="bg-white rounded-xl p-6 shadow-sm mb-6">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Review Wrong Answers</h2>
              <div className="space-y-4">
                {wrongAnswers.map((answer, index) => {
                  const q = QUESTIONS.find((q) => q.id === answer.questionId)
                  return (
                    <div key={index} className="border-b border-gray-100 pb-4">
                      <p className="font-semibold text-gray-800">Question {answer.questionId}</p>
                      <pre className="font-mono text-sm text-red-400 bg-gray-50 p-2 rounded mt-2">{q.code}</pre>
                      <p className="text-sm text-red-600 mt-2">Your answer: {answer.selected}</p>
                      <p className="text-sm text-green-600">Correct answer: {q.correct}</p>
                      <p className="text-sm text-gray-600 mt-2">{q.explanation}</p>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <section className="mt-8 pb-6">
            <button type="button" onClick={handleBackToMap}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base">
              Back to Map
            </button>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
      <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
        <section className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Debug or Die</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Question {currentQuestion + 1} of {QUESTIONS.length}</p>
          <p className="mt-1 text-sm text-gray-500">Find the bug in this code</p>
        </section>

        <section className="bg-gray-900 rounded-xl p-4 sm:p-5 mb-6">
          <pre className="font-mono text-sm sm:text-base text-red-400 leading-relaxed whitespace-pre-wrap">{question.code}</pre>
        </section>

        <section className="flex-1 space-y-3">
          {question.options.map((option) => {
            let buttonClass = 'border-gray-200 bg-white hover:border-[#F5A623]/50'
            if (showFeedback) {
              if (option.value === question.correct) {
                buttonClass = 'border-green-500 bg-green-50'
              } else if (option.value === selected && !isCorrect) {
                buttonClass = 'border-red-500 bg-red-50'
              }
            } else if (selected === option.value) {
              buttonClass = 'border-[#185FA5] bg-blue-50'
            }

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => { if (!showFeedback) setSelected(option.value) }}
                disabled={showFeedback}
                className={`w-full flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${buttonClass} ${showFeedback ? 'cursor-not-allowed' : ''}`}
              >
                <span className="shrink-0 w-8 h-8 rounded-full bg-[#185FA5] text-white text-sm font-bold flex items-center justify-center">{option.label}</span>
                <span className="text-sm sm:text-base font-medium text-gray-800">{option.text}</span>
              </button>
            )
          })}
        </section>

        {showFeedback && (
          <div className={`mt-6 p-4 rounded-xl border ${isCorrect ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'}`}>
            <p className={`font-bold ${isCorrect ? 'text-green-700' : 'text-red-600'}`}>
              {isCorrect ? 'Correct!' : 'Wrong!'}
            </p>
            {!isCorrect && (
              <p className="text-sm text-gray-600 mt-2">{question.explanation}</p>
            )}
          </div>
        )}

        <section className="mt-8 pb-6">
          {!showFeedback ? (
            <button type="button" onClick={handleSubmit} disabled={!selected}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base">
              Submit Answer
            </button>
          ) : (
            <button type="button" onClick={handleNext}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base">
              {currentQuestion < QUESTIONS.length - 1 ? 'Next Question' : 'See Results'}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}

export default DebugOrDie
