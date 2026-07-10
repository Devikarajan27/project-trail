export function getCombinedQuestions(defaultQuestions, topicName) {
  try {
    const aiQuestionsKey = `learnquest_ai_questions_${topicName}`
    const aiQuestions = JSON.parse(localStorage.getItem(aiQuestionsKey) || '[]')
    
    const combined = [...defaultQuestions, ...aiQuestions]
    
    // Shuffle and pick 8 random questions
    const shuffled = combined.sort(() => Math.random() - 0.5)
    return shuffled.slice(0, 8)
  } catch (error) {
    console.error('Failed to load AI questions:', error)
    return defaultQuestions.slice(0, 8)
  }
}
