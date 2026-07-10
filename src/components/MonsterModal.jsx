import { useNavigate } from 'react-router-dom'

function MonsterModal({ show, monsterData, onStartNow, onRemindLater }) {
  const navigate = useNavigate()

  const handleStartNow = () => {
    onStartNow()
    navigate('/map')
  }

  if (!show || !monsterData) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl p-6 mx-4 max-w-sm w-full">
        <div className="text-center">
          <div className="text-5xl mb-2">👾</div>
          <h2 className="text-2xl font-bold text-[#F5A623]">Procrastination Monster!</h2>
          <p className="mt-3 text-gray-600">
            You completed <span className="font-semibold text-[#F5A623]">{monsterData.lastTopic}</span> {monsterData.daysSince} days ago but haven't started the next topic yet!
          </p>
          <p className="mt-2 text-sm text-red-600 font-semibold">
            Start now or lose 50 XP!
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={handleStartNow}
            className="flex-1 py-2.5 bg-[#185FA5] text-white text-sm font-semibold rounded-lg hover:bg-[#144a85] transition-colors"
          >
            Start Now! →
          </button>
          <button
            type="button"
            onClick={onRemindLater}
            className="flex-1 py-2.5 bg-gray-200 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-300 transition-colors"
          >
            Remind Later
          </button>
        </div>
      </div>
    </div>
  )
}

export default MonsterModal
