import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import StudentBottomNav from '../components/StudentBottomNav'

function getLeague(rank) {
  if (rank >= 1 && rank <= 3) return { name: 'Legend League', gradient: 'from-purple-500 to-purple-700', bg: 'bg-purple-100', border: 'border-purple-300' }
  if (rank >= 4 && rank <= 10) return { name: 'Gold League', gradient: 'from-yellow-400 to-yellow-600', bg: 'bg-yellow-100', border: 'border-yellow-300' }
  if (rank >= 11 && rank <= 20) return { name: 'Silver League', gradient: 'from-gray-400 to-gray-600', bg: 'bg-gray-100', border: 'border-gray-300' }
  return { name: 'Bronze League', gradient: 'from-orange-400 to-orange-600', bg: 'bg-orange-100', border: 'border-orange-300' }
}

function ScoreboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  const [currentXP, setCurrentXP] = useState(() => {
    const savedXP = localStorage.getItem('learnquest_xp')
    return savedXP ? parseInt(savedXP) : 0
  })
  const [highestXP, setHighestXP] = useState(() => {
    const saved = localStorage.getItem('learnquest_highest_xp')
    return saved ? parseInt(saved) : currentXP
  })
  const [thisWeekXP, setThisWeekXP] = useState(150)
  const [lastWeekXP, setLastWeekXP] = useState(100)
  const [animatedXP, setAnimatedXP] = useState(0)
  const [animatedRank, setAnimatedRank] = useState(0)

  // Dummy data
  const currentRank = 4
  const totalStudents = 45
  const league = getLeague(currentRank)
  const nextRankXP = currentXP + 200

  const spotlightAchievements = [
    { icon: '⚡', title: 'Sprint King', description: '7 sprints done' },
    { icon: '🔥', title: 'Streak King', description: '14 day streak' },
    { icon: '📈', title: 'Most Improved', description: '+300 XP' },
  ]

  const userSpotlight = 'Sprint King' // Dummy: user won Sprint King

  const weeklyChange = thisWeekXP - lastWeekXP
  const isImproving = weeklyChange >= 0

  useEffect(() => {
    if (currentXP > highestXP) {
      setHighestXP(currentXP)
      localStorage.setItem('learnquest_highest_xp', currentXP.toString())
    }
  }, [currentXP, highestXP])

  // Count-up animation
  useEffect(() => {
    const xpDuration = 1000
    const rankDuration = 800
    const xpSteps = 30
    const rankSteps = 20
    
    let xpStep = 0
    let rankStep = 0
    
    const xpInterval = setInterval(() => {
      xpStep++
      const progress = xpStep / xpSteps
      setAnimatedXP(Math.floor(currentXP * progress))
      if (xpStep >= xpSteps) {
        clearInterval(xpInterval)
        setAnimatedXP(currentXP)
      }
    }, xpDuration / xpSteps)
    
    const rankInterval = setInterval(() => {
      rankStep++
      const progress = rankStep / rankSteps
      setAnimatedRank(Math.floor(currentRank * progress))
      if (rankStep >= rankSteps) {
        clearInterval(rankInterval)
        setAnimatedRank(currentRank)
      }
    }, rankDuration / rankSteps)
    
    return () => {
      clearInterval(xpInterval)
      clearInterval(rankInterval)
    }
  }, [currentXP, currentRank])

  const handleLogout = () => {
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#F0F4F8] via-[#E8F5E9] to-[#F0F4F8] flex flex-col relative overflow-hidden">
      {/* Decorative background pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-20 left-10 w-40 h-40 bg-[#4CAF50]/10 rounded-full blur-3xl"></div>
        <div className="absolute top-40 right-20 w-48 h-48 bg-[#7ED321]/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-40 left-1/3 w-44 h-44 bg-[#F5C842]/10 rounded-full blur-3xl"></div>
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <span className="text-xl sm:text-2xl font-bold text-[#4CAF50] shrink-0">
            LearnQuest
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 text-sm bg-[#4CAF50] text-white font-semibold rounded-lg hover:bg-[#388E3C] transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-24 space-y-6 relative z-10">
        {/* Top Section */}
        <section className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2D3436] mb-2">
            Scoreboard
          </h1>
          <p className="text-[#636E72] font-medium">Your Performance Overview</p>
        </section>

        {/* Rank Card - Hero */}
        <section className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 sm:p-12 relative overflow-hidden">
          {/* Decorative background elements */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-[#4CAF50]/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-gradient-to-br from-[#7ED321]/10 to-transparent rounded-full translate-y-1/2 -translate-x-1/2"></div>
          
          <div className="text-center relative z-10">
            {/* Trophy icon */}
            <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-[#F5C842] to-[#FFA726] rounded-full shadow-lg mb-6">
              <span className="text-4xl sm:text-5xl">🏆</span>
            </div>
            
            {/* Large rank number */}
            <div className="text-[60px] sm:text-[70px] font-bold text-[#4CAF50] mb-2 leading-none">
              #{animatedRank}
            </div>
            <p className="text-[#636E72] text-lg sm:text-xl font-medium mb-6">
              out of {totalStudents} students
            </p>
            
            {/* League badge pill */}
            <div className={`inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r ${league.gradient} text-white font-bold text-lg shadow-xl hover:shadow-2xl transition-shadow`}>
              <span className="text-2xl">🎖️</span>
              <span>{league.name}</span>
            </div>
          </div>
        </section>

        {/* Stats Row */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">⭐</span>
              <p className="text-xs sm:text-sm text-[#636E72] font-medium">Your XP</p>
            </div>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#4CAF50]">{animatedXP}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">📅</span>
              <p className="text-xs sm:text-sm text-[#636E72] font-medium">This Week</p>
            </div>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#7ED321]">+{thisWeekXP}</p>
          </div>
          <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-5 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">🎯</span>
              <p className="text-xs sm:text-sm text-[#636E72] font-medium">Next Rank</p>
            </div>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#2D3436]">{nextRankXP} XP</p>
          </div>
        </section>

        {/* Progress to Next Rank */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] flex items-center gap-2">
              <span className="text-2xl">📊</span>
              Progress to Next Rank
            </h2>
            <span className="text-sm sm:text-base text-[#636E72] font-semibold bg-[#E8F5E9] px-4 py-2 rounded-full">
              {nextRankXP - currentXP} XP to go
            </span>
          </div>
          <div className="relative">
            <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden shadow-inner">
              <div 
                className="h-full bg-gradient-to-r from-[#4CAF50] via-[#7ED321] to-[#9CCC65] rounded-full transition-all duration-1000 ease-out shadow-md"
                style={{ width: `${Math.min((currentXP / nextRankXP) * 100, 100)}%` }}
              ></div>
            </div>
            {/* Progress percentage label */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-sm font-bold text-white drop-shadow-md">
              {Math.round((currentXP / nextRankXP) * 100)}%
            </div>
          </div>
        </section>

        {/* Personal Best */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8">
          <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] mb-6 flex items-center gap-2">
            <span className="text-2xl">🏅</span>
            Personal Best
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#E8F5E9] to-[#C8E6C9] rounded-2xl p-5 sm:p-6 border-2 border-[#4CAF50]/30 shadow-md hover:shadow-lg transition-shadow">
              <div className="absolute top-0 right-0 w-16 h-16 bg-[#4CAF50]/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">📈</span>
                  <p className="text-sm text-[#636E72] font-medium">Highest XP</p>
                </div>
                <p className="mt-2 text-3xl font-bold text-[#4CAF50]">{highestXP}</p>
              </div>
            </div>
            <div className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 border-2 shadow-md hover:shadow-lg transition-shadow ${
              isImproving 
                ? 'bg-gradient-to-br from-[#E8F5E9] to-[#C8E6C9] border-[#4CAF50]/30' 
                : 'bg-gradient-to-br from-red-50 to-red-100 border-red-200'
            }`}>
              <div className={`absolute top-0 right-0 w-16 h-16 rounded-full -translate-y-1/2 translate-x-1/2 ${
                isImproving ? 'bg-[#4CAF50]/10' : 'bg-red-200/20'
              }`}></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">📊</span>
                  <p className="text-sm text-[#636E72] font-medium">Weekly Change</p>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${
                    isImproving ? 'bg-[#4CAF50] text-white' : 'bg-red-500 text-white'
                  }`}>
                    {isImproving ? '↑' : '↓'}
                  </div>
                  <p className={`text-3xl font-bold ${isImproving ? 'text-[#4CAF50]' : 'text-red-500'}`}>
                    {isImproving ? '+' : ''}{weeklyChange}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Spotlight Section */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sm:p-8">
          <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] mb-6 flex items-center gap-2">
            <span className="text-2xl">🌟</span>
            This Week's Stars
          </h2>
          
          {userSpotlight && (
            <div className="mb-6 p-5 bg-gradient-to-r from-[#F5C842] via-[#FFA726] to-[#FFB74D] rounded-2xl shadow-xl animate-pulse">
              <div className="flex items-center justify-center gap-2">
                <span className="text-3xl">🏆</span>
                <p className="text-center font-bold text-white text-lg">
                  You won {userSpotlight}!
                </p>
                <span className="text-3xl">🏆</span>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {spotlightAchievements.map((achievement, index) => {
              const isWinner = achievement.title === userSpotlight
              const gradientColors = [
                'from-[#FF6B6B] to-[#EE5A5A]',
                'from-[#4ECDC4] to-[#44A08D]',
                'from-[#A8E6CF] to-[#88D8B0]'
              ]
              return (
                <div
                  key={index}
                  className={`relative overflow-hidden rounded-2xl p-5 sm:p-6 border-2 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${
                    isWinner 
                      ? 'bg-gradient-to-br from-[#F5C842]/30 to-[#FFA726]/30 border-[#F5C842] shadow-xl' 
                      : `bg-gradient-to-br ${gradientColors[index]} border-transparent`
                  }`}
                >
                  {/* Decorative background icon */}
                  <div className="absolute top-2 right-2 opacity-10">
                    <span className="text-5xl">{achievement.icon}</span>
                  </div>
                  
                  {/* Icon badge */}
                  <div className={`relative z-10 w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg ${
                    isWinner 
                      ? 'bg-gradient-to-br from-[#F5C842] to-[#FFA726]' 
                      : `bg-gradient-to-br ${gradientColors[index]}`
                  }`}>
                    <span className="text-3xl">{achievement.icon}</span>
                  </div>
                  
                  <div className="relative z-10">
                    <p className={`font-bold text-[#2D3436] text-base sm:text-lg mb-1 ${isWinner ? 'text-[#F5C842]' : ''}`}>
                      {achievement.title}
                    </p>
                    <p className="text-sm text-[#636E72]">{achievement.description}</p>
                    {isWinner && (
                      <div className="mt-2 flex items-center gap-1">
                        <span className="text-[#F5C842]">👑</span>
                        <span className="text-xs font-semibold text-[#F5C842]">Winner</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      <StudentBottomNav active="Scoreboard" user={user} />
    </div>
  )
}

export default ScoreboardPage
