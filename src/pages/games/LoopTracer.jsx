import { useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { completeGame } from '../../utils/gameHelpers'
import { useGame } from '../../context/GameContext'

const GAME_NAME = 'Loop Tracer'

const QUESTIONS = [
  {
    id: 1,
    code: `for i in range(4):
    print(i * 2)`,
    correctOutputs: ['0', '2', '4', '6'],
  },
  {
    id: 2,
    code: `for i in range(3):
    print(i + 1)`,
    correctOutputs: ['1', '2', '3'],
  },
  {
    id: 3,
    code: `for i in range(5):
    print(i * i)`,
    correctOutputs: ['0', '1', '4', '9', '16'],
  },
  {
    id: 4,
    code: `for i in range(3):
    print(10 - i)`,
    correctOutputs: ['10', '9', '8'],
  },
  {
    id: 5,
    code: `for i in range(4):
    print(i % 2)`,
    correctOutputs: ['0', '1', '0', '1'],
  },
]

function LoopTracer() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP, getXPForGameScore } = useGame()

  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [outputs, setOutputs] = useState(['', '', '', ''])
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResults, setShowResults] = useState(false)

  if (!user?.email) return <Navigate to="/" replace />
  if (user.role !== 'student') return <Navigate to="/professor" replace state={user} />

  const question = QUESTIONS[currentQuestion]

  const handleSubmit = () => {
    const allFilled = outputs.every((o) => o.trim() !== '')
    if (!allFilled) return

    const correct = outputs.every((o, i) => o.trim() === question.correctOutputs[i])
    setIsCorrect(correct)
    setShowFeedback(true)
    setAnswers([...answers, { questionId: question.id, outputs: [...outputs], correct, correctOutputs: [...question.correctOutputs] }])
  }

  const handleNext = () => {
    if (currentQuestion < QUESTIONS.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setOutputs(new Array(QUESTIONS[currentQuestion + 1].correctOutputs.length).fill(''))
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
                      <pre className="font-mono text-sm text-gray-600 bg-gray-50 p-2 rounded mt-2">{q.code}</pre>
                      <p className="text-sm text-red-600 mt-2">Your outputs: {answer.outputs.join(', ')}</p>
                      <p className="text-sm text-green-600">Correct outputs: {answer.correctOutputs.join(', ')}</p>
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
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Loop Tracer</h1>
          <p className="mt-2 text-sm sm:text-base text-gray-600">Question {currentQuestion + 1} of {QUESTIONS.length}</p>
          <p className="mt-1 text-sm text-gray-500">Fill in the outputs this loop prints</p>
        </section>

        <section className="bg-gray-900 rounded-xl p-4 sm:p-5 mb-6">
          <pre className="font-mono text-sm sm:text-base text-green-400 leading-relaxed whitespace-pre-wrap">{question.code}</pre>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {outputs.map((value, index) => {
            const isOutputCorrect = showFeedback && value.trim() === question.correctOutputs[index]
            const isOutputWrong = showFeedback && value.trim() !== '' && value.trim() !== question.correctOutputs[index]

            return (
              <div key={index} className={`bg-white rounded-xl border p-4 ${isOutputCorrect ? 'border-green-500' : isOutputWrong ? 'border-red-500' : 'border-gray-200'}`}>
                <label className="text-xs font-semibold text-gray-500 uppercase">Output {index + 1}</label>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => {
                    const updated = [...outputs]
                    updated[index] = e.target.value
                    setOutputs(updated)
                  }}
                  disabled={showFeedback}
                  placeholder="?"
                  className={`mt-2 w-full px-3 py-2 border rounded-lg font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#185FA5] bg-white ${isOutputCorrect ? 'border-green-500' : isOutputWrong ? 'border-red-500' : 'border-gray-300'} ${showFeedback ? 'cursor-not-allowed' : ''}`}
                />
                {showFeedback && isOutputWrong && (
                  <p className="mt-2 text-sm text-red-600">Correct: {question.correctOutputs[index]}</p>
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
            <button type="button" onClick={handleSubmit} disabled={!outputs.every((o) => o.trim() !== '')}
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

export default LoopTracer
