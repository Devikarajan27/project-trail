import { useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'

const GAME_NAME = 'Error Hunter'

const QUESTIONS = [
  {
    id: 1,
    snippets: [
      { id: 1, code: 'print(undefined_variable)', correctError: 'NameError' },
    ],
  },
  {
    id: 2,
    snippets: [
      { id: 1, code: 'x = "5" + 3', correctError: 'TypeError' },
    ],
  },
  {
    id: 3,
    snippets: [
      { id: 1, code: 'if True:\nprint("Hello")', correctError: 'IndentationError' },
    ],
  },
  {
    id: 4,
    snippets: [
      { id: 1, code: 'int("abc")', correctError: 'ValueError' },
    ],
  },
  {
    id: 5,
    snippets: [
      { id: 1, code: 'my_list = [1, 2]\nprint(my_list[5])', correctError: 'IndexError' },
    ],
  },
]

const ERROR_TYPES = ['NameError', 'TypeError', 'IndentationError', 'ValueError', 'IndexError']

function ErrorHunter() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP, getXPForGameScore } = useGame()

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [answerHistory, setAnswerHistory] = useState([])
  const [showResults, setShowResults] = useState(false)

  if (!user?.email) return <Navigate to="/" replace />
  if (user.role !== 'student') return <Navigate to="/professor" replace state={user} />

  const question = QUESTIONS[currentQuestion]

  const handleAnswerChange = (id, value) => {
    setAnswers((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = () => {
    const allSelected = question.snippets.every((snippet) => answers[snippet.id])
    if (!allSelected) return

    const correct = question.snippets.every((snippet) => answers[snippet.id] === snippet.correctError)
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswerHistory([...answerHistory, { questionId: question.id, answers: { ...answers }, correct, correctAnswers: question.snippets.map(s => ({ id: s.id, correctError: s.correctError })) }])
  }

  const handleNext = () => {
    if (currentQuestion < QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setAnswers({})
      setShowFeedback(false)
    } else {
      setShowResults(true)
      const score = answerHistory.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
      const xpEarned = getXPForGameScore(score, QUESTIONS.length)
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
    const score = answerHistory.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
    const xpEarned = getXPForGameScore(score, QUESTIONS.length)
    const wrongAnswers = answerHistory.filter((a) => !a.correct)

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
                      <div className="mt-2 space-y-2">
                        {q.snippets.map((snippet) => (
                          <div key={snippet.id} className="text-sm">
                            <code className="bg-gray-50 px-2 py-1 rounded">{snippet.code}</code>
                            <span className="ml-2 text-red-600">Your answer: {answer.answers[snippet.id] || 'Not selected'}</span>
                            <span className="ml-2 text-green-600">Correct: {snippet.correctError}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <section className="mt-8 pb-6">
            <button
              type="button"
              onClick={handleBackToMap}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base"
            >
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Error Hunter</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Question {currentQuestion + 1} of {QUESTIONS.length}</p>
          <p className="mt-1 text-sm text-gray-500">Identify the error type in each code snippet</p>
        </section>

        <section className="flex-1 space-y-4">
          {question.snippets.map((snippet, index) => {
            const userAnswer = answers[snippet.id]
            const isAnswerCorrect = showFeedback && userAnswer === snippet.correctError
            const isAnswerWrong = showFeedback && userAnswer && userAnswer !== snippet.correctError

            return (
              <div
                key={snippet.id}
                className={`bg-white rounded-xl border p-4 shadow-sm ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-200'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-[#F5A623] text-white text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <code className="font-mono text-sm sm:text-base text-gray-800 bg-gray-100 px-3 py-1.5 rounded-lg whitespace-pre">
                    {snippet.code}
                  </code>
                </div>
                <select
                  value={answers[snippet.id] || ''}
                  onChange={(e) => handleAnswerChange(snippet.id, e.target.value)}
                  disabled={showFeedback}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent bg-white ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-300'} ${showFeedback ? 'cursor-not-allowed' : ''}`}
                >
                  <option value="">Select error type...</option>
                  {ERROR_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {showFeedback && isAnswerWrong && (
                  <p className="mt-2 text-sm text-red-600">Correct: {snippet.correctError}</p>
                )}
              </div>
            )
          })}
        </section>

        {showFeedback && (
          <div className={`mt-6 p-4 rounded-xl border ${isCorrect ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'}`}>
            <p className={`font-bold ${isCorrect ? 'text-green-700' : 'text-red-600'}`}>
              {isCorrect ? 'Correct!' : 'Wrong!'}
            </p>
          </div>
        )}

        <section className="mt-8 pb-6">
          {!showFeedback ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!question.snippets.every((snippet) => answers[snippet.id])}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              Submit Answer
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base"
            >
              {currentQuestion < QUESTIONS.length - 1 ? 'Next Question' : 'See Results'}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}

export default ErrorHunter
