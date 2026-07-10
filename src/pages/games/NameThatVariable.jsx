import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'
import { getCombinedQuestions } from '../../utils/questionHelpers'

const GAME_NAME = 'Name That Variable'

const QUESTIONS = [
  {
    id: 1,
    variables: [
      { id: 'name', code: 'name = "Alex"', correctType: 'String' },
      { id: 'age', code: 'age = 15', correctType: 'Integer' },
    ],
  },
  {
    id: 2,
    variables: [
      { id: 'price', code: 'price = 9.99', correctType: 'Float' },
      { id: 'is_student', code: 'is_student = True', correctType: 'Boolean' },
    ],
  },
  {
    id: 3,
    variables: [
      { id: 'score', code: 'score = 100', correctType: 'Integer' },
      { id: 'grade', code: 'grade = "A"', correctType: 'String' },
    ],
  },
  {
    id: 4,
    variables: [
      { id: 'temperature', code: 'temperature = 98.6', correctType: 'Float' },
      { id: 'is_valid', code: 'is_valid = False', correctType: 'Boolean' },
    ],
  },
  {
    id: 5,
    variables: [
      { id: 'count', code: 'count = 0', correctType: 'Integer' },
      { id: 'message', code: 'message = "Hello"', correctType: 'String' },
    ],
  },
]

const DATA_TYPES = ['String', 'Integer', 'Float', 'Boolean']

function NameThatVariable() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP, getXPForGameScore } = useGame()

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [matches, setMatches] = useState({})
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResults, setShowResults] = useState(false)

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  const question = QUESTIONS[currentQuestion]

  const handleTypeChange = (id, value) => {
    setMatches((prev) => ({ ...prev, [id]: value }))
  }

  const handleSubmit = () => {
    const allSelected = question.variables.every((v) => matches[v.id])
    if (!allSelected) return

    const correct = question.variables.every((v) => matches[v.id] === v.correctType)
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswers([...answers, { questionId: question.id, matches: { ...matches }, correct, correctMatches: question.variables.map(v => ({ id: v.id, correctType: v.correctType })) }])
  }

  const handleNext = () => {
    if (currentQuestion < QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setMatches({})
      setShowFeedback(false)
    } else {
      setShowResults(true)
      const score = answers.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
      const xpEarned = getXPForGameScore(score, QUESTIONS.length)
      addXP(xpEarned)
      
      // Save topic score to localStorage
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
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">
              Game Complete!
            </h1>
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
                        {q.variables.map((v) => (
                          <div key={v.id} className="text-sm">
                            <code className="bg-gray-50 px-2 py-1 rounded">{v.code}</code>
                            <span className="ml-2 text-red-600">Your answer: {answer.matches[v.id] || 'Not selected'}</span>
                            <span className="ml-2 text-green-600">Correct: {v.correctType}</span>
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">
            Name That Variable
          </h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Question {currentQuestion + 1} of {QUESTIONS.length}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Match each variable to its correct data type
          </p>
        </section>

        <section className="flex-1 space-y-4">
          {question.variables.map((variable, index) => {
            const userAnswer = matches[variable.id]
            const isAnswerCorrect = showFeedback && userAnswer === variable.correctType
            const isAnswerWrong = showFeedback && userAnswer && userAnswer !== variable.correctType

            return (
              <div
                key={variable.id}
                className={`bg-white rounded-xl border p-4 shadow-sm ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-200'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-[#F5A623] text-white text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <code className="font-mono text-sm sm:text-base text-gray-800 bg-gray-100 px-3 py-1.5 rounded-lg">
                    {variable.code}
                  </code>
                </div>
                <select
                  value={matches[variable.id] || ''}
                  onChange={(e) => handleTypeChange(variable.id, e.target.value)}
                  disabled={showFeedback}
                  className={`w-full px-4 py-2.5 border rounded-lg text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent bg-white ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-300'} ${showFeedback ? 'cursor-not-allowed' : ''}`}
                >
                  <option value="">Select data type...</option>
                  {DATA_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {showFeedback && isAnswerWrong && (
                  <p className="mt-2 text-sm text-red-600">Correct: {variable.correctType}</p>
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
              disabled={!question.variables.every((v) => matches[v.id])}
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

export default NameThatVariable
