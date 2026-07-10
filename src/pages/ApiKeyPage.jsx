import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import StudentBottomNav from '../components/StudentBottomNav'
import supabase from '../supabase'

function ApiKeyPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state
  
  const [apiKey, setApiKey] = useState('')
  const [savedApiKey, setSavedApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    fetchCurrentUserApiKey()
  }, [])

  const fetchCurrentUserApiKey = async () => {
    setLoading(true)
    try {
      const { data: authData } = await supabase.auth.getUser()
      if (authData?.user) {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('email', authData.user.email)
          .single()
        
        if (userData) {
          setCurrentUser(userData)
          setSavedApiKey(userData.api_key || '')
          setApiKey(userData.api_key || '')
        }
      }
    } catch (error) {
      console.error('Error fetching user API key:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      alert('Please enter an API key')
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase
        .from('users')
        .update({ api_key: apiKey.trim() })
        .eq('id', currentUser.id)
      
      if (error) throw error
      
      setSavedApiKey(apiKey.trim())
      setShowSuccess(true)
      setTimeout(() => setShowSuccess(false), 3000)
    } catch (error) {
      console.error('Error saving API key:', error)
      alert('Failed to save API key. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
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
              onClick={() => navigate('/dashboard', { state: user })}
              className="text-[#666666] font-semibold hover:text-[#2E7D32] transition-colors pb-1"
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
          
          {/* Right: Profile */}
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#4CAF50] flex items-center justify-center text-white font-bold">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="px-6 py-8 pb-24 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[#2D2D2D]">API Key Setup</h1>
          <p className="mt-2 text-lg text-[#666666]">Configure your personal Google AI Studio API key</p>
        </div>

        {/* Instructions Card */}
        <div className="bg-white rounded-2xl shadow-md p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">🔑</span>
            <h2 className="text-xl font-bold text-[#2D2D2D]">How to get your API Key</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#4CAF50] text-white flex items-center justify-center font-bold flex-shrink-0">1</div>
              <div>
                <p className="font-semibold text-[#2D2D2D]">Visit Google AI Studio</p>
                <a 
                  href="https://aistudio.google.com/api-keys" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-[#4CAF50] hover:underline"
                >
                  https://aistudio.google.com/api-keys
                </a>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#4CAF50] text-white flex items-center justify-center font-bold flex-shrink-0">2</div>
              <div>
                <p className="font-semibold text-[#2D2D2D]">Click "Create API Key"</p>
                <p className="text-sm text-[#666666]">You'll see a button to create a new API key</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#4CAF50] text-white flex items-center justify-center font-bold flex-shrink-0">3</div>
              <div>
                <p className="font-semibold text-[#2D2D2D]">Copy your API Key</p>
                <p className="text-sm text-[#666666]">Copy the generated API key to your clipboard</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#4CAF50] text-white flex items-center justify-center font-bold flex-shrink-0">4</div>
              <div>
                <p className="font-semibold text-[#2D2D2D]">Paste it below</p>
                <p className="text-sm text-[#666666]">Paste your API key in the field below and save it</p>
              </div>
            </div>
          </div>
        </div>

        {/* API Key Input Card */}
        <div className="bg-white rounded-2xl shadow-md p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">📝</span>
            <h2 className="text-xl font-bold text-[#2D2D2D]">Enter Your API Key</h2>
          </div>
          
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#4CAF50]"></div>
              <p className="mt-2 text-[#666666]">Loading...</p>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Google AI Studio API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key here..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] focus:border-transparent"
                />
              </div>
              
              {savedApiKey && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <p className="text-sm text-green-700">
                    ✓ You have a saved API key. You can update it anytime.
                  </p>
                </div>
              )}
              
              <button
                onClick={handleSaveApiKey}
                disabled={saving}
                className="w-full py-3 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#388E3C] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save API Key'}
              </button>
            </>
          )}
        </div>

        {/* Info Note */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">ℹ️</span>
            <div>
              <p className="font-semibold text-blue-800">Why do I need an API key?</p>
              <p className="text-sm text-blue-700 mt-1">
                Your personal API key allows you to use AI features in LearnQuest. Each student uses their own key, ensuring fair usage and personalized access to AI-powered learning tools.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Success Popup */}
      {showSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4 max-w-sm w-full animate-bounce">
            <div className="text-center">
              <div className="text-5xl mb-2">✅</div>
              <h2 className="text-2xl font-bold text-[#4CAF50]">API Key Saved!</h2>
              <p className="mt-2 text-gray-600">
                Your API key has been saved successfully.
              </p>
            </div>
          </div>
        </div>
      )}

      <StudentBottomNav active="Home" user={user} />
    </div>
  )
}

export default ApiKeyPage
