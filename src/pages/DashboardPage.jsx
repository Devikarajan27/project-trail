import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import StudentBottomNav from '../components/StudentBottomNav'
import { useGame } from '../context/GameContext'
import supabase from '../supabase'
import emailjs from '@emailjs/browser'
import { isModule1Complete, isModule2Complete, isModule3Unlocked } from '../utils/progress'

const MODULES = [
  {
    id: 1,
    title: 'Problem Solving',
    status: 'start',
  },
  {
    id: 2,
    title: 'Python Basics',
    status: 'locked',
  },
  {
    id: 3,
    title: 'Advanced Concepts',
    status: 'locked',
  },
]

function DashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state
  const { xp, level, getProgressToNextLevel, getXPRemainingToNextLevel, showXPPopup, xpEarned, leveledUp, previousLevel, streak, showStreakPopup, streakPopupData, hideStreakPopup, showXPPenalty } = useGame()

  const [weakAreas, setWeakAreas] = useState([])
  const [emailReminderSent, setEmailReminderSent] = useState(false)
  const [nudge, setNudge] = useState(null)
  const [modulePapers, setModulePapers] = useState({})
  const [loadingPapers, setLoadingPapers] = useState({})
  const [moduleDeadlines, setModuleDeadlines] = useState({})
  const [courseCompleted, setCourseCompleted] = useState(false)
  const [previousPapers, setPreviousPapers] = useState([])
  const [loadingPreviousPapers, setLoadingPreviousPapers] = useState(false)
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false)
  const [editProfileName, setEditProfileName] = useState('')

  useEffect(() => {
    try {
      const scores = JSON.parse(localStorage.getItem('learnquest_scores') || '{}')
      const weakTopics = Object.entries(scores)
        .filter(([topic, score]) => score < 3)
        .map(([topic, score]) => ({ topic, score }))
      setWeakAreas(weakTopics)
    } catch (error) {
      console.error('Failed to load scores:', error)
    }
  }, [])

  useEffect(() => {
    // Fetch papers for all modules
    MODULES.forEach(module => {
      fetchPapersForModule(module.id)
    })
    // Fetch previous papers
    fetchPreviousPapers()
    // Fetch current user
    fetchCurrentUser()
  }, [])

  const fetchPapersForModule = async (moduleId) => {
    setLoadingPapers(prev => ({ ...prev, [moduleId]: true }))
    try {
      const { data, error } = await supabase
        .from('question_papers')
        .select('*')
        .eq('module_id', moduleId)
        .eq('is_released', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setModulePapers(prev => ({ ...prev, [moduleId]: data || [] }))
    } catch (error) {
      console.error('Error fetching papers:', error)
      setModulePapers(prev => ({ ...prev, [moduleId]: [] }))
    } finally {
      setLoadingPapers(prev => ({ ...prev, [moduleId]: false }))
    }
  }

  const fetchPreviousPapers = async () => {
    setLoadingPreviousPapers(true)
    try {
      const { data, error } = await supabase
        .from('previous_papers')
        .select('*')
        .eq('released', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setPreviousPapers(data || [])
    } catch (error) {
      console.error('Error fetching previous papers:', error)
      setPreviousPapers([])
    } finally {
      setLoadingPreviousPapers(false)
    }
  }

  const fetchCurrentUser = async () => {
    try {
      const { data: authData } = await supabase.auth.getUser()
      if (authData?.user) {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('email', authData.user.email)
          .single()
        setCurrentUser(userData)
      }
    } catch (error) {
      console.error('Error fetching current user:', error)
    }
  }

  useEffect(() => {
    const fetchNudges = async () => {
      try {
        const { data: authData } = await supabase.auth.getUser()
        
        if (authData?.user) {
          const { data: userData } = await supabase
            .from('users')
            .select('*')
            .eq('email', authData.user.email)
            .single()
          
          if (userData) {
            const { data: nudgeData } = await supabase
              .from('nudges')
              .select('*')
              .eq('student_id', userData.id)
              .order('created_at', { ascending: false })
              .limit(1)
            
            if (nudgeData && nudgeData.length > 0) {
              setNudge(nudgeData[0])
            }

            // Fetch module deadlines
            const deadlines = {
              1: userData.module1_start_date,
              2: userData.module2_start_date,
              3: userData.module3_start_date
            }
            setModuleDeadlines(deadlines)
            setCourseCompleted(userData.course_completed || false)
          }
        }
      } catch (error) {
        console.error('Error fetching nudges:', error)
      }
    }
    fetchNudges()
  }, [])

  useEffect(() => {
    try {
      const lastCompleted = localStorage.getItem('learnquest_last_completed')
      const lastTopic = localStorage.getItem('learnquest_last_topic')
      
      if (lastCompleted && lastTopic) {
        const today = new Date()
        const completedDate = new Date(lastCompleted)
        const diffDays = Math.floor((today - completedDate) / (1000 * 60 * 60 * 24))
        
        if (diffDays >= 2) {
          // Check if email already sent for this topic
          const emailSentKey = `learnquest_email_sent_${lastTopic}`
          const alreadySent = localStorage.getItem(emailSentKey)
          
          if (!alreadySent && user?.email && user?.full_name) {
            // Send email reminder
            emailjs.send(
              import.meta.env.VITE_EMAILJS_SERVICE_ID,
              import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
              {
                student_name: user.full_name,
                topic_name: lastTopic,
                to_email: user.email
              },
              import.meta.env.VITE_EMAILJS_PUBLIC_KEY
            ).then(() => {
              // Mark as sent in localStorage
              localStorage.setItem(emailSentKey, 'true')
              setEmailReminderSent(true)
            }).catch((error) => {
              console.error('Failed to send email reminder:', error)
            })
          }
        }
      }
    } catch (error) {
      console.error('Failed to check procrastination:', error)
    }
  }, [user])

  // Helper functions for deadline calculations
  const getDaysUntilDeadline = (startDate) => {
    if (!startDate) return null
    const start = new Date(startDate)
    const deadline = new Date(start)
    deadline.setDate(deadline.getDate() + 7)
    const now = new Date()
    const diffTime = deadline - now
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const getCurrentModule = () => {
    if (!isModule1Complete(user.email)) return 1
    if (!isModule2Complete(user.email)) return 2
    if (!isModule3Unlocked(user.email)) return 3
    return null
  }

  const getDeadlineInfo = () => {
    if (courseCompleted) return null
    
    const currentModule = getCurrentModule()
    if (!currentModule) return null
    
    const startDate = moduleDeadlines[currentModule]
    const daysUntil = getDaysUntilDeadline(startDate)
    
    if (daysUntil === null) return null
    
    return {
      moduleId: currentModule,
      daysUntil,
      isOverdue: daysUntil < 0,
      isDueSoon: daysUntil >= 0 && daysUntil <= 2
    }
  }

  const checkAndSendDeadlineEmail = () => {
    if (courseCompleted) return
    
    const deadlineInfo = getDeadlineInfo()
    if (!deadlineInfo || !deadlineInfo.isOverdue) return
    
    const emailSentKey = `learnquest_deadline_email_sent_module${deadlineInfo.moduleId}`
    const alreadySent = localStorage.getItem(emailSentKey)
    
    if (!alreadySent && user?.email && user?.full_name) {
      emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        {
          student_name: user.full_name,
          topic_name: `Module ${deadlineInfo.moduleId}`,
          to_email: user.email,
          message: `You have exceeded the 1-week deadline for Module ${deadlineInfo.moduleId}. Please complete it as soon as possible.`
        },
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY
      ).then(() => {
        localStorage.setItem(emailSentKey, 'true')
      }).catch((error) => {
        console.error('Failed to send deadline email:', error)
      })
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }

    setUploadingAvatar(true)
    try {
      const fileName = `${currentUser.id}-${Date.now()}-${file.name}`
      const { error: uploadError } = await supabase.storage.from('profile-photos').upload(fileName, file)
      
      if (uploadError) throw uploadError
      
      const { data: { publicUrl } } = supabase.storage.from('profile-photos').getPublicUrl(fileName)
      
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: publicUrl })
        .eq('id', currentUser.id)
      
      if (updateError) throw updateError
      
      setCurrentUser(prev => ({ ...prev, avatar_url: publicUrl }))
      setAvatarModalOpen(false)
      alert('Avatar updated successfully!')
    } catch (error) {
      console.error('Error uploading avatar:', error)
      alert('Failed to upload avatar')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleAvatarSelect = async (emoji) => {
    setSelectedAvatar(emoji)
    try {
      const { error } = await supabase
        .from('users')
        .update({ avatar_url: emoji })
        .eq('id', currentUser.id)
      
      if (error) throw error
      
      setCurrentUser(prev => ({ ...prev, avatar_url: emoji }))
      setAvatarModalOpen(false)
      alert('Avatar updated successfully!')
    } catch (error) {
      console.error('Error updating avatar:', error)
      alert('Failed to update avatar')
    }
  }

  const handleEditProfile = async () => {
    if (!editProfileName.trim()) { alert('Please enter a name'); return }
    try {
      const { error } = await supabase
        .from('users')
        .update({ full_name: editProfileName })
        .eq('id', currentUser.id)
      
      if (error) throw error
      setCurrentUser(prev => ({ ...prev, full_name: editProfileName }))
      setEditProfileModalOpen(false)
      setProfileDropdownOpen(false)
      alert('Profile updated successfully!')
    } catch (error) {
      console.error('Error updating profile:', error)
      alert('Failed to update profile')
    }
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut()
      navigate('/login')
    } catch (error) {
      console.error('Error logging out:', error)
      alert('Failed to logout')
    }
  }

  useEffect(() => {
    checkAndSendDeadlineEmail()
  }, [moduleDeadlines, user])

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  const studentName = 'Alex Johnson'
  const progressToNextLevel = getProgressToNextLevel()
  const xpRemaining = getXPRemainingToNextLevel()

  const handleStartModule = (module) => {
    navigate('/module-games', { state: { user, moduleId: module.id } })
  }

  return (
    <div className="min-h-screen w-full bg-[#F0F4F8] animate-fade-in overflow-y-auto">
      {/* Top Nav Bar */}
      <nav className="bg-white rounded-b-2xl shadow-md px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left: Logo */}
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">
              <span className="text-[#4CAF50]">Learn</span>
              <span className="text-[#2E7D32]">Quest</span>
            </h1>
          </div>
          
          {/* Center: Nav Items */}
          <div className="hidden md:flex items-center gap-8">
            <button
              type="button"
              className="text-[#2E7D32] font-semibold border-b-2 border-[#2E7D32] pb-1"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/map', { state: user })}
              className="text-[#666666] font-semibold hover:text-[#2E7D32] transition-colors pb-1"
            >
              Map
            </button>
            <button
              type="button"
              onClick={() => navigate('/mentor', { state: user })}
              className="text-[#666666] font-semibold hover:text-[#2E7D32] transition-colors pb-1"
            >
              Mentor
            </button>
            <button
              type="button"
              onClick={() => navigate('/scoreboard', { state: user })}
              className="text-[#666666] font-semibold hover:text-[#2E7D32] transition-colors pb-1"
            >
              Rank
            </button>
          </div>
          
          {/* Right: Notification and Profile */}
          <div className="flex items-center gap-4 relative">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationDropdownOpen(!notificationDropdownOpen)}
                className="relative p-2 rounded-full hover:bg-[#F0F4F8] transition-all"
                type="button"
              >
                🔔
                {nudge && <span className="absolute top-0 right-0 w-2 h-2 bg-[#FF6B9D] rounded-full"></span>}
              </button>

              {/* Notification Dropdown */}
              {notificationDropdownOpen && (
                <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
                  <div className="p-4 border-b border-gray-100">
                    <h4 className="text-sm font-semibold text-gray-800">Messages from Professor</h4>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {!nudge ? (
                      <p className="p-4 text-sm text-gray-500 text-center">No messages yet</p>
                    ) : (
                      <div className="p-4 border-b border-gray-50">
                        <p className="text-sm text-gray-800">{nudge.message}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(nudge.created_at).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Icon */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-10 h-10 rounded-full bg-[#4CAF50] flex items-center justify-center text-white font-bold overflow-hidden hover:opacity-90 transition-opacity"
              >
                {currentUser?.avatar_url ? (
                  <img src={currentUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.full_name?.charAt(0) || 'A'
                )}
              </button>

              {/* Profile Dropdown */}
              {profileDropdownOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
                  <div className="p-4 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-800">{currentUser?.full_name || user?.full_name}</p>
                    <p className="text-xs text-gray-500">{currentUser?.email || user?.email}</p>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setEditProfileName(currentUser?.full_name || user?.full_name || '')
                        setEditProfileModalOpen(true)
                        setProfileDropdownOpen(false)
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      type="button"
                    >
                      Edit Profile
                    </button>
                    <button
                      onClick={() => {
                        navigate('/api-key', { state: user })
                        setProfileDropdownOpen(false)
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      type="button"
                    >
                      API Key Settings
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      type="button"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Header Section */}
      <div className="px-6 py-6">
        <h1 className="text-3xl font-bold text-[#2D2D2D]">Dashboard</h1>
        <p className="mt-1 text-lg text-[#666666]">Welcome back, {user?.full_name || studentName}!</p>
      </div>

      {/* Stats Cards Row */}
      <div className="px-6 pb-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Your Level Card */}
        <div className="bg-white rounded-2xl shadow-md p-5 flex items-center gap-4">
          <span className="text-4xl">🏆</span>
          <div>
            <p className="text-sm text-[#666666] font-medium">Your Level</p>
            <p className="text-2xl font-bold text-[#2D2D2D]">{level.level}</p>
          </div>
        </div>
        
        {/* Total XP Card */}
        <div className="bg-[#4CAF50] rounded-2xl shadow-md p-5 flex items-center gap-4">
          <span className="text-4xl">⭐</span>
          <div>
            <p className="text-sm text-white/80 font-medium">Total XP</p>
            <p className="text-2xl font-bold text-white">{xp}</p>
          </div>
        </div>
        
        {/* Day Streak Card */}
        <div className="bg-[#FFC107] rounded-2xl shadow-md p-5 flex items-center gap-4">
          <span className="text-4xl">�</span>
          <div>
            <p className="text-sm text-white/80 font-medium">Day Streak</p>
            <p className="text-2xl font-bold text-white">{streak || 0}</p>
          </div>
        </div>
        
        {/* Your Rank Card */}
        <div className="bg-white rounded-2xl shadow-md p-5 flex items-center gap-4">
          <span className="text-4xl">🎖️</span>
          <div>
            <p className="text-sm text-[#666666] font-medium">Your Rank</p>
            <p className="text-2xl font-bold text-[#2D2D2D]">#5 of 42</p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-6 pb-24 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column (60%) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Continue Learning Card */}
          <section className="bg-white rounded-2xl shadow-md p-6">
            <h2 className="text-xl font-bold text-[#2D2D2D] mb-4">Continue Learning</h2>
            
            {/* Current Module Progress */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-[#2D2D2D]">Problem Solving</p>
                <p className="text-sm text-[#666666]">65% Complete</p>
              </div>
              <div className="w-full bg-[#E0E0E0] rounded-full h-3">
                <div className="bg-[#4CAF50] h-3 rounded-full" style={{ width: '65%' }}></div>
              </div>
            </div>
            
            {/* Module Cards */}
            <div className="space-y-3">
              {MODULES.map((module) => (
                <div
                  key={module.id}
                  className={`bg-[#F0F4F8] rounded-xl p-4 flex items-center gap-4 border-l-4 ${
                    module.status === 'start' 
                      ? 'border-[#4CAF50]' 
                      : module.status === 'completed'
                        ? 'border-[#4CAF50]'
                        : 'border-[#BDBDBD]'
                  }`}
                >
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-[#666666] uppercase">Module {module.id}</p>
                    <h3 className="font-bold text-[#2D2D2D]">{module.title}</h3>
                  </div>
                  {module.status === 'start' ? (
                    <button
                      type="button"
                      onClick={() => handleStartModule(module)}
                      className="px-4 py-2 bg-[#4CAF50] text-white text-sm font-semibold rounded-full hover:bg-[#388E3C] transition-all"
                    >
                      Start
                    </button>
                  ) : module.status === 'completed' ? (
                    <span className="px-4 py-2 bg-[#4CAF50]/20 text-[#4CAF50] text-sm font-semibold rounded-full">
                      ✓ Done
                    </span>
                  ) : (
                    <span className="px-4 py-2 bg-[#BDBDBD]/20 text-[#666666] text-sm font-semibold rounded-full">
                      � Locked
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
        
        {/* Right Column (40%) */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Mentor Tip Card */}
          <section className="bg-white rounded-2xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">🤖</span>
              <h2 className="text-xl font-bold text-[#2D2D2D]">AI Mentor Tip</h2>
            </div>
            <p className="text-[#666666] leading-relaxed mb-4">
              {weakAreas.length === 0 ? (
                "Great job! Keep completing topics to earn more XP and level up faster!"
              ) : (
                <>
                  Focus on improving <span className="font-semibold text-[#4CAF50]">{weakAreas[0].topic}</span>
                  {weakAreas.length > 1 && ` and ${weakAreas.length - 1} more topic${weakAreas.length > 2 ? 's' : ''}`}.
                  Click Mentor for resources!
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => navigate('/mentor', { state: user })}
              className="w-full py-2 bg-[#4CAF50] text-white font-semibold rounded-full hover:bg-[#388E3C] transition-all"
            >
              View Full Mentor
            </button>
          </section>
          
          {/* Recent Achievement Card */}
          <section className="bg-white rounded-2xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">🎖️</span>
              <h2 className="text-xl font-bold text-[#2D2D2D]">Recent Achievement</h2>
            </div>
            <div className="bg-gradient-to-r from-[#4CAF50] to-[#388E3C] rounded-xl p-4 text-white">
              <div className="flex items-center gap-3">
                <span className="text-4xl">🏆</span>
                <div>
                  <p className="font-bold text-lg">First Steps</p>
                  <p className="text-white/80 text-sm">Complete your first topic</p>
                </div>
              </div>
            </div>
          </section>

          {/* Previous Papers Card */}
          <section className="bg-white rounded-2xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">📄</span>
              <h2 className="text-xl font-bold text-[#2D2D2D]">Previous Papers</h2>
            </div>
            {loadingPreviousPapers ? (
              <p className="text-gray-400 text-sm">Loading…</p>
            ) : previousPapers.length === 0 ? (
              <p className="text-gray-400 text-sm">No papers released yet.</p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {previousPapers.map(paper => (
                  <div key={paper.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <span className="text-xl">📄</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{paper.file_name}</p>
                      <p className="text-xs text-gray-400">{new Date(paper.created_at).toLocaleDateString()}</p>
                    </div>
                    <a href={paper.file_url} target="_blank" rel="noreferrer" className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">View</a>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <StudentBottomNav active="Home" user={user} />

      {/* Email Reminder Sent Indicator */}
      {emailReminderSent && (
        <div className="fixed bottom-20 right-4 z-50 bg-white rounded-xl shadow-lg px-4 py-2 border border-gray-200">
          <p className="text-sm text-gray-700">📧 Reminder email sent!</p>
        </div>
      )}

      {/* XP Penalty Popup */}
      {showXPPenalty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4 max-w-sm w-full animate-bounce">
            <div className="text-center">
              <div className="text-5xl mb-2">👾</div>
              <h2 className="text-2xl font-bold text-red-500">Monster ate 50 XP!</h2>
              <p className="mt-2 text-gray-600">
                You haven't started the next topic in 3+ days.
              </p>
              <p className="mt-3 text-3xl font-bold text-red-600">-50 XP</p>
            </div>
          </div>
        </div>
      )}

      {/* XP Popup */}
      {showXPPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4 max-w-sm w-full animate-bounce">
            {leveledUp ? (
              <>
                <div className="text-center">
                  <div className="text-5xl mb-2">🎉</div>
                  <h2 className="text-2xl font-bold text-[#F5A623]">Level Up!</h2>
                  <p className="mt-2 text-gray-600">
                    Level {previousLevel?.level} → Level {level.level}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">You are now a {level.name}!</p>
                  <p className="mt-3 text-lg font-bold text-green-600">+{xpEarned} XP</p>
                </div>
              </>
            ) : (
              <div className="text-center">
                <div className="text-5xl mb-2">⭐</div>
                <h2 className="text-2xl font-bold text-[#F5A623]">XP Earned!</h2>
                <p className="mt-3 text-3xl font-bold text-green-600">+{xpEarned} XP</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Streak Popup */}
      {showStreakPopup && streakPopupData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4 max-w-sm w-full animate-bounce">
            {streakPopupData.streakBroken ? (
              <div className="text-center">
                <div className="text-5xl mb-2">💔</div>
                <h2 className="text-2xl font-bold text-red-500">Streak Broken!</h2>
                <p className="mt-2 text-gray-600">
                  Your streak has been reset to 1 day.
                </p>
                <p className="mt-1 text-sm text-gray-500">Keep logging in to build it back up!</p>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-5xl mb-2">🔥</div>
                <h2 className="text-2xl font-bold text-[#F5A623]">Streak Increased!</h2>
                <p className="mt-2 text-gray-600">
                  {streakPopupData.newStreak} Day{streakPopupData.newStreak !== 1 ? 's' : ''} Streak!
                </p>
                {streakPopupData.bonusXP > 0 && (
                  <>
                    <p className="mt-1 text-sm text-gray-500">Bonus XP earned!</p>
                    <p className="mt-3 text-3xl font-bold text-green-600">+{streakPopupData.bonusXP} XP</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Avatar Modal */}
      {avatarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 mx-4 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Change Photo</h3>
            
            {/* Upload Photo */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Upload Photo</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
              />
              {uploadingAvatar && <p className="text-xs text-gray-500 mt-1">Uploading...</p>}
            </div>

            {/* Choose Emoji Avatar */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Choose Emoji Avatar</label>
              <div className="grid grid-cols-6 gap-2">
                {['😀', '😎', '🚀', '🎓', '💻', '🎨', '🌟', '🔥'].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleAvatarSelect(emoji)}
                    className="text-2xl p-2 rounded-lg hover:bg-gray-100 transition-colors"
                    type="button"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setAvatarModalOpen(false)}
              className="w-full py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 mx-4 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Edit Profile</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={editProfileName}
                onChange={(e) => setEditProfileName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                placeholder="Enter your full name"
              />
            </div>
            <div className="mb-4">
              <button
                onClick={() => {
                  setAvatarModalOpen(true)
                  setEditProfileModalOpen(false)
                }}
                className="w-full py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors mb-2"
                type="button"
              >
                Change Photo
              </button>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setEditProfileModalOpen(false)
                  setEditProfileName('')
                }}
                className="flex-1 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
                type="button"
              >
                Cancel
              </button>
              <button
                onClick={handleEditProfile}
                className="flex-1 py-2 bg-[#4CAF50] text-white font-medium rounded-lg hover:bg-[#388E3C] transition-colors"
                type="button"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage
