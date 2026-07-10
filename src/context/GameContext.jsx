import { createContext, useContext, useState, useEffect } from 'react'

const GameContext = createContext(null)

const LEVEL_THRESHOLDS = [
  { level: 1, name: 'Beginner', minXP: 0, maxXP: 499 },
  { level: 2, name: 'Scholar', minXP: 500, maxXP: 999 },
  { level: 3, name: 'Expert', minXP: 1000, maxXP: 1999 },
  { level: 4, name: 'Master', minXP: 2000, maxXP: 2999 },
  { level: 5, name: 'Legend', minXP: 3000, maxXP: Infinity },
]

const STREAK_BONUSES = [
  { days: 3, bonusXP: 30 },
  { days: 7, bonusXP: 50 },
  { days: 14, bonusXP: 100 },
  { days: 30, bonusXP: 200 },
]

function getLevelFromXP(xp) {
  for (const threshold of LEVEL_THRESHOLDS) {
    if (xp >= threshold.minXP && xp <= threshold.maxXP) {
      return threshold
    }
  }
  return LEVEL_THRESHOLDS[0]
}

function getXPForGameScore(score, totalQuestions) {
  if (totalQuestions === 0) return 0
  
  const percentage = score / totalQuestions
  
  if (percentage >= 1) return 150
  if (percentage >= 0.8) return 100
  if (percentage >= 0.6) return 50
  return 20
}

function storageKey(email) {
  return `learnquest_xp_${email}`
}

function getXPPersistence(email) {
  try {
    const data = localStorage.getItem(storageKey(email))
    return data ? JSON.parse(data) : { xp: 0, level: LEVEL_THRESHOLDS[0] }
  } catch {
    return { xp: 0, level: LEVEL_THRESHOLDS[0] }
  }
}

function saveXPPersistence(email, xp, level) {
  try {
    localStorage.setItem(storageKey(email), JSON.stringify({ xp, level }))
  } catch (error) {
    console.error('Failed to save XP:', error)
  }
}

function getStreakData() {
  try {
    const streak = localStorage.getItem('learnquest_streak')
    const lastActive = localStorage.getItem('learnquest_last_active')
    return {
      streak: streak ? parseInt(streak) : 0,
      lastActive: lastActive ? new Date(lastActive) : null,
    }
  } catch {
    return { streak: 0, lastActive: null }
  }
}

function saveStreakData(streak, lastActive) {
  try {
    localStorage.setItem('learnquest_streak', streak.toString())
    localStorage.setItem('learnquest_last_active', lastActive.toISOString())
  } catch (error) {
    console.error('Failed to save streak:', error)
  }
}

function getMonsterData() {
  try {
    const lastCompleted = localStorage.getItem('learnquest_last_completed')
    const lastTopic = localStorage.getItem('learnquest_last_topic')
    const monsterActive = localStorage.getItem('learnquest_monster_active')
    return {
      lastCompleted: lastCompleted ? new Date(lastCompleted) : null,
      lastTopic: lastTopic || null,
      monsterActive: monsterActive === 'true',
    }
  } catch {
    return { lastCompleted: null, lastTopic: null, monsterActive: false }
  }
}

function saveMonsterData(lastCompleted, lastTopic, monsterActive) {
  try {
    if (lastCompleted) {
      localStorage.setItem('learnquest_last_completed', lastCompleted.toISOString())
    }
    if (lastTopic) {
      localStorage.setItem('learnquest_last_topic', lastTopic)
    }
    localStorage.setItem('learnquest_monster_active', monsterActive.toString())
  } catch (error) {
    console.error('Failed to save monster data:', error)
  }
}

function checkMonster() {
  const { lastCompleted, lastTopic, monsterActive } = getMonsterData()
  
  if (!lastCompleted || !lastTopic || monsterActive) {
    return { shouldShow: false, daysSince: 0, lastTopic: null }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const lastCompletedDate = new Date(lastCompleted)
  lastCompletedDate.setHours(0, 0, 0, 0)
  
  const diffTime = today - lastCompletedDate
  const daysSince = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  
  if (daysSince >= 2) {
    return { shouldShow: true, daysSince, lastTopic }
  }
  
  return { shouldShow: false, daysSince, lastTopic }
}

function checkStreak() {
  const { streak, lastActive } = getStreakData()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (!lastActive) {
    return { newStreak: 1, streakChanged: true, streakBroken: false, bonusXP: 0 }
  }

  const lastActiveDate = new Date(lastActive)
  lastActiveDate.setHours(0, 0, 0, 0)

  const diffTime = today - lastActiveDate
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return { newStreak: streak, streakChanged: false, streakBroken: false, bonusXP: 0 }
  }

  if (diffDays === 1) {
    const newStreak = streak + 1
    const bonusXP = STREAK_BONUSES.find((b) => b.days === newStreak)?.bonusXP || 0
    return { newStreak, streakChanged: true, streakBroken: false, bonusXP }
  }

  return { newStreak: 1, streakChanged: true, streakBroken: true, bonusXP: 0 }
}

