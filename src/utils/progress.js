const MODULE_1_TOPICS = [
  'sequence-selection-repetition',
  'expressions-logic',
  'selection-conditions',
  'variables-data-organization',
]

const MODULE_2_TOPICS = [
  'python-syntax',
  'variables-data-types',
  'functions',
  'loops',
  'recursion',
]

function storageKey(email) {
  return `learnquest_progress_${email}`
}

export function getCompletedTopics(email) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(email))) || []
  } catch {
    return []
  }
}

export function markTopicComplete(email, topicSlug) {
  if (!email || !topicSlug) return

  const completed = getCompletedTopics(email)
  if (!completed.includes(topicSlug)) {
    completed.push(topicSlug)
    localStorage.setItem(storageKey(email), JSON.stringify(completed))
  }
}

export function isTopicCompleted(email, topicSlug) {
  return getCompletedTopics(email).includes(topicSlug)
}

export function isModule1Complete(email) {
  const completed = getCompletedTopics(email)
  return MODULE_1_TOPICS.every((slug) => completed.includes(slug))
}

export function isModule2Unlocked(email) {
  return isModule1Complete(email)
}

export function isModule2Complete(email) {
  const completed = getCompletedTopics(email)
  return MODULE_2_TOPICS.every((slug) => completed.includes(slug))
}

export function isModule3Unlocked(email) {
  return isModule2Complete(email)
}

export function isBossBattleUnlocked(moduleId, email) {
  if (moduleId === 1) return isModule1Complete(email)
  if (moduleId === 2) return isModule2Complete(email)
  if (moduleId === 3) {
    const MODULE_3_TOPICS = ['oop', 'errors-debugging', 'file-handling', 'python-packages']
    const completed = getCompletedTopics(email)
    return MODULE_3_TOPICS.every((slug) => completed.includes(slug))
  }
  return false
}

export function markBossDefeated(email, moduleId) {
  const key = `learnquest_boss_${email}`
  try {
    const defeated = JSON.parse(localStorage.getItem(key)) || []
    if (!defeated.includes(moduleId)) {
      defeated.push(moduleId)
      localStorage.setItem(key, JSON.stringify(defeated))
    }
  } catch {
    localStorage.setItem(key, JSON.stringify([moduleId]))
  }
}

export function isBossDefeated(email, moduleId) {
  const key = `learnquest_boss_${email}`
  try {
    const defeated = JSON.parse(localStorage.getItem(key)) || []
    return defeated.includes(moduleId)
  } catch {
    return false
  }
}

// Module deadline functions
export function getModuleStartDate(email, moduleId) {
  const key = `learnquest_module${moduleId}_start_${email}`
  try {
    const date = localStorage.getItem(key)
    return date ? new Date(date) : null
  } catch {
    return null
  }
}

export function setModuleStartDate(email, moduleId) {
  const key = `learnquest_module${moduleId}_start_${email}`
  const existingDate = getModuleStartDate(email, moduleId)
  if (!existingDate) {
    localStorage.setItem(key, new Date().toISOString())
  }
}

export function getModuleDeadline(email, moduleId) {
  const startDate = getModuleStartDate(email, moduleId)
  if (!startDate) return null
  const deadline = new Date(startDate)
  deadline.setDate(deadline.getDate() + 7) // 7 days from start
  return deadline
}

export function getDaysUntilDeadline(email, moduleId) {
  const deadline = getModuleDeadline(email, moduleId)
  if (!deadline) return null
  const now = new Date()
  const diffTime = deadline - now
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

export function isModuleOverdue(email, moduleId) {
  const daysUntil = getDaysUntilDeadline(email, moduleId)
  return daysUntil !== null && daysUntil < 0
}

export function getDeadlineStatus(email, moduleId) {
  const daysUntil = getDaysUntilDeadline(email, moduleId)
  if (daysUntil === null) return { status: 'not_started', label: 'Not Started', color: 'gray' }
  if (daysUntil < 0) return { status: 'overdue', label: 'Overdue', color: 'red' }
  if (daysUntil <= 2) return { status: 'due_soon', label: 'Due Soon', color: 'yellow' }
  return { status: 'on_track', label: 'On Track', color: 'green' }
}

export { MODULE_1_TOPICS, MODULE_2_TOPICS }
