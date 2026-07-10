import { useNavigate, useLocation, Navigate } from 'react-router-dom'

function SettingsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  const handleBack = () => {
    navigate('/dashboard', { state: user })
  }

  return (
    <div className="min-h-screen w-full bg-white flex flex-col animate-fade-in">
      {/* Pink Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#FF6B9D] shadow-2xl z-30 hidden md:flex flex-col">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-white">
            LearnQuest
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard', { state: user })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/10 text-white/80 font-semibold transition-all"
          >
            📊 Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/map', { state: user })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/10 text-white/80 font-semibold transition-all"
          >
            🌍 Worlds
          </button>
          <button
            type="button"
            onClick={() => navigate('/mentor', { state: user })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/10 text-white/80 font-semibold transition-all"
          >
            🤖 Mentor
          </button>
          <button
            type="button"
            onClick={() => navigate('/scoreboard', { state: user })}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/10 text-white/80 font-semibold transition-all"
          >
            🏆 Leaderboard
          </button>
          <button
            type="button"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-white/20 text-white font-semibold"
          >
            ⚙️ Settings
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="md:ml-64 flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-[#FFE5EC] shadow-sm px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleBack}
              className="w-10 h-10 bg-[#FF6B9D] rounded-full flex items-center justify-center text-white shadow-lg hover:bg-[#FF4081] transition-all"
            >
              ←
            </button>
            <h1 className="text-2xl font-bold text-[#2D2D2D]">
              Settings
            </h1>
            <div className="w-10"></div>
          </div>
        </header>

        <main className="flex-1 px-6 py-12 flex items-center justify-center">
          <div className="text-center">
            <div className="text-6xl mb-6 animate-bounce-slow">⚙️</div>
            <h2 className="text-3xl font-bold text-[#FF6B9D] mb-4">
              Settings Coming Soon
            </h2>
            <p className="text-lg text-[#666666] mb-8">
              We're working on bringing you awesome customization options!
            </p>
            <button
              type="button"
              onClick={handleBack}
              className="px-8 py-3 bg-gradient-to-r from-[#FF6B9D] to-[#FF4081] text-white font-semibold rounded-full shadow-lg hover:from-[#FF4081] hover:to-[#E91E63] transition-all"
            >
              Back to Dashboard
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}

export default SettingsPage
