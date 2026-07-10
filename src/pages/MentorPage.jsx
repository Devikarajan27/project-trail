import { useState, useEffect } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import StudentBottomNav from '../components/StudentBottomNav'

const DUMMY_RESPONSES = {
  loops: "Loops repeat code multiple times. Try the Loop Tracer game again! Watch this: youtube.com/loops-python",
  function: "Functions are reusable code blocks. Check W3Schools Python functions guide.",
  variables: "Variables store data values. Review the Name That Variable game to practice!",
  types: "Python has different data types like strings, integers, floats, and booleans. Try Type Sorting game!",
  conditionals: "Conditionals let code make decisions. Practice with the Which Path game!",
  recursion: "Recursion is when a function calls itself. Try the Recursion Unravel game to understand it better!",
  debugging: "Debugging is finding and fixing errors. Play Debug or Die to improve your skills!",
  default: "That's a great question! I recommend reviewing the related game in your module and checking the resources below.",
}

const TOPIC_RESOURCES = {
  'Fix the Flow': {
    youtube: 'https://www.youtube.com/results?search_query=python+flow+control+tutorial',
    suggestion: 'Retry Fix the Flow game',
    description: 'Learn about program flow and logic',
  },
  'Predict Output': {
    youtube: 'https://www.youtube.com/results?search_query=python+operators+tutorial',
    suggestion: 'Review Predict Output game',
    description: 'Master Python operators and expressions',
  },
  'Which Path': {
    youtube: 'https://www.youtube.com/results?search_query=python+if+else+tutorial',
    suggestion: 'Practice Which Path game',
    description: 'Understand conditional statements',
  },
  'Name That Variable': {
    youtube: 'https://www.youtube.com/results?search_query=python+variables+tutorial',
    suggestion: 'Review Name That Variable game',
    description: 'Learn about variable naming conventions',
  },
  'Debug or Die': {
    youtube: 'https://www.youtube.com/results?search_query=python+debugging+tutorial',
    suggestion: 'Play Debug or Die again',
    description: 'Improve your debugging skills',
  },
  'Type Sorting': {
    youtube: 'https://www.youtube.com/results?search_query=python+data+types+tutorial',
    suggestion: 'Retry Type Sorting game',
    description: 'Understand Python data types',
  },
  'Function Builder': {
    youtube: 'https://www.youtube.com/results?search_query=python+functions+tutorial',
    suggestion: 'Review Function Builder game',
    description: 'Learn about function structure',
  },
  'Loop Tracer': {
    youtube: 'https://www.youtube.com/results?search_query=python+loops+tutorial',
    suggestion: 'Practice Loop Tracer game',
    description: 'Master for and while loops',
  },
  'Recursion Unravel': {
    youtube: 'https://www.youtube.com/results?search_query=python+recursion+tutorial',
    suggestion: 'Try Recursion Unravel game',
    description: 'Understand recursive functions',
  },
  'Build the Class': {
    youtube: 'https://www.youtube.com/results?search_query=python+classes+oop+tutorial',
    suggestion: 'Review Build the Class game',
    description: 'Learn about classes and objects',
  },
  'Error Hunter': {
    youtube: 'https://www.youtube.com/results?search_query=python+exceptions+errors+tutorial',
    suggestion: 'Play Error Hunter again',
    description: 'Understand common Python errors',
  },
  'Real World Mission': {
    youtube: 'https://www.youtube.com/results?search_query=python+file+handling+tutorial',
    suggestion: 'Retry Real World Mission',
    description: 'Learn file I/O operations',
  },
  'Package Quest': {
    youtube: 'https://www.youtube.com/results?search_query=python+packages+pip+tutorial',
    suggestion: 'Review Package Quest game',
    description: 'Understand Python packages',
  },
}

const EXTERNAL_RESOURCES = [
  {
    title: 'Python Loops Tutorial',
    description: 'Learn about for and while loops',
    url: 'https://www.youtube.com/results?search_query=python+loops+tutorial',
    icon: '📺',
  },
  {
    title: 'W3Schools Python Guide',
    description: 'Comprehensive Python documentation',
    url: 'https://www.w3schools.com/python/',
    icon: '📚',
  },
  {
    title: 'GeeksForGeeks Python',
    description: 'Python tutorials and examples',
    url: 'https://www.geeksforgeeks.org/python-programming-language/',
    icon: '💻',
  },
]

function MentorPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state

  if (!user?.email) {
    return <Navigate to="/" replace />
  }

  if (user.role !== 'student') {
    return <Navigate to="/professor" replace state={user} />
  }

  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your AI Mentor. Ask me anything about Python concepts you're learning!" }
  ])
  const [input, setInput] = useState('')
  const [weakAreas, setWeakAreas] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    try {
      const scores = JSON.parse(localStorage.getItem('learnquest_scores') || '{}')
      const weakTopics = Object.entries(scores)
        .filter(([topic, score]) => score < 3)
        .map(([topic, score]) => ({
          topic,
          score,
          ...TOPIC_RESOURCES[topic],
        }))
      setWeakAreas(weakTopics)
    } catch (error) {
      console.error('Failed to load scores:', error)
    }
  }, [])

  const handleSendMessage = async () => {
    if (!input.trim()) return

    const userMessage = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMessage])
    const studentQuestion = input
    setInput('')
    setLoading(true)

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are a friendly programming tutor for a college student learning Python. Answer this question in a clear, structured way using short paragraphs or bullet points. Keep it concise (max 100 words). Use simple language suitable for beginners.\n\nQuestion: ${studentQuestion}`
              }]
            }]
          })
        }
      )

      if (!response.ok) {
        throw new Error('API request failed')
      }

      const data = await response.json()
      const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "I couldn't generate a response. Please try again."

      setMessages((prev) => [...prev, { role: 'assistant', content: aiResponse }])
    } catch (error) {
      console.error('Error calling Gemini API:', error)
      setMessages((prev) => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble connecting right now. Please try again later." }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#F0F4F8] via-[#E8F5E9] to-[#F0F4F8] flex flex-col relative overflow-hidden">
      {/* Decorative background pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-30">
        <div className="absolute top-20 left-10 w-32 h-32 bg-[#4CAF50]/10 rounded-full blur-3xl"></div>
        <div className="absolute top-40 right-20 w-40 h-40 bg-[#7ED321]/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-40 left-1/4 w-36 h-36 bg-[#F5C842]/10 rounded-full blur-3xl"></div>
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <span className="text-xl sm:text-2xl font-bold text-[#4CAF50] shrink-0">
            LearnQuest
          </span>
          <button
            type="button"
            onClick={() => navigate('/login', { replace: true })}
            className="shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 text-sm bg-[#4CAF50] text-white font-semibold rounded-lg hover:bg-[#388E3C] transition-colors"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 pb-24 space-y-6 relative z-10">
        {/* Decorative Header Section */}
        <section className="text-center relative">
          {/* Decorative icon cluster */}
          <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 flex gap-2 opacity-20">
            <span className="text-3xl">📚</span>
            <span className="text-3xl">💡</span>
            <span className="text-3xl">🎯</span>
          </div>
          
          {/* AI Icon Badge */}
          <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br from-[#4CAF50] to-[#7ED321] rounded-full shadow-lg mb-4 animate-pulse">
            <span className="text-4xl sm:text-5xl">🤖</span>
          </div>
          
          <h1 className="text-3xl sm:text-4xl font-bold text-[#2D3436] mb-2">
            AI Mentor
          </h1>
          <p className="text-base sm:text-lg text-[#636E72] font-medium">
            Your Personal Learning Guide
          </p>
          
          {/* Decorative line */}
          <div className="mt-4 flex justify-center gap-2">
            <div className="w-12 h-1 bg-[#4CAF50] rounded-full"></div>
            <div className="w-4 h-1 bg-[#7ED321] rounded-full"></div>
            <div className="w-2 h-1 bg-[#F5C842] rounded-full"></div>
          </div>
        </section>

        {/* Weak Areas Section */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5 sm:p-6">
          <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] mb-4 flex items-center gap-2">
            <span className="text-2xl">⚠️</span>
            Your Weak Areas
          </h2>
          {weakAreas.length === 0 ? (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#4CAF50] to-[#7ED321] rounded-full mb-4">
                <span className="text-3xl">🎉</span>
              </div>
              <p className="text-[#636E72] font-medium">Great job! No weak areas detected yet. Keep playing games to track your progress!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {weakAreas.map((area, index) => (
                <div
                  key={index}
                  className="relative overflow-hidden bg-gradient-to-r from-[#FFF8E1] to-[#FFF3E0] rounded-2xl border-l-4 border-[#F5C842] shadow-md hover:shadow-lg transition-shadow"
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-[#F5C842] rounded-full flex items-center justify-center shrink-0">
                          <span className="text-lg">⚠️</span>
                        </div>
                        <div>
                          <p className="font-bold text-[#2D3436]">{area.topic}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex-1 w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-[#F5C842] to-[#FFA726] rounded-full transition-all duration-500"
                                style={{ width: `${(area.score / 5) * 100}%` }}
                              ></div>
                            </div>
                            <span className="text-xs font-semibold text-[#F5C842]">{area.score}/5</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <a
                          href={area.youtube}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-2 bg-[#4CAF50] text-white text-sm font-semibold rounded-lg hover:bg-[#388E3C] transition-colors"
                        >
                          <span>📺</span>
                          <span>Watch Tutorial</span>
                        </a>
                        <button
                          onClick={() => navigate('/dashboard', { state: user })}
                          className="inline-flex items-center gap-1 px-3 py-2 bg-[#7ED321] text-white text-sm font-semibold rounded-lg hover:bg-[#6BC41E] transition-colors"
                        >
                          <span>🎮</span>
                          <span>Practice Now</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Chat Section */}
        <section className="bg-white rounded-2xl shadow-lg border border-gray-100 p-5 sm:p-6">
          <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] mb-4 flex items-center gap-2">
            <span className="text-2xl">💬</span>
            Ask AI Mentor
          </h2>
          <div className="h-80 overflow-y-auto mb-4 space-y-4 p-4 bg-gradient-to-br from-[#F0F4F8] to-[#E8F5E9] rounded-lg">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex items-end gap-3 animate-fade-in ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 bg-gradient-to-br from-[#4CAF50] to-[#7ED321] rounded-full flex items-center justify-center shrink-0 shadow-md">
                    <span className="text-sm">🤖</span>
                  </div>
                )}
                <div
                  className={`max-w-[80%] p-3 sm:p-4 rounded-2xl whitespace-pre-wrap shadow-sm ${
                    message.role === 'user'
                      ? 'bg-gradient-to-br from-[#4CAF50] to-[#7ED321] text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-[#2D3436] rounded-bl-sm'
                  }`}
                >
                  {message.content}
                </div>
                {message.role === 'user' && (
                  <div className="w-8 h-8 bg-[#4CAF50] rounded-full flex items-center justify-center shrink-0 shadow-md">
                    <span className="text-sm">👤</span>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-end gap-3 justify-start">
                <div className="w-8 h-8 bg-gradient-to-br from-[#4CAF50] to-[#7ED321] rounded-full flex items-center justify-center shrink-0 shadow-md">
                  <span className="text-sm">🤖</span>
                </div>
                <div className="bg-white border border-gray-200 text-[#2D3436] p-3 sm:p-4 rounded-2xl rounded-bl-sm shadow-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#4CAF50] rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-[#7ED321] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-[#F5C842] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about loops, functions, variables..."
              disabled={loading}
              className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] focus:border-[#4CAF50] disabled:opacity-50 transition-all"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              disabled={loading}
              className="px-6 py-3 bg-gradient-to-r from-[#4CAF50] to-[#7ED321] text-white font-semibold rounded-xl hover:shadow-lg hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? 'Sending...' : 'Send'}
            </button>
          </div>
        </section>

        {/* External Resources Section */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-[#2D3436] mb-4 flex items-center gap-2">
            <span className="text-2xl">📚</span>
            Recommended Resources
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {EXTERNAL_RESOURCES.map((resource, index) => (
              <a
                key={index}
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`relative overflow-hidden bg-white rounded-2xl shadow-md border-l-4 p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${
                  index === 0 ? 'border-[#FF0000]' : index === 1 ? 'border-[#4CAF50]' : 'border-[#2196F3]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    index === 0 ? 'bg-gradient-to-br from-[#FF0000] to-[#FF5252]' : index === 1 ? 'bg-gradient-to-br from-[#4CAF50] to-[#7ED321]' : 'bg-gradient-to-br from-[#2196F3] to-[#42A5F5]'
                  }`}>
                    <span className="text-2xl">{resource.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#2D3436] text-sm sm:text-base">{resource.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#636E72]">{resource.description}</p>
                  </div>
                </div>
                <div className="absolute top-2 right-2 opacity-10">
                  <span className="text-4xl">{resource.icon}</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      </main>

      <StudentBottomNav active="Mentor" user={user} />
    </div>
  )
}

export default MentorPage
