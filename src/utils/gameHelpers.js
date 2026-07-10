import { markTopicComplete } from './progress'

export function completeGame(navigate, user, topicSlug, topicName) {
  if (topicSlug) {
    markTopicComplete(user.email, topicSlug)
  }

  // Save monster data (last completed date and topic name)
  if (topicName) {
    try {
      localStorage.setItem('learnquest_last_completed', new Date().toISOString())
      localStorage.setItem('learnquest_last_topic', topicName)
      localStorage.setItem('learnquest_monster_active', 'false')
    } catch (error) {
      console.error('Failed to save monster data:', error)
    }
  }

  setTimeout(() => {
    navigate('/map', { state: user })
  }, 2000)
}
