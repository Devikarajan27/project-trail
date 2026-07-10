import { useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'

const GAME_NAME = 'Build the Class'

const QUESTIONS = [
  {
    id: 1,
    template: `___ Student:
  def __init__(___, name, age):
    ___.name = name`,
    blanks: [
      { id: 1, answer: 'class', placeholder: '___' },
      { id: 2, answer: 'self', placeholder: '___' },
      { id: 3, answer: 'self', placeholder: '___' },
    ],
    explanation: 'Use "class" to define a class, "self" as the first parameter, and "self" to access instance attributes.',
  },
  {
    id: 2,
    template: `___ Car:
  def __init__(___, brand):
    ___.brand = brand`,
    blanks: [
      { id: 1, answer: 'class', placeholder: '___' },
      { id: 2, answer: 'self', placeholder: '___' },
      { id: 3, answer: 'self', placeholder: '___' },
    ],
    explanation: 'Same pattern: class keyword, self parameter, self for attributes.',
  },
  {
    id: 3,
    template: `___ Person:
  def __init__(___, name):
    ___.name = name`,
    blanks: [
      { id: 1, answer: 'class', placeholder: '___' },
      { id: 2, answer: 'self', placeholder: '___' },
      { id: 3, answer: 'self', placeholder: '___' },
    ],
    explanation: 'Class definition follows this pattern consistently in Python.',
  },
  {
    id: 4,
    template: `___ Animal:
  def __init__(___, species):
    ___.species = species`,
    blanks: [
      { id: 1, answer: 'class', placeholder: '___' },
      { id: 2, answer: 'self', placeholder: '___' },
      { id: 3, answer: 'self', placeholder: '___' },
    ],
    explanation: 'The self parameter is required for instance methods in Python classes.',
  },
  {
    id: 5,
    template: `___ Book:
  def __init__(___, title):
    ___.title = title`,
    blanks: [
      { id: 1, answer: 'class', placeholder: '___' },
      { id: 2, answer: 'self', placeholder: '___' },
      { id: 3, answer: 'self', placeholder: '___' },
    ],
    explanation: 'Always use self to refer to the instance being created.',
  },
]

function BuildTheClass() {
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
    const allFilled = question.blanks.every((blank) => answers[blank.id])
    if (!allFilled) return

    const correct = question.blanks.every((blank) => answers[blank.id] === blank.answer)
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswerHistory([...answerHistory, { questionId: question.id, answers: { ...answers }, correct, correctAnswers: question.blanks.map(b => ({ id: b.id, answer: b.answer })) }])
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
                      <pre className="font-mono text-sm text-gray-600 bg-gray-50 p-2 rounded mt-2">{q.template}</pre>
                      <div className="mt-2 space-y-1">
                        {q.blanks.map((blank) => (
                          <div key={blank.id} className="text-sm">
                            <span>Blank {blank.id}: </span>
                            <span className="text-red-600">Your answer: {answer.answers[blank.id] || 'empty'}</span>
                            <span className="text-green-600 ml-2">Correct: {blank.answer}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-sm text-gray-600 mt-2">{q.explanation}</p>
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

  const renderTemplate = () => {
    let parts = question.template.split('___')
    let result = []
    let blankIndex = 0

    for (let i = 0; i < parts.length; i++) {
      result.push(parts[i])
      if (i < parts.length - 1) {
        const blank = question.blanks[blankIndex]
        const userAnswer = answers[blank.id]
        const isAnswerCorrect = showFeedback && userAnswer === blank.answer
        const isAnswerWrong = showFeedback && userAnswer && userAnswer !== blank.answer

        result.push(
          <span key={blank.id} className={`text-purple-400 ${isAnswerCorrect ? 'bg-green-200' : isAnswerWrong ? 'bg-red-200' : ''}`}>
            {userAnswer || blank.placeholder}
          </span>
        )
        blankIndex++
      }
    }

    return result
  }

  return (
    <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
      <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
        <section className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Build the Class</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Question {currentQuestion + 1} of {QUESTIONS.length}</p>
          <p className="mt-1 text-sm text-gray-500">Fill in the blanks to complete the class definition</p>
        </section>

        <section className="flex-1">
          <div className="bg-gray-900 rounded-xl p-4 sm:p-5 overflow-x-auto">
            <pre className="font-mono text-sm sm:text-base text-green-400 leading-relaxed whitespace-pre-wrap">
              {renderTemplate()}
            </pre>
          </div>

          <div className="mt-6 space-y-4">
            {question.blanks.map((blank) => {
              const userAnswer = answers[blank.id]
              const isAnswerCorrect = showFeedback && userAnswer === blank.answer
              const isAnswerWrong = showFeedback && userAnswer && userAnswer !== blank.answer

              return (
                <div key={blank.id} className={`bg-white rounded-xl border p-4 shadow-sm ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-200'}`}>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Blank {blank.id}
                  </label>
                  <input
                    type="text"
                    value={answers[blank.id] || ''}
                    onChange={(e) => handleAnswerChange(blank.id, e.target.value)}
                    disabled={showFeedback}
                    placeholder="Enter answer..."
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent bg-white ${isAnswerCorrect ? 'border-green-500' : isAnswerWrong ? 'border-red-500' : 'border-gray-300'} ${showFeedback ? 'cursor-not-allowed' : ''}`}
                  />
                  {showFeedback && isAnswerWrong && (
                    <p className="mt-2 text-sm text-red-600">Correct: {blank.answer}</p>
                  )}
                </div>
              )
            })}
          </div>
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
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!question.blanks.every((blank) => answers[blank.id])}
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

export default BuildTheClass
