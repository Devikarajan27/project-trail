// Fisher-Yates shuffle algorithm for true random shuffling
export function shuffleArray(array) {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// Randomly select n items from an array
export function selectRandomItems(array, count) {
  const shuffled = shuffleArray(array)
  return shuffled.slice(0, Math.min(count, array.length))
}

// Practice Mode: Select questions by difficulty
// 3 low, 3 medium, 2 high = 8 total questions
export function selectPracticeQuestions(allQuestions) {
  const lowQuestions = allQuestions.filter(q => q.difficulty === 'low')
  const mediumQuestions = allQuestions.filter(q => q.difficulty === 'medium')
  const highQuestions = allQuestions.filter(q => q.difficulty === 'high')

  const selectedLow = selectRandomItems(lowQuestions, 3)
  const selectedMedium = selectRandomItems(mediumQuestions, 3)
  const selectedHigh = selectRandomItems(highQuestions, 2)

  const combined = [...selectedLow, ...selectedMedium, ...selectedHigh]
  return shuffleArray(combined)
}

// Exam/Boss Battle Mode: Select questions by topic
// 3 questions per topic, then shuffle all
export function selectExamQuestions(allQuestions, topics) {
  const selectedQuestions = []

  topics.forEach(topic => {
    const topicQuestions = allQuestions.filter(q => q.topic === topic)
    const selected = selectRandomItems(topicQuestions, 3)
    selectedQuestions.push(...selected)
  })

  return shuffleArray(selectedQuestions)
}

// Get XP reward based on difficulty
export function getXPReward(difficulty) {
  switch (difficulty.toLowerCase()) {
    case 'low':
      return 10
    case 'medium':
      return 20
    case 'high':
      return 30
    default:
      return 10
  }
}

// Get difficulty badge color
export function getDifficultyBadgeClass(difficulty) {
  switch (difficulty.toLowerCase()) {
    case 'low':
      return 'bg-green-100 text-green-700'
    case 'medium':
      return 'bg-yellow-100 text-yellow-700'
    case 'high':
      return 'bg-red-100 text-red-700'
    default:
      return 'bg-gray-100 text-gray-700'
  }
}

// Get difficulty emoji
export function getDifficultyEmoji(difficulty) {
  switch (difficulty.toLowerCase()) {
    case 'low':
      return '🟢'
    case 'medium':
      return '🟡'
    case 'high':
      return '🔴'
    default:
      return '⚪'
  }
}
