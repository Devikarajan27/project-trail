import { useNavigate } from 'react-router-dom'
import { Crown } from 'lucide-react'

function LandingPage() {
  const navigate = useNavigate()

  return (
    <div 
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        backgroundImage: "url('/landing-bg-texture.jpg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: '100vh'
      }}
    >
      {/* Dark overlay for better text readability */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none"></div>

      {/* TOP LEFT CORNER - Logo */}
      <div className="absolute top-6 left-6 flex items-center gap-3 z-20">
        <div className="w-10 h-10 bg-white/90 rounded-lg flex items-center justify-center shadow-lg">
          <span className="text-xl">📚</span>
        </div>
        <span className="text-white font-bold text-lg">LearnQuest</span>
      </div>

      {/* CENTERED CONTENT */}
      <div className="relative z-10 text-center px-6">
        <Crown size={30} color="#FAC775" style={{ marginBottom: '8px' }} />
        <h1 
          className="text-7xl font-bold text-white mb-4 tracking-tight"
          style={{
            fontFamily: 'Baloo 2, sans-serif',
            fontWeight: 700,
            animation: 'glowPulse 2.4s ease-in-out infinite'
          }}
        >
          LearnQuest
        </h1>
        <p className="text-xl text-white/90 mb-8 font-medium">
          Level Up Your Learning Journey
        </p>
        
        <button
          onClick={() => navigate('/login')}
          className="px-10 py-4 bg-white text-[#4CAF50] text-lg font-bold rounded-full hover:scale-105 transition-transform duration-300 shadow-lg hover:shadow-xl mb-12"
        >
          Start Your Adventure
        </button>
        
        {/* Feature icons row */}
        <div className="flex justify-center gap-8 flex-wrap">
          <div className="text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-2 backdrop-blur-sm">
              <span className="text-3xl">🎮</span>
            </div>
            <p className="text-white text-sm font-medium">Games</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-2 backdrop-blur-sm">
              <span className="text-3xl">🏆</span>
            </div>
            <p className="text-white text-sm font-medium">XP</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-2 backdrop-blur-sm">
              <span className="text-3xl">🤖</span>
            </div>
            <p className="text-white text-sm font-medium">AI Mentor</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mb-2 backdrop-blur-sm">
              <span className="text-3xl">📊</span>
            </div>
            <p className="text-white text-sm font-medium">Progress</p>
          </div>
        </div>
      </div>

      {/* Add CSS animation for glow pulse effect */}
      <style>{`
        @keyframes glowPulse {
          0%, 100% { text-shadow: 0 0 10px rgba(255,255,255,0.3); }
          50% { text-shadow: 0 0 30px rgba(255,255,255,0.9), 0 0 45px rgba(250,199,117,0.5); }
        }
      `}</style>
    </div>
  )
}

export default LandingPage