export function GameProvider({ children, user }) {
  const [xp, setXP] = useState(() => {
    const savedXP = localStorage.getItem('learnquest_xp')
    return savedXP ? parseInt(savedXP) : 0
  })
  const [level, setLevel] = useState(() => {
    const savedXP = localStorage.getItem('learnquest_xp')
    const xpValue = savedXP ? parseInt(savedXP) : 0
    return getLevelFromXP(xpValue)
  })
  const [showXPPopup, setShowXPPopup] = useState(false)
  const [xpEarned, setXPEarned] = useState(0)
  const [leveledUp, setLeveledUp] = useState(false)
  const [previousLevel, setPreviousLevel] = useState(null)
  const [streak, setStreak] = useState(() => {
    const streakData = getStreakData()
    return streakData.streak
  })
  const [showStreakPopup, setShowStreakPopup] = useState(false)
  const [streakPopupData, setStreakPopupData] = useState(null)
  const [showMonsterModal, setShowMonsterModal] = useState(false)
  const [monsterData, setMonsterData] = useState(null)
  const [showXPPenalty, setShowXPPenalty] = useState(false)

  useEffect(() => {
    if (user?.email) {
      const data = getXPPersistence(user.email)
      setXP(data.xp)
      setLevel(data.level)
    }
  }, [user?.email])

  useEffect(() => {
    const streakResult = checkStreak()
    setStreak(streakResult.newStreak)
    saveStreakData(streakResult.newStreak, new Date())
    
    if (streakResult.streakChanged) {
      if (streakResult.bonusXP > 0) {
        const newXP = xp + streakResult.bonusXP
        const newLevel = getLevelFromXP(newXP)
        setXP(newXP)
        setLevel(newLevel)
        localStorage.setItem('learnquest_xp', newXP.toString())
        localStorage.setItem('learnquest_level', newLevel.level.toString())
      }
      
      setStreakPopupData({
        newStreak: streakResult.newStreak,
        streakBroken: streakResult.streakBroken,
        bonusXP: streakResult.bonusXP,
      })
      setShowStreakPopup(true)
      
      setTimeout(() => {
        setShowStreakPopup(false)
      }, 4000)
    }
  }, [])

  useEffect(() => {
    const monsterResult = checkMonster()
    if (monsterResult.shouldShow) {
      setMonsterData(monsterResult)
      setShowMonsterModal(true)
      
      if (monsterResult.daysSince >= 3) {
        const penaltyXP = 50
        const newXP = Math.max(0, xp - penaltyXP)
        const newLevel = getLevelFromXP(newXP)
        setXP(newXP)
        setLevel(newLevel)
        localStorage.setItem('learnquest_xp', newXP.toString())
        localStorage.setItem('learnquest_level', newLevel.level.toString())
        setShowXPPenalty(true)
        
        setTimeout(() => {
          setShowXPPenalty(false)
        }, 3000)
      }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('learnquest_xp', xp.toString())
    localStorage.setItem('learnquest_level', level.level.toString())
  }, [xp, level])

  const addXP = (amount) => {
    const newXP = xp + amount
    const newLevel = getLevelFromXP(newXP)
    const didLevelUp = newLevel.level > level.level
    
    setXP(newXP)
    setLevel(newLevel)
    
    if (user?.email) {
      saveXPPersistence(user.email, newXP, newLevel)
    }

    setXPEarned(amount)
    setLeveledUp(didLevelUp)
    setPreviousLevel(didLevelUp ? level : null)
    setShowXPPopup(true)

    setTimeout(() => {
      setShowXPPopup(false)
    }, 3000)
  }

  const getProgressToNextLevel = () => {
    if (level.level === 5) return 100
    
    const currentLevelMin = level.minXP
    const nextLevelMin = LEVEL_THRESHOLDS[level.level].minXP
    const progress = ((xp - currentLevelMin) / (nextLevelMin - currentLevelMin)) * 100
    
    return Math.min(100, Math.max(0, progress))
  }

  const getXPRemainingToNextLevel = () => {
    if (level.level === 5) return 0
    
    const nextLevelMin = LEVEL_THRESHOLDS[level.level].minXP
    return nextLevelMin - xp
  }

  const saveTopicCompletion = (topicName) => {
    saveMonsterData(new Date(), topicName, false)
  }

  const dismissMonster = () => {
    setShowMonsterModal(false)
    saveMonsterData(null, null, false)
  }

  const value = {
    xp,
    level,
    addXP,
    showXPPopup,
    xpEarned,
    leveledUp,
    previousLevel,
    hideXPPopup: () => setShowXPPopup(false),
    getProgressToNextLevel,
    getXPRemainingToNextLevel,
    getXPForGameScore,
    streak,
    showStreakPopup,
    streakPopupData,
    hideStreakPopup: () => setShowStreakPopup(false),
    showMonsterModal,
    monsterData,
    dismissMonster,
    saveTopicCompletion,
    showXPPenalty,
  }

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame() {
  const context = useContext(GameContext)
  if (!context) {
    throw new Error('useGame must be used within a GameProvider')
  }
  return context
}

export default GameContext
