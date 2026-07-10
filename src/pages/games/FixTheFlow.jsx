import { useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'

const GAME_NAME = 'Fix the Flow'

const QUESTIONS = [
  {
    id: 1,
    correct: ['Get two numbers', 'Add them together', 'Print the result'],
    initial: ['Print the result', 'Get two numbers', 'Add them together'],
    explanation: 'You need to get the numbers first, then add them, then print the result.',
  },
  {
    id: 2,
    correct: ['Open input file', 'Read data', 'Process data', 'Save output'],
    initial: ['Process data', 'Open input file', 'Save output', 'Read data'],
    explanation: 'Open file first, read data, process it, then save the output.',
  },
  {
    id: 3,
    correct: ['Define function', 'Call function', 'Execute function', 'Return result'],
    initial: ['Call function', 'Define function', 'Return result', 'Execute function'],
    explanation: 'Define the function before calling it, then it executes and returns a result.',
  },
  {
    id: 4,
    correct: ['Import module', 'Create object', 'Use object methods', 'Close connection'],
    initial: ['Use object methods', 'Import module', 'Close connection', 'Create object'],
    explanation: 'Import first, create object, use it, then close the connection.',
  },
  {
    id: 5,
    correct: ['Connect to database', 'Execute query', 'Fetch results', 'Close connection'],
    initial: ['Execute query', 'Connect to database', 'Close connection', 'Fetch results'],
    explanation: 'Connect first, execute query, fetch results, then close connection.',
  },
]

function FixTheFlow() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP, getXPForGameScore } = useGame()

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [steps, setSteps] = useState(QUESTIONS[0].initial)
  const [dragIndex, setDragIndex] = useState(null)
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

  const handleDragStart = (index) => {
    setDragIndex(index)
  }

  const handleDragOver = (e, index) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return

    setSteps((prev) => {
      const updated = [...prev]
      const [moved] = updated.splice(dragIndex, 1)
      updated.splice(index, 0, moved)
      return updated
    })
    setDragIndex(index)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
  }

  const handleSubmit = () => {
    const correct = steps.every((step, index) => step === question.correct[index])
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswers([...answers, { questionId: question.id, steps: [...steps], correct, correctOrder: [...question.correct] }])
  }

  const handleNext = () => {
    if (currentQuestion < QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSteps(QUESTIONS[currentQuestion + 1].initial)
      setShowFeedback(false)
    } else {
      setShowResults(true)
      const score = answers.filter((a) => a.correct).length + (isCorrect ? 1 : 0)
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
                      <p className="text-sm text-gray-600 mt-2">Your order: {answer.steps.join(' → ')}</p>
                      <p className="text-sm text-green-600">Correct order: {answer.correctOrder.join(' → ')}</p>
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

  return (
    <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
      <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
        <section className="text-center mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">
            Fix the Flow
          </h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">
            Question {currentQuestion + 1} of {QUESTIONS.length}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Arrange the steps in correct order
          </p>
        </section>

        <section className="flex-1 space-y-3">
          {steps.map((step, index) => {
            let stepClass = 'border-gray-200 hover:border-[#F5A623]/50'
            if (showFeedback) {
              if (step === question.correct[index]) {
                stepClass = 'border-green-500 bg-green-50'
              } else {
                stepClass = 'border-red-500 bg-red-50'
              }
            } else if (dragIndex === index) {
              stepClass = 'border-[#F5A623] shadow-md scale-[1.02]'
            }

            return (
              <div
                key={step}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 p-4 bg-white rounded-xl border-2 shadow-sm cursor-grab active:cursor-grabbing select-none transition-all ${stepClass} ${showFeedback ? 'cursor-not-allowed' : ''}`}
              >
                <span className="shrink-0 w-8 h-8 rounded-full bg-[#185FA5] text-white text-sm font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-sm sm:text-base font-medium text-gray-800">
                  {step}
                </span>
                <span className="ml-auto text-gray-400 text-lg" aria-hidden="true">
                  ⠿
                </span>
              </div>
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
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base"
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

export default FixTheFlow
