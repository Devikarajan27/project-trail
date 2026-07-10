import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { useState } from 'react'

const MODULE_DATA = {
  1: {
    title: 'Problem Solving',
    topics: [
      { slug: 'sequence-selection-repetition', name: 'Sequence, Selection, Repetition', icon: '🔀', difficulty: 'Easy', game: 'Fix the Flow' },
      { slug: 'expressions-logic', name: 'Expressions & Logic', icon: '🧮', difficulty: 'Easy', game: 'Predict the Output' },
      { slug: 'selection-conditions', name: 'Selection & Conditions', icon: '🔀', difficulty: 'Medium', game: 'Which Path?' },
      { slug: 'variables-data-organization', name: 'Variables & Data Organization', icon: '📦', difficulty: 'Easy', game: 'Name That Variable' },
    ],
  },
  2: {
    title: 'Basics of Python',
    topics: [
      { slug: 'python-syntax', name: 'Python Syntax & Basic Structure', icon: '🐛', difficulty: 'Easy', game: 'Debug or Die' },
      { slug: 'variables-data-types', name: 'Variables & Data Types', icon: '🎯', difficulty: 'Medium', game: 'Type Sorting Challenge' },
      { slug: 'functions', name: 'Functions', icon: '⚙️', difficulty: 'Medium', game: 'Function Builder' },
      { slug: 'loops', name: 'Loops & Iterations', icon: '🔁', difficulty: 'Medium', game: 'Loop Tracer' },
      { slug: 'recursion', name: 'Recursion', icon: '🌳', difficulty: 'Hard', game: 'Recursion Unravel' },
    ],
  },
  3: {
    title: 'Advanced Concepts',
    topics: [
      { slug: 'oop', name: 'Object Oriented Programming', icon: '🏗️', difficulty: 'Hard', game: 'Build the Class' },
      { slug: 'errors-debugging', name: 'Errors & Debugging', icon: '🔍', difficulty: 'Medium', game: 'Error Hunter' },
      { slug: 'file-handling', name: 'Reading & Writing Data', icon: '📁', difficulty: 'Medium', game: 'Real World Mission' },
      { slug: 'python-packages', name: 'Python Packages', icon: '📦', difficulty: 'Easy', game: 'Package Quest' },
    ],
  },
}

const DIFFICULTY_COLORS = {
  Easy: 'bg-green-100 text-green-700',
  Medium: 'bg-yellow-100 text-yellow-700',
  Hard: 'bg-red-100 text-red-700',
}

function ModuleGamesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, moduleId } = location.state || {}
  const [filter, setFilter] = useState('All')

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  const moduleData = MODULE_DATA[moduleId]
  if (!moduleData) {
    return <Navigate to="/dashboard" state={user} replace />
  }

  const handleBack = () => {
    navigate('/dashboard', { state: user })
  }

  const handlePlayTopic = (topic) => {
    navigate('/topic', {
      state: {
        user,
        topicSlug: topic.slug,
        moduleName: moduleData.title,
        topicName: topic.name,
      },
    })
  }

  const filteredTopics = filter === 'All' 
    ? moduleData.topics 
    : moduleData.topics.filter(topic => topic.difficulty === filter)

  return (
    <div className="min-h-screen w-full relative overflow-hidden animate-fade-in">
      {/* Cherry Blossom Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#81C784] to-[#E8F5E9]"></div>
      
      {/* Cherry Blossom Petals */}
      <div className="absolute top-24 left-16 w-3 h-3 bg-[#4CAF50] rounded-full opacity-60 animate-float"></div>
      <div className="absolute top-36 right-24 w-2 h-2 bg-[#E8F5E9] rounded-full opacity-50 animate-float" style={{ animationDelay: '0.3s' }}></div>
      <div className="absolute top-52 left-1/4 w-4 h-4 bg-[#4CAF50] rounded-full opacity-70 animate-float" style={{ animationDelay: '0.6s' }}></div>
      <div className="absolute bottom-40 right-1/4 w-3 h-3 bg-[#4CAF50] rounded-full opacity-40 animate-float" style={{ animationDelay: '0.9s' }}></div>
      
      <div className="relative z-10 min-h-screen flex flex-col px-4 py-6">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={handleBack}
            className="w-12 h-12 bg-[#4CAF50] rounded-full flex items-center justify-center text-white text-xl shadow-lg hover:bg-[#388E3C] transition-all"
          >
            ←
          </button>
          <h1 className="text-3xl font-bold text-[#2D2D2D]">
            {moduleData.title} - Topics
          </h1>
          <div className="w-12"></div>
        </header>

        {/* Filter Tabs */}
        <div className="flex justify-center gap-2 mb-8">
          {['All', 'Easy', 'Medium', 'Hard'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-6 py-2 rounded-full font-semibold transition-all ${
                filter === f
                  ? 'bg-[#4CAF50] text-white shadow-lg'
                  : 'bg-white text-[#666666] hover:bg-[#E8F5E9]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Game Cards Grid */}
        <div className="flex-1 max-w-6xl mx-auto w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredTopics.map((topic, index) => {
              const isLocked = index > 0 // Simplified locking logic - in real app, check completion
              const isCompleted = false // In real app, check from progress utils

              return (
                <div
                  key={topic.slug}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden relative"
                >
                  {/* Lock Overlay */}
                  {isLocked && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
                      <div className="text-center">
                        <div className="text-4xl mb-2">🔒</div>
                        <p className="text-white text-sm font-semibold">Locked</p>
                      </div>
                    </div>
                  )}

                  {/* Completed Badge */}
                  {isCompleted && (
                    <div className="absolute top-3 right-3 z-10">
                      <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg">
                        ✓
                      </div>
                    </div>
                  )}

                  {/* Card Content */}
                  <div className="p-6 flex flex-col items-center">
                    {/* Icon Circle */}
                    <div className="w-20 h-20 bg-gradient-to-br from-[#E8F5E9] to-[#4CAF50] rounded-full flex items-center justify-center mb-4 shadow-md">
                      <span className="text-4xl">{topic.icon}</span>
                    </div>

                    {/* Topic Name */}
                    <h3 className="text-base font-bold text-[#2D2D2D] text-center mb-2">
                      {topic.name}
                    </h3>

                    {/* Difficulty Badge */}
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold mb-4 ${DIFFICULTY_COLORS[topic.difficulty]}`}>
                      {topic.difficulty}
                    </span>

                    {/* Game Name */}
                    <p className="text-sm text-[#666666] text-center mb-4">
                      {topic.game}
                    </p>

                    {/* Play Button */}
                    <button
                      type="button"
                      onClick={() => handlePlayTopic(topic)}
                      disabled={isLocked}
                      className={`w-full py-3 rounded-full font-semibold transition-all ${
                        isLocked
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-[#4CAF50] to-[#388E3C] text-white hover:from-[#388E3C] hover:to-[#2E7D32] shadow-lg'
                      }`}
                    >
                      {isLocked ? 'Locked' : 'Play'}
                    </button>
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

export default ModuleGamesPage
