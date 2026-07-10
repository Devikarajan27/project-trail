import { useNavigate } from 'react-router-dom'

const NAV_ITEMS = [
  { label: 'Home', path: '/dashboard', icon: '🏠' },
  { label: 'Map', path: '/map', icon: '🗺️' },
  { label: 'Mentor', path: '/mentor', icon: '🤖' },
  { label: 'Rank', path: '/scoreboard', icon: '🏆' },
  { label: 'Profile', path: '/dashboard', icon: '👤' },
]

function StudentBottomNav({ active, user }) {
  const navigate = useNavigate()

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="max-w-5xl mx-auto flex">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.path, { state: user })}
            className={`flex-1 py-3 text-xs sm:text-sm font-medium transition-colors flex flex-col items-center gap-1 ${
              active === item.label
                ? 'text-[#F5A623]'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <span className="text-lg sm:text-xl">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

export default StudentBottomNav
