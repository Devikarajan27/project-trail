import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import StudentBottomNav from '../components/StudentBottomNav'
import {
  isModule1Complete,
  isModule2Unlocked,
  isModule3Unlocked,
  isBossBattleUnlocked,
  isBossDefeated,
  isTopicCompleted,
} from '../utils/progress'
import supabase from '../supabase'

console.log('WorldMap loading')

const WORLD_MODULES = [
  {
    id: 1,
    title: 'Problem Solving',
    topics: [
      {
        slug: 'sequence-selection-repetition',
        name: 'Sequence, Selection, Repetition',
        game: 'Fix the Flow',
      },
      {
        slug: 'expressions-logic',
        name: 'Expressions & Logic',
        game: 'Predict the Output',
      },
      {
        slug: 'selection-conditions',
        name: 'Selection & Conditions',
        game: 'Which Path?',
      },
      {
        slug: 'variables-data-organization',
        name: 'Variables & Data Organization',
        game: 'Name That Variable',
      },
    ],
    boss: { name: 'Algorithm Master' },
  },
  {
    id: 2,
    title: 'Basics of Python',
    topics: [
      { slug: 'python-syntax', name: 'Python Syntax & Basic Structure', game: 'Debug or Die' },
      {
        slug: 'variables-data-types',
        name: 'Variables & Data Types',
        game: 'Type Sorting Challenge',
      },
      { slug: 'functions', name: 'Functions', game: 'Function Builder' },
      { slug: 'loops', name: 'Loops & Iterations', game: 'Loop Tracer' },
      { slug: 'recursion', name: 'Recursion', game: 'Recursion Unravel' },
    ],
    boss: { name: 'Recursion Dragon' },
  },
  {
    id: 3,
    title: 'Advanced Concepts',
    topics: [
      { slug: 'oop', name: 'Object Oriented Programming', game: 'Build the Class' },
      { slug: 'errors-debugging', name: 'Errors & Debugging', game: 'Error Hunter' },
      { slug: 'file-handling', name: 'Reading & Writing Data', game: 'Real World Mission' },
      { slug: 'python-packages', name: 'Python Packages', game: 'Package Quest' },
    ],
    boss: { name: 'The Final Program' },
  },
]

function WorldMapPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state
  const [courseCompleted, setCourseCompleted] = useState(false)

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  useEffect(() => {
    // Check if course is completed
    const checkCourseCompletion = async () => {
      try {
        const { data: userData } = await supabase
          .from('users')
          .select('course_completed')
          .eq('email', user.email)
          .single()
        
        if (userData) {
          setCourseCompleted(userData.course_completed || false)
        }
      } catch (error) {
        console.error('Error checking course completion:', error)
      }
    }
    checkCourseCompletion()
  }, [user.email])

  const module2Unlocked = courseCompleted || isModule2Unlocked(user.email)
  const module3Unlocked = courseCompleted || isModule3Unlocked(user.email)
  const module1Complete = courseCompleted || isModule1Complete(user.email)

  const handleBossBattle = (moduleId) => {
    navigate('/boss-battle', { state: { user, moduleId } })
  }

  const isModuleUnlocked = (moduleId) => {
    if (courseCompleted) return true
    if (moduleId === 1) return true
    if (moduleId === 2) return module2Unlocked
    if (moduleId === 3) return module3Unlocked
    return false
  }

  const isTopicAccessible = (moduleId, topicSlug) => {
    if (courseCompleted) return true
    if (moduleId === 1) return true
    if (moduleId === 2) return module2Unlocked
    if (moduleId === 3) return module3Unlocked
    return false
  }

  const handleLogout = () => {
    navigate('/login', { replace: true })
  }

  const handleModuleClick = (module) => {
    if (!isModuleUnlocked(module.id)) {
      alert('Complete previous module first')
      return
    }
    navigate('/module-games', { state: { user, moduleId: module.id } })
  }

  const handleTopicClick = (module, topic) => {
    if (!isTopicAccessible(module.id, topic.slug)) return

    navigate('/topic', {
      state: {
        user,
        topicSlug: topic.slug,
        moduleName: module.title,
        topicName: topic.name,
      },
    })
  }

  return (
    <div className="min-h-screen w-full bg-[#F0F4F8] flex flex-col animate-fade-in">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white rounded-b-2xl shadow-md px-4 md:px-6 py-3 md:py-4">
        <div className="flex items-center justify-between">
          {/* Back Button */}
          <button
            type="button"
            onClick={() => navigate('/dashboard', { state: user })}
            className="w-8 h-8 md:w-10 md:h-10 bg-white rounded-full flex items-center justify-center text-[#4CAF50] text-lg md:text-xl shadow-md hover:bg-[#F0F4F8] transition-all"
          >
            ←
          </button>
          
          {/* World Map Heading */}
          <h1 className="text-lg md:text-2xl font-bold text-[#2D2D2D]">World Map</h1>
          
          {/* XP Counter Badge */}
          <div className="flex items-center gap-1 md:gap-2 bg-[#4CAF50] rounded-full px-3 py-1.5 md:px-4 md:py-2 shadow-md">
            <span className="text-white text-xs md:text-sm font-semibold">XP</span>
            <span className="text-white text-sm md:text-base font-bold">125</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 md:px-6 py-6 md:py-8 max-w-6xl mx-auto w-full">
        {/* Game Map Visualization */}
        <div className="relative min-h-[500px] md:min-h-[600px] overflow-x-auto">
          {/* SVG Path connecting modules */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
            <path
              d="M 100 100 Q 200 100 200 200 Q 200 300 300 300 Q 400 300 400 400 Q 400 500 500 500"
              fill="none"
              stroke="#4CAF50"
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.3"
            />
          </svg>
          
          {/* Module Nodes in zigzag layout */}
          <div className="relative min-w-[320px] md:min-w-0" style={{ zIndex: 10 }}>
            {WORLD_MODULES.map((module, index) => {
              const unlocked = isModuleUnlocked(module.id)
              const completed = module.id === 1 ? module1Complete : 
                               module.id === 2 ? module2Unlocked : module3Unlocked
              const completedTopics = module.topics.filter(topic => 
                isTopicCompleted(user.email, topic.slug)
              ).length
              const progressPercent = (completedTopics / module.topics.length) * 100
              
              // Zigzag positioning
              const isLeft = index % 2 === 0
              
              return (
                <div 
                  key={module.id} 
                  className="absolute transform -translate-y-1/2"
                  style={{ 
                    left: isLeft ? '80px' : 'auto',
                    right: isLeft ? 'auto' : '80px',
                    top: index === 0 ? '100px' : index === 1 ? '300px' : '500px'
                  }}
                >
                  <div 
                    className={`flex items-start gap-3 md:gap-4 cursor-pointer ${isLeft ? 'md:flex-row' : 'md:flex-row-reverse flex-col'}`}
                    onClick={() => handleModuleClick(module)}
                  >
                    {/* Module Circle Node */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleModuleClick(module)
                      }}
                      disabled={!unlocked}
                      className={`relative w-16 h-16 md:w-24 md:h-24 rounded-full flex items-center justify-center text-2xl md:text-4xl shadow-lg transition-all ${
                        completed
                          ? 'bg-gradient-to-br from-[#4CAF50] to-[#7ED321] text-white ring-2 md:ring-4 ring-[#4CAF50]/30'
                          : unlocked
                            ? 'bg-gradient-to-br from-[#4CAF50] to-[#7ED321] text-white ring-2 md:ring-4 ring-[#4CAF50]/20 animate-pulse'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {completed ? '✓' : unlocked ? '▶' : '🔒'}
                    </button>
                    
                    {/* Info Card */}
                    <div className={`bg-white rounded-2xl shadow-lg p-3 md:p-4 w-56 md:w-64 ${isLeft ? 'md:ml-4' : 'md:mr-4'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold text-[#636E72] uppercase">Module {module.id}</p>
                        <span className={`px-2 py-1 rounded-full text-[10px] md:text-xs font-semibold ${
                          completed ? 'bg-[#E8F5E9] text-[#4CAF50]' :
                          unlocked ? 'bg-[#FFF8E1] text-[#F5C842]' :
                          'bg-gray-100 text-gray-500'
                        }`}>
                          {completed ? 'Completed' : unlocked ? 'In Progress' : 'Locked'}
                        </span>
                      </div>
                      <h3 className="text-sm md:text-lg font-bold text-[#2D3436] mb-2">{module.title}</h3>
                      <p className="text-xs md:text-sm text-[#636E72] mb-3">{completedTopics}/{module.topics.length} topics complete</p>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="h-full bg-gradient-to-r from-[#4CAF50] to-[#7ED321] rounded-full transition-all duration-500"
                          style={{ width: `${progressPercent}%` }}
                        ></div>
                      </div>
                      
                      {/* Topic List */}
                      {unlocked && (
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex flex-wrap gap-1">
                            {module.topics.map((topic, topicIndex) => {
                              const topicCompleted = isTopicCompleted(user.email, topic.slug)
                              return (
                                <button
                                  key={topic.slug}
                                  type="button"
                                  onClickCapture={(e) => {
                                    e.stopPropagation()
                                    handleTopicClick(module, topic)
                                  }}
                                  disabled={!isTopicAccessible(module.id, topic.slug)}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                                    topicCompleted
                                      ? 'bg-[#4CAF50] text-white'
                                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                  }`}
                                >
                                  {topicCompleted ? '✓' : topicIndex + 1}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Boss Battle Node (between modules) */}
                  {module.boss && index < WORLD_MODULES.length - 1 && (
                    <button
                      type="button"
                      onClickCapture={(e) => {
                        e.stopPropagation()
                        handleBossBattle(module.id)
                      }}
                      disabled={!isBossBattleUnlocked(user.email, module.id)}
                      className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-12 h-12 md:w-16 md:h-16 rounded-lg flex items-center justify-center text-xl md:text-3xl shadow-lg transition-all ${
                        isBossBattleUnlocked(user.email, module.id)
                          ? 'bg-gradient-to-br from-[#F5C842] to-[#FFA726] text-white'
                          : 'bg-gray-300 text-gray-400 cursor-not-allowed'
                      }`}
                      style={{
                        top: index === 0 ? '200px' : '400px'
                      }}
                    >
                      ⚔️
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        
        {/* Course Complete Banner */}
        {courseCompleted && (
          <section className="mt-8 bg-gradient-to-r from-[#4CAF50] to-[#7ED321] rounded-2xl p-6 text-center shadow-lg">
            <p className="text-white font-bold text-xl">
              🎓 Course Complete - Free Practice Mode
            </p>
            <p className="text-white/90 text-sm mt-2">
              All modules and topics are now unlocked for revision!
            </p>
          </section>
        )}
      </main>

      <StudentBottomNav active="Map" user={user} />
    </div>
  )
}

export default WorldMapPage
