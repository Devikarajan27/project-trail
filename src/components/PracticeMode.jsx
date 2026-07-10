import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import supabase from '../supabase'
import { selectPracticeQuestions, getXPReward, getDifficultyBadgeClass, getDifficultyEmoji } from '../utils/questions'
import { useGame } from '../context/GameContext'

function PracticeMode() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, topicSlug } = location.state || {}
  const { addXP } = useGame()

  const [questions, setQuestions] = useState([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const [isCorrect, setIsCorrect] = useState(false)
  const [score, setScore] = useState(0)
  const [totalXP, setTotalXP] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showResults, setShowResults] = useState(false)
  const [answers, setAnswers] = useState([])
  const [rearrangedItems, setRearrangedItems] = useState([])
  const [fillBlankAnswer, setFillBlankAnswer] = useState('')
  const [findErrorAnswer, setFindErrorAnswer] = useState('')
  const [openEndedAnswer, setOpenEndedAnswer] = useState('')
  const [aiEvaluating, setAiEvaluating] = useState(false)
  const [aiVerdict, setAiVerdict] = useState(null)
  const [aiFeedback, setAiFeedback] = useState('')
  const [showFlagConfirmation, setShowFlagConfirmation] = useState(false)

  useEffect(() => {
    fetchQuestions()
  }, [topicSlug])

  // Initialize rearranged items when question changes
  useEffect(() => {
    if (questions[currentQuestion]?.question_type === 'rearrange' && questions[currentQuestion]?.items) {
      const items = questions[currentQuestion].items.split(',').map((item, index) => ({
        id: index,
        text: item.trim()
      }))
      setRearrangedItems(items)
    }
  }, [currentQuestion, questions])

  // Reset answer states when question changes
  useEffect(() => {
    setSelectedAnswer(null)
    setShowFeedback(false)
    setFillBlankAnswer('')
    setFindErrorAnswer('')
    setOpenEndedAnswer('')
    setAiVerdict(null)
    setAiFeedback('')
    setShowFlagConfirmation(false)
  }, [currentQuestion])

  const fetchQuestions = async () => {
    if (!topicSlug) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      // Map topicSlug to actual topic name
      const topicMap = {
        'sequence-selection-repetition': 'Sequence, Selection, Repetition',
        'expressions-logic': 'Expressions & Logic',
        'selection-conditions': 'Selection & Conditions',
        'variables-data-organization': 'Variables & Data Organization',
        'python-syntax': 'Python Syntax & Basic Structure',
        'variables-data-types': 'Variables & Data Types',
        'functions': 'Functions',
        'loops': 'Loops & Iterations',
        'recursion': 'Recursion',
        'oop': 'Object Oriented Programming',
        'errors-debugging': 'Errors & Debugging',
        'file-handling': 'Reading & Writing Data',
        'python-packages': 'Python Packages'
      }

      const topicName = topicMap[topicSlug] || topicSlug

      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('topic', topicName)

      if (error) throw error

      // Select practice questions: 3 low, 3 medium, 2 high = 8 total
      const selectedQuestions = selectPracticeQuestions(data || [])

      if (selectedQuestions.length === 0) {
        // Fallback to hardcoded questions if no questions in database
        setQuestions(getFallbackQuestions(topicSlug))
      } else {
        setQuestions(selectedQuestions)
      }
    } catch (error) {
      console.error('Error fetching questions:', error)
      // Fallback to hardcoded questions on error
      setQuestions(getFallbackQuestions(topicSlug))
    } finally {
      setLoading(false)
    }
  }

  const getFallbackQuestions = (slug) => {
    // Fallback questions for each topic if database is empty
    const fallbackQuestions = {
      'sequence-selection-repetition': [
        { id: 1, question: 'What is the correct order of steps in an algorithm?', option_a: 'Any order works', option_b: 'Sequence matters', option_c: 'Random order', option_d: 'No order needed', correct_answer: 'B', difficulty: 'low' },
        { id: 2, question: 'Which building block repeats steps?', option_a: 'Sequence', option_b: 'Selection', option_c: 'Repetition', option_d: 'None', correct_answer: 'C', difficulty: 'medium' },
        { id: 3, question: 'What happens if steps are out of order?', option_a: 'Nothing changes', option_b: 'Result may be wrong', option_c: 'Program crashes', option_d: 'All steps execute', correct_answer: 'B', difficulty: 'low' },
        { id: 4, question: 'In a complex algorithm with nested loops, what happens if the inner loop has no base case?', option_a: 'It runs once', option_b: 'It creates an infinite loop', option_c: 'It skips the outer loop', option_d: 'It throws an error', correct_answer: 'B', difficulty: 'high' },
        { id: 5, question: 'What is selection in algorithms?', option_a: 'Repeating steps', option_b: 'Choosing a path', option_c: 'Ordering steps', option_d: 'Defining variables', correct_answer: 'B', difficulty: 'low' },
        { id: 6, question: 'Which represents a sequence?', option_a: 'if/else', option_b: 'for loop', option_c: 'Step 1, Step 2, Step 3', option_d: 'function call', correct_answer: 'C', difficulty: 'low' },
        { id: 7, question: 'What is the purpose of a base case in recursion?', option_a: 'To speed up execution', option_b: 'To stop the recursion', option_c: 'To increase memory', option_d: 'To print output', correct_answer: 'B', difficulty: 'medium' },
        { id: 8, question: 'In algorithm design, what does "divide and conquer" mean?', option_a: 'Split problem into smaller parts', option_b: 'Conquer all enemies', option_c: 'Divide by zero', option_d: 'Conquer the database', correct_answer: 'A', difficulty: 'high' },
      ],
    }
    return fallbackQuestions[slug] || fallbackQuestions['sequence-selection-repetition']
  }

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex items-center justify-center">
        <p className="text-gray-600">Loading questions...</p>
      </div>
    )
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">No questions available for this topic.</p>
          <button
            type="button"
            onClick={() => navigate('/map', { state: user })}
            className="px-4 py-2 bg-[#185FA5] text-white rounded-lg"
          >
            Back to Map
          </button>
        </div>
      </div>
    )
  }

  const currentQ = questions[currentQuestion]
  const xpReward = getXPReward(currentQ.difficulty)

  const handleAnswerSelect = (index) => {
    setSelectedAnswer(index)
  }

  const handleRearrangeDrop = (dragIndex, dropIndex) => {
    const items = [...rearrangedItems]
    const draggedItem = items[dragIndex]
    items.splice(dragIndex, 1)
    items.splice(dropIndex, 0, draggedItem)
    setRearrangedItems(items)
  }

  const evaluateWithAI = async (question, studentAnswer) => {
    setAiEvaluating(true)
    try {
      const evalPrompt = `Evaluate if this student's answer correctly solves the given programming problem. Consider different valid approaches, variable names, and coding styles as acceptable if the logic is correct.

Question: ${question}
Student's answer: ${studentAnswer}

Respond in this exact format:
VERDICT: CORRECT or INCORRECT
FEEDBACK: (one sentence explanation)`

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: evalPrompt }]
            }]
          })
        }
      )

      if (!response.ok) {
        throw new Error('API request failed')
      }

      const data = await response.json()
      const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
      
      // Parse the response
      const verdictMatch = aiResponse.match(/VERDICT:\s*(CORRECT|INCORRECT)/i)
      const feedbackMatch = aiResponse.match(/FEEDBACK:\s*(.+)/i)
      
      const verdict = verdictMatch ? verdictMatch[1].toUpperCase() : 'INCORRECT'
      const feedback = feedbackMatch ? feedbackMatch[1].trim() : 'Could not parse feedback'
      
      setAiVerdict(verdict)
      setAiFeedback(feedback)
      
      return { verdict, feedback }
    } catch (error) {
      console.error('Error calling Gemini API:', error)
      setAiVerdict('INCORRECT')
      setAiFeedback('AI evaluation failed. Please try again.')
      return { verdict: 'INCORRECT', feedback: 'AI evaluation failed. Please try again.' }
    } finally {
      setAiEvaluating(false)
    }
  }

  const saveToTopicProgress = async (questionId, studentAnswer, verdict, feedback, score) => {
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('email', user.email)
        .single()
      
      if (userData) {
        await supabase.from('topic_progress').insert([{
          student_id: userData.id,
          topic_name: topicSlug,
          question_id: questionId,
          student_answer: studentAnswer,
          ai_verdict: verdict,
          ai_feedback: feedback,
          score: score,
          completed: verdict === 'CORRECT'
        }])
      }
    } catch (error) {
      console.error('Error saving to topic_progress:', error)
    }
  }

  const handleFlagForReview = async () => {
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('id')
        .eq('email', user.email)
        .single()
      
      if (userData) {
        await supabase
          .from('topic_progress')
          .update({ flagged_for_review: true })
          .eq('student_id', userData.id)
          .eq('question_id', currentQ.id)
        
        setShowFlagConfirmation(true)
        setTimeout(() => setShowFlagConfirmation(false), 3000)
      }
    } catch (error) {
      console.error('Error flagging for review:', error)
    }
  }

  const handleSubmit = async () => {
    let userAnswer = ''
    let correct = false

    const questionType = currentQ.question_type || 'mcq'
    const hasOptions = currentQ.has_options !== false

    if (questionType === 'mcq' && hasOptions) {
      if (selectedAnswer === null) return
      const answerMap = { 0: 'A', 1: 'B', 2: 'C', 3: 'D' }
      userAnswer = answerMap[selectedAnswer]
      correct = userAnswer === currentQ.correct_answer
    } else if (questionType === 'rearrange') {
      const currentOrder = rearrangedItems.map((_, index) => index + 1).join(',')
      userAnswer = currentOrder
      correct = currentOrder === currentQ.correct_order
    } else if (questionType === 'fill_blank') {
      if (!fillBlankAnswer.trim()) return
      userAnswer = fillBlankAnswer.trim()
      correct = userAnswer.toLowerCase() === currentQ.correct_answer.toLowerCase()
    } else if (questionType === 'find_error') {
      if (!findErrorAnswer.trim()) return
      userAnswer = findErrorAnswer.trim()
      correct = userAnswer.toLowerCase() === currentQ.correct_fix.toLowerCase()
    } else if (!hasOptions) {
      // Open-ended question - use AI evaluation
      if (!openEndedAnswer.trim()) return
      userAnswer = openEndedAnswer.trim()
      
      const { verdict, feedback } = await evaluateWithAI(currentQ.question, userAnswer)
      correct = verdict === 'CORRECT'
      
      // Save to topic_progress
      await saveToTopicProgress(currentQ.id, userAnswer, verdict, feedback, correct ? 1 : 0)
    }

    setIsCorrect(correct)
    setShowFeedback(true)

    if (correct) {
      const newScore = score + 1
      const newTotalXP = totalXP + xpReward
      setScore(newScore)
      setTotalXP(newTotalXP)
    }

    setAnswers([...answers, {
      questionId: currentQ.id,
      question: currentQ.question,
      questionType: questionType,
      userAnswer,
      correctAnswer: currentQ.correct_answer || currentQ.correct_order || currentQ.correct_fix,
      correct,
      difficulty: currentQ.difficulty,
      xpEarned: correct ? xpReward : 0,
      aiVerdict: aiVerdict,
      aiFeedback: aiFeedback
    }])
  }

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
      setSelectedAnswer(null)
      setShowFeedback(false)
      setFillBlankAnswer('')
      setFindErrorAnswer('')
    } else {
      setShowResults(true)
      addXP(totalXP)
    }
  }

  const handleBackToMap = () => {
    navigate('/map', { state: user })
  }

  if (showResults) {
    const correctCount = answers.filter(a => a.correct).length

    return (
      <div className="min-h-screen w-full bg-[#FFFDE7] flex flex-col">
        <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 flex flex-col">
          <section className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">
              Practice Complete!
            </h1>
          </section>

          <section className="bg-white rounded-xl p-6 shadow-sm mb-6">
            <div className="text-center mb-4">
              <p className="text-4xl font-bold text-gray-800">{correctCount}/{questions.length}</p>
              <p className="text-gray-600 mt-2">Correct Answers</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">+{totalXP} XP</p>
            </div>
          </section>

          <section className="bg-white rounded-xl p-6 shadow-sm mb-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Question Breakdown</h2>
            <div className="space-y-3">
              {answers.map((answer, index) => (
                <div key={index} className={`p-3 rounded-lg border ${answer.correct ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm font-medium text-gray-800 flex-1">{answer.question}</p>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getDifficultyBadgeClass(answer.difficulty)}`}>
                      {getDifficultyEmoji(answer.difficulty)} {answer.difficulty}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600">
                    <span>Your answer: {answer.userAnswer}</span>
                    <span className="mx-2">|</span>
                    <span className={answer.correct ? 'text-green-600' : 'text-red-600'}>
                      Correct: {answer.correctAnswer}
                    </span>
                    {answer.correct && <span className="ml-2 text-green-600 font-semibold">+{answer.xpEarned} XP</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>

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
            <span className="text-lg font-bold text-gray-800">{score}/{questions.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-green-600">+{totalXP} XP</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-6 flex flex-col">
        <section className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F5A623]">Practice Mode</h1>
          <p className="mt-1 text-lg text-gray-700 font-semibold">
            Question {currentQuestion + 1} of {questions.length}
          </p>
        </section>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">
              Progress
            </span>
            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getDifficultyBadgeClass(currentQ.difficulty)}`}>
              {getDifficultyEmoji(currentQ.difficulty)} {currentQ.difficulty} (+{xpReward} XP)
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

          {/* MCQ Question Type */}
          {(!currentQ.question_type || currentQ.question_type === 'mcq') && (
            <div className="space-y-3">
              {['option_a', 'option_b', 'option_c', 'option_d'].map((optionKey, index) => {
                const optionText = currentQ[optionKey]
                const optionLetter = String.fromCharCode(65 + index)
                
                let buttonClass = 'border-gray-200 bg-white hover:border-gray-300'
                if (showFeedback) {
                  if (optionLetter === currentQ.correct_answer) {
                    buttonClass = 'border-green-500 bg-green-50'
                  } else if (selectedAnswer === index && !isCorrect) {
                    buttonClass = 'border-red-500 bg-red-50'
                  }
                } else if (selectedAnswer === index) {
                  buttonClass = 'border-[#185FA5] bg-[#185FA5]/10'
                }

                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => !showFeedback && handleAnswerSelect(index)}
                    disabled={showFeedback}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                      showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'
                    } ${buttonClass}`}
                  >
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 text-sm font-bold mr-3">
                      {optionLetter}
                    </span>
                    <span className="text-gray-800">{optionText}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Rearrange Question Type */}
          {currentQ.question_type === 'rearrange' && (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 mb-3">Drag and drop to arrange in correct order:</p>
              {rearrangedItems.map((item, index) => (
                <div
                  key={item.id}
                  draggable={!showFeedback}
                  onDragStart={(e) => !showFeedback && e.dataTransfer.setData('dragIndex', index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    if (!showFeedback) {
                      const dragIndex = parseInt(e.dataTransfer.getData('dragIndex'))
                      handleRearrangeDrop(dragIndex, index)
                    }
                  }}
                  className={`p-4 rounded-xl border-2 cursor-move transition-all ${
                    showFeedback ? 'cursor-not-allowed border-gray-200 bg-gray-50' : 'border-gray-200 bg-white hover:border-[#F5A623]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#F5A623] text-white text-sm font-bold">
                      {index + 1}
                    </span>
                    <span className="text-gray-800">{item.text}</span>
                  </div>
                </div>
              ))}
              {showFeedback && (
                <div className={`mt-4 p-3 rounded-lg border ${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <p className="text-sm font-semibold text-gray-700">
                    Correct order: {currentQ.correct_order}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Fill Blank Question Type */}
          {currentQ.question_type === 'fill_blank' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Your Answer
                </label>
                <input
                  type="text"
                  value={fillBlankAnswer}
                  onChange={(e) => setFillBlankAnswer(e.target.value)}
                  disabled={showFeedback}
                  placeholder="Enter your answer..."
                  className={`w-full px-4 py-3 border rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent ${
                    showFeedback ? (isCorrect ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50') : 'border-gray-300'
                  } ${showFeedback ? 'cursor-not-allowed' : ''}`}
                />
              </div>
              {showFeedback && !isCorrect && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-sm font-semibold text-red-700">
                    Correct answer: {currentQ.correct_answer}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Find Error Question Type */}
          {currentQ.question_type === 'find_error' && (
            <div className="space-y-4">
              <div className="bg-gray-900 rounded-xl p-4 overflow-x-auto">
                <pre className="font-mono text-sm text-green-400 leading-relaxed whitespace-pre-wrap">
                  {currentQ.code_with_bug}
                </pre>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Your Fix
                </label>
                <input
                  type="text"
                  value={findErrorAnswer}
                  onChange={(e) => setFindErrorAnswer(e.target.value)}
                  disabled={showFeedback}
                  placeholder="Enter the correct fix..."
                  className={`w-full px-4 py-3 border rounded-lg text-gray-800 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent ${
                    showFeedback ? (isCorrect ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50') : 'border-gray-300'
                  } ${showFeedback ? 'cursor-not-allowed' : ''}`}
                />
              </div>
              {showFeedback && !isCorrect && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-sm font-semibold text-red-700">
                    Correct fix: {currentQ.correct_fix}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Open-ended Question Type (no options) */}
          {(!currentQ.question_type || currentQ.question_type === 'mcq') && currentQ.has_options === false && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Your Answer
                </label>
                <textarea
                  value={openEndedAnswer}
                  onChange={(e) => setOpenEndedAnswer(e.target.value)}
                  disabled={showFeedback || aiEvaluating}
                  placeholder="Type your answer or code here..."
                  rows={6}
                  className={`w-full px-4 py-3 border rounded-lg text-gray-800 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5] focus:border-transparent ${
                    showFeedback ? (isCorrect ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50') : 'border-gray-300'
                  } ${showFeedback || aiEvaluating ? 'cursor-not-allowed' : ''}`}
                />
              </div>
              {aiEvaluating && (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#185FA5]"></div>
                  <span className="ml-3 text-sm text-gray-600">AI is evaluating your answer...</span>
                </div>
              )}
              {showFeedback && aiFeedback && (
                <div className={`p-3 rounded-lg border ${isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                  <p className="text-sm font-semibold text-gray-700 mb-1">
                    AI Feedback: {aiFeedback}
                  </p>
                  {!isCorrect && (
                    <p className="text-sm text-gray-600 mt-2">
                      Consider reviewing the topic and trying again.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {showFeedback && (
          <div className={`mt-6 p-4 rounded-xl border ${isCorrect ? 'bg-green-100 border-green-300' : 'bg-red-100 border-red-300'}`}>
            <p className={`font-bold ${isCorrect ? 'text-green-700' : 'text-red-600'}`}>
              {isCorrect ? `Correct! +${xpReward} XP` : 'Wrong!'}
            </p>
            {showFlagConfirmation && (
              <p className="text-sm text-blue-600 mt-2 font-semibold">
                ✓ Flagged for professor review
              </p>
            )}
          </div>
        )}

        {showFeedback && !isCorrect && aiVerdict && (
          <button
            type="button"
            onClick={handleFlagForReview}
            disabled={showFlagConfirmation}
            className="mt-3 w-full py-2 border-2 border-orange-400 text-orange-600 font-semibold rounded-lg hover:bg-orange-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            Flag this for review
          </button>
        )}

        <section className="mt-8 pb-6">
          {!showFeedback ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={
                aiEvaluating ||
                (currentQ.question_type === 'mcq' && currentQ.has_options !== false && selectedAnswer === null) ||
                (currentQ.question_type === 'rearrange' && rearrangedItems.length === 0) ||
                (currentQ.question_type === 'fill_blank' && !fillBlankAnswer.trim()) ||
                (currentQ.question_type === 'find_error' && !findErrorAnswer.trim()) ||
                ((!currentQ.question_type || currentQ.question_type === 'mcq') && currentQ.has_options === false && !openEndedAnswer.trim())
              }
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              {aiEvaluating ? 'Evaluating...' : 'Submit Answer'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-3.5 bg-[#185FA5] text-white font-semibold rounded-xl hover:bg-[#144a85] transition-colors text-sm sm:text-base"
            >
              {currentQuestion < questions.length - 1 ? 'Next Question' : 'See Results'}
            </button>
          )}
        </section>
      </main>
    </div>
  )
}

export default PracticeMode
