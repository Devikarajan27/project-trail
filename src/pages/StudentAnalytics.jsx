import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import supabase from '../supabase'

const MODULES = [
  { id: 1, name: 'Problem Solving', topics: ['Arrays', 'Strings', 'Linked Lists', 'Stacks', 'Queues'] },
  { id: 2, name: 'Python Basics', topics: ['Variables', 'Data Types', 'Control Flow', 'Functions', 'Classes'] },
  { id: 3, name: 'Advanced Concepts', topics: ['Recursion', 'Trees', 'Graphs', 'Dynamic Programming', 'Algorithms'] },
]

function StudentAnalytics() {
  const navigate = useNavigate()
  const location = useLocation()
  const { student } = location.state

  const [studentData, setStudentData] = useState(null)
  const [topicProgress, setTopicProgress] = useState([])
  const [bossBattleData, setBossBattleData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!student?.id) {
      navigate('/professor')
      return
    }
    fetchStudentData()
  }, [student])

  const fetchStudentData = async () => {
    try {
      setLoading(true)

      // Fetch student details
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', student.id)
        .single()

      if (userError) throw userError

      // Fetch topic progress
      const { data: progressData, error: progressError } = await supabase
        .from('topic_progress')
        .select('*')
        .eq('student_id', student.id)

      if (progressError) throw progressError

      // Fetch boss battle data (assuming there's a boss_battles table)
      const { data: bossData, error: bossError } = await supabase
        .from('boss_battles')
        .select('*')
        .eq('student_id', student.id)

      if (bossError) {
        console.log('Boss battles table might not exist:', bossError)
      }

      setStudentData(userData)
      setTopicProgress(progressData || [])
      setBossBattleData(bossData || [])
    } catch (error) {
      console.error('Error fetching student data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getModuleProgress = (moduleId) => {
    const moduleTopics = MODULES.find(m => m.id === moduleId)?.topics || []
    const completedTopics = topicProgress.filter(
      p => p.module_id === moduleId && p.status === 'completed'
    ).length
    return {
      completed: completedTopics,
      total: moduleTopics.length,
      percentage: moduleTopics.length > 0 ? Math.round((completedTopics / moduleTopics.length) * 100) : 0
    }
  }

  const getModuleStatus = (moduleId) => {
    const progress = getModuleProgress(moduleId)
    if (progress.percentage === 0) return 'Not Started'
    if (progress.percentage === 100) return 'Completed'
    return 'In Progress'
  }

  const getBossBattleStatus = (moduleId) => {
    const boss = bossBattleData.find(b => b.module_id === moduleId)
    if (!boss) return { attempted: false, score: null, passed: false, attempts: 0 }
    
    return {
      attempted: true,
      score: boss.score,
      passed: boss.passed,
      attempts: boss.attempts
    }
  }

  const calculateOverallStats = () => {
    const totalTopics = MODULES.reduce((sum, m) => sum + m.topics.length, 0)
    const completedTopics = topicProgress.filter(p => p.status === 'completed').length
    const overallCompletion = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0
    
    // Calculate days active this month
    const now = new Date()
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const activeDays = new Set(
      topicProgress
        .filter(p => p.completed_at && new Date(p.completed_at) >= firstDayOfMonth)
        .map(p => new Date(p.completed_at).toDateString())
    ).size

    return {
      totalTopicsCompleted: completedTopics,
      totalTopics,
      overallCompletion,
      totalXPEarned: studentData?.xp || 0,
      currentLevel: studentData?.level || 1,
      daysActiveThisMonth: activeDays
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F0F4F8] flex items-center justify-center">
        <div className="text-gray-800 text-xl">Loading analytics...</div>
      </div>
    )
  }

  if (!studentData) {
    return (
      <div className="min-h-screen bg-[#F0F4F8] flex items-center justify-center">
        <div className="text-gray-800 text-xl">Student not found</div>
      </div>
    )
  }

  const overallStats = calculateOverallStats()

  return (
    <div className="min-h-screen bg-[#F0F4F8] p-4 sm:p-8">
      {/* Header */}
      <div className="max-w-6xl mx-auto mb-8">
        <button
          onClick={() => navigate('/professor')}
          className="mb-6 text-[#4CAF50] hover:text-[#388E3C] transition-colors font-medium"
        >
          ← Back to Dashboard
        </button>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#2D2D2D] mb-2">Student Analytics</h1>
      </div>

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Student Header */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Student Name</p>
              <p className="text-[#2D2D2D] text-xl font-semibold">{studentData.full_name}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Email</p>
              <p className="text-gray-700 text-lg">{studentData.email}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Level</p>
              <p className="text-[#2D2D2D] text-xl font-semibold">Level {studentData.level}</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Total XP</p>
              <p className="text-[#2D2D2D] text-xl font-semibold">{studentData.xp} XP</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Current Streak</p>
              <p className="text-[#2D2D2D] text-xl font-semibold">{studentData.streak} days</p>
            </div>
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Last Active</p>
              <p className="text-gray-700 text-lg">
                {studentData.last_active ? new Date(studentData.last_active).toLocaleDateString() : 'Never'}
              </p>
            </div>
          </div>
        </div>

        {/* Module-wise Progress */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-[#2D2D2D] mb-6">Module-wise Progress</h2>
          <div className="space-y-6">
            {MODULES.map((module) => {
              const progress = getModuleProgress(module.id)
              const status = getModuleStatus(module.id)
              const statusColor = status === 'Completed' ? 'bg-[#7ED321] text-white' :
                                 status === 'In Progress' ? 'bg-[#F5C842] text-white' :
                                 'bg-[#F5745C] text-white'
              return (
                <div key={module.id} className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-[#2D2D2D] font-semibold text-lg">{module.name}</h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusColor}`}>
                      {status}
                    </span>
                  </div>
                  <div className="mb-2">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>{progress.completed}/{progress.total} topics completed</span>
                      <span>{progress.percentage}%</span>
                    </div>
                    <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#7ED321] rounded-full transition-all duration-500"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Time Spent Per Topic */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-[#2D2D2D] mb-6">Time Spent Per Topic</h2>
          <div className="space-y-4">
            {MODULES.map((module) => (
              <div key={module.id} className="mb-6">
                <h3 className="text-[#2D2D2D] font-semibold text-lg mb-3">{module.name}</h3>
                <div className="space-y-2">
                  {module.topics.map((topic) => {
                    const topicData = topicProgress.find(p => p.topic === topic)
                    const timeSpent = topicData?.time_spent || 0
                    const minutes = Math.floor(timeSpent / 60)
                    const seconds = timeSpent % 60
                    return (
                      <div key={topic} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-gray-700 font-medium">{topic}</span>
                        <span className="text-gray-600">
                          {minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Boss Battle Status */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h2 className="text-2xl font-bold text-[#2D2D2D] mb-6">Boss Battle Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MODULES.map((module) => {
              const bossStatus = getBossBattleStatus(module.id)
              return (
                <div key={module.id} className="bg-gray-50 rounded-xl p-4">
                  <h3 className="text-[#2D2D2D] font-semibold mb-3">{module.name}</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Attempted:</span>
                      <span className={bossStatus.attempted ? 'text-[#7ED321]' : 'text-gray-600'}>
                        {bossStatus.attempted ? 'Yes' : 'No'}
                      </span>
                    </div>
                    {bossStatus.attempted && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Score:</span>
                          <span className="text-[#2D2D2D]">{bossStatus.score}/10</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Passed:</span>
                          <span className={bossStatus.passed ? 'text-[#7ED321]' : 'text-[#F5745C]'}>
                            {bossStatus.passed ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Attempts:</span>
                          <span className="text-[#2D2D2D]">{bossStatus.attempts}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default StudentAnalytics
