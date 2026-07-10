import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import supabase from '../supabase'

function LoginPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('login')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)

  const [fullName, setFullName] = useState('')
  const [signupEmail, setSignupEmail] = useState('')
  const [signupPassword, setSignupPassword] = useState('')
  const [showSignupPassword, setShowSignupPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [classCode, setClassCode] = useState('')
  const [role, setRole] = useState('student')
  const [loading, setLoading] = useState(false)
  const [showProfileCompletion, setShowProfileCompletion] = useState(false)
  const [googleUser, setGoogleUser] = useState(null)
  const [profileFullName, setProfileFullName] = useState('')
  const [profileRole, setProfileRole] = useState('student')
  const [profileClassCode, setProfileClassCode] = useState('')
  const location = useLocation()

  const handleForgotPassword = async () => {
    if (!loginEmail) {
      setError('Please enter your email first')
      return
    }
    
    const { error } = await supabase.auth.resetPasswordForEmail(loginEmail)
    
    if (error) {
      setError('Failed to send reset email')
    } else {
      setSuccess('Password reset link sent to your email!')
    }
  }

  // Handle OAuth callback
  useEffect(() => {
    const handleOAuthCallback = async () => {
      const hash = window.location.hash
      if (hash.includes('access_token')) {
        setLoading(true)
        try {
          const { data: { session }, error } = await supabase.auth.getSession()
          if (error) {
            setError('Authentication failed: ' + error.message)
            setLoading(false)
            return
          }

          if (session?.user) {
            // Check if user exists in users table
            const { data: userData, error: userError } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single()

            if (userError || !userData) {
              // New user - show profile completion
              setGoogleUser(session.user)
              setProfileFullName(session.user.user_metadata?.full_name || session.user.user_metadata?.name || '')
              setShowProfileCompletion(true)
              setLoading(false)
            } else {
              // Existing user - redirect to dashboard
              const user = {
                email: userData.email,
                full_name: userData.full_name,
                role: userData.role,
                class_code: userData.class_code,
              }
              if (userData.role === 'professor') {
                navigate('/professor', { state: user })
              } else {
                navigate('/dashboard', { state: user })
              }
            }
          }
        } catch (error) {
          console.error('OAuth callback error:', error)
          setError('Login failed')
          setLoading(false)
        }
      }
    }

    handleOAuthCallback()
  }, [])

  const handleProfileCompletion = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      let classCodeToUse = profileClassCode

      if (profileRole === 'professor') {
        // Generate class code for professor
        classCodeToUse = Math.floor(100000 + Math.random() * 900000).toString()
      } else {
        // Validate class code for student
        const { data: profData, error: profError } = await supabase
          .from('users')
          .select('id')
          .eq('class_code', profileClassCode)
          .eq('role', 'professor')
          .single()

        if (profError || !profData) {
          setError('Invalid class code!')
          setLoading(false)
          return
        }
      }

      // Insert user into users table
      const { error: insertError } = await supabase.from('users').insert([{
        id: googleUser.id,
        full_name: profileFullName,
        email: googleUser.email,
        role: profileRole,
        class_code: classCodeToUse,
        xp: 0,
        level: 1,
        streak: 0,
        ...(profileRole === 'student' ? { module1_start_date: new Date().toISOString() } : {})
      }])

      if (insertError) {
        setError('Failed to create profile: ' + insertError.message)
        setLoading(false)
        return
      }

      const user = {
        email: googleUser.email,
        full_name: profileFullName,
        role: profileRole,
        class_code: classCodeToUse,
      }

      if (profileRole === 'professor') {
        setSuccess(`Account created! Your class code is: ${classCodeToUse}\nShare this with your students!`)
        setTimeout(() => {
          navigate('/professor', { state: user })
        }, 2000)
      } else {
        setSuccess('Account created successfully!')
        setTimeout(() => {
          navigate('/dashboard', { state: user })
        }, 2000)
      }
    } catch (error) {
      console.error('Profile completion error:', error)
      setError('Failed to complete profile')
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/login`
      }
    })
    if (error) {
      setError('Google login failed: ' + error.message)
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    console.log('=== LOGIN START ===')
    console.log('Email:', loginEmail)

    // Real Supabase login
    console.log('Using Supabase login')
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      })

      if (error) {
        console.error('Supabase login error:', error)
        setError('Invalid email or password')
        setLoading(false)
        return
      }

      console.log('Supabase login successful, user ID:', data.user?.id)

      // Check role and redirect
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('role, full_name, email, class_code')
        .eq('id', data.user?.id)
        .single()

      if (userError || !userData) {
        console.error('Failed to fetch user data:', userError)
        setError('User data not found')
        setLoading(false)
        return
      }

      console.log('User role:', userData.role)

      const user = {
        email: userData.email,
        full_name: userData.full_name,
        role: userData.role,
        class_code: userData.class_code,
      }

      if (userData.role === 'professor') {
        navigate('/professor', { state: user })
      } else {
        navigate('/dashboard', { state: user })
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('Login failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSignUp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    console.log('=== SIGNUP START ===')
    console.log('Role:', role)
    console.log('Email:', signupEmail)
    console.log('Full Name:', fullName)

    try {
      if (role === 'professor') {
        // PROFESSOR SIGNUP
        const classCode = Math.floor(100000 + Math.random() * 900000).toString()
        console.log('Generated class code for professor:', classCode)

        const { data, error } = await supabase.auth.signUp({
          email: signupEmail,
          password: signupPassword,
          options: {
            data: {
              full_name: fullName,
              role: 'professor',
              class_code: classCode
            }
          }
        })

        if (error) {
          console.error('Professor auth signup error:', error)
          setError(error.message)
          setLoading(false)
          return
        }

        console.log('Professor auth signup successful, user ID:', data.user?.id)

        const { error: insertError } = await supabase.from('users').insert([{
          id: data.user?.id,
          full_name: fullName,
          email: signupEmail,
          role: 'professor',
          class_code: classCode,
          xp: 0,
          level: 1,
          streak: 0,
        }])

        if (insertError) {
          console.error('Professor insert error:', insertError)
          setError(insertError.message)
          setLoading(false)
          return
        }

        console.log('Professor signup complete')
        setSuccess(`Account created! Your class code is: ${classCode}\nShare this with your students!`)
        setLoading(false)
      } else {
        // STUDENT SIGNUP
        console.log('Validating student class code:', classCode)

        const { data: profData, error: profError } = await supabase
          .from('users')
          .select('id')
          .eq('class_code', classCode)
          .eq('role', 'professor')
          .single()

        if (profError || !profData) {
          console.error('Invalid class code:', profError)
          setError('Invalid class code!')
          setLoading(false)
          return
        }

        console.log('Class code validated successfully')

        const { data, error } = await supabase.auth.signUp({
          email: signupEmail,
          password: signupPassword,
          options: {
            data: {
              full_name: fullName,
              role: 'student',
              class_code: classCode
            }
          }
        })

        if (error) {
          console.error('Student auth signup error:', error)
          setError(error.message)
          setLoading(false)
          return
        }

        console.log('Student auth signup successful, user ID:', data.user?.id)

        const { error: insertError } = await supabase.from('users').insert([{
          id: data.user?.id,
          full_name: fullName,
          email: signupEmail,
          role: 'student',
          class_code: classCode,
          xp: 0,
          level: 1,
          streak: 0,
          module1_start_date: new Date().toISOString(),
        }])

        if (insertError) {
          console.error('Student insert error:', insertError)
          setError(insertError.message)
          setLoading(false)
          return
        }

        console.log('Student signup complete')
        setSuccess('Account created successfully!')
        setLoading(false)

        // Redirect after 2 seconds
        setTimeout(() => {
          navigate('/dashboard', {
            state: {
              email: signupEmail,
              full_name: fullName,
              role: 'student',
              class_code: classCode,
            }
          })
        }, 2000)
      }
    } catch (error) {
      console.error('Signup error:', error)
      setError(error.message || 'Sign up failed')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full relative overflow-hidden animate-fade-in">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src="/login page illustration.png"
          alt="Background"
          className="w-full h-full object-cover"
        />
        {/* Overlay for readability */}
        <div className="absolute inset-0 bg-white/35"></div>
      </div>
      
      {/* Abstract geometric shapes - circles and blobs */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-white/10 rounded-full blur-2xl animate-float-up" style={{ animationDelay: '0s' }}></div>
      <div className="absolute top-40 right-20 w-24 h-24 bg-white/8 rounded-full blur-xl animate-float-up" style={{ animationDelay: '1s' }}></div>
      <div className="absolute bottom-32 left-1/4 w-40 h-40 bg-white/6 rounded-full blur-3xl animate-float-up" style={{ animationDelay: '2s' }}></div>
      <div className="absolute bottom-20 right-1/3 w-28 h-28 bg-white/10 rounded-full blur-2xl animate-float-up" style={{ animationDelay: '1.5s' }}></div>
      
      {/* Dotted patterns */}
      <div className="absolute top-1/4 left-20 w-16 h-16 bg-white/5 rounded-full" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '8px 8px' }}></div>
      <div className="absolute bottom-1/3 right-16 w-20 h-20 bg-white/5 rounded-full" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)', backgroundSize: '10px 10px' }}></div>
      
      {/* Soft glowing particles */}
      <div className="absolute top-16 left-1/3 w-2 h-2 bg-white/40 rounded-full animate-pulse"></div>
      <div className="absolute top-32 right-1/4 w-3 h-3 bg-white/30 rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
      <div className="absolute bottom-40 left-1/2 w-2 h-2 bg-white/35 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
      <div className="absolute bottom-16 right-1/3 w-2 h-2 bg-white/40 rounded-full animate-pulse" style={{ animationDelay: '1.5s' }}></div>
      
      {/* Glassmorphism cards - Left side */}
      <div className="absolute top-24 left-8 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '0.2s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">📚</span>
          <div>
            <p className="text-white font-semibold text-sm">+50 XP</p>
            <p className="text-white/70 text-xs">Reading Bonus</p>
          </div>
        </div>
      </div>
      
      <div className="absolute top-48 left-16 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '0.8s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏆</span>
          <div>
            <p className="text-white font-semibold text-sm">Level Up!</p>
            <p className="text-white/70 text-xs">New Badge</p>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-40 left-12 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '1.2s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔥</span>
          <div>
            <p className="text-white font-semibold text-sm">Daily Streak</p>
            <p className="text-white/70 text-xs">7 Days</p>
          </div>
        </div>
      </div>
      
      {/* Glassmorphism cards - Right side */}
      <div className="absolute top-32 right-12 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '0.4s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🧩</span>
          <div>
            <p className="text-white font-semibold text-sm">Puzzle Solved</p>
            <p className="text-white/70 text-xs">+25 XP</p>
          </div>
        </div>
      </div>
      
      <div className="absolute top-56 right-8 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '1s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <div>
            <p className="text-white font-semibold text-sm">Graduation</p>
            <p className="text-white/70 text-xs">Module Complete</p>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-32 right-16 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '1.6s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">⭐</span>
          <div>
            <p className="text-white font-semibold text-sm">Achievement</p>
            <p className="text-white/70 text-xs">Unlocked!</p>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-52 right-10 bg-white/15 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white/20 animate-float-up" style={{ animationDelay: '2s' }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">📊</span>
          <div>
            <p className="text-white font-semibold text-sm">Progress</p>
            <p className="text-white/70 text-xs">85% Done</p>
          </div>
        </div>
      </div>
      
      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">
          {/* Profile Completion Modal */}
          {showProfileCompletion ? (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h1 className="text-4xl font-bold mb-2">
                  <span className="text-[#D7F24A]">Learn</span>
                  <span className="text-[#4CAF50]">Quest</span>
                </h1>
                <p className="text-lg font-semibold text-[#2D2D2D]">
                  Complete Your Profile
                </p>
                <p className="text-sm text-[#666666]">
                  Welcome, {googleUser?.email}
                </p>
              </div>

              <form onSubmit={handleProfileCompletion} className="space-y-4">
                <div>
                  <label htmlFor="profile-full-name" className="sr-only">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">👤</span>
                    <input
                      id="profile-full-name"
                      type="text"
                      placeholder="Full Name"
                      value={profileFullName}
                      onChange={(e) => setProfileFullName(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#666666] mb-2">I am a:</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="student"
                        checked={profileRole === 'student'}
                        onChange={(e) => setProfileRole(e.target.value)}
                        className="mr-2 accent-[#D7F24A]"
                      />
                      <span className="text-[#2D2D2D]">Student</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="professor"
                        checked={profileRole === 'professor'}
                        onChange={(e) => setProfileRole(e.target.value)}
                        className="mr-2 accent-[#D7F24A]"
                      />
                      <span className="text-[#2D2D2D]">Professor</span>
                    </label>
                  </div>
                </div>

                {profileRole === 'student' && (
                  <div>
                    <label htmlFor="profile-class-code" className="sr-only">
                      Class Code
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">🎓</span>
                      <input
                        id="profile-class-code"
                        type="text"
                        placeholder="Enter 6-digit class code"
                        value={profileClassCode}
                        onChange={(e) => setProfileClassCode(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                      />
                    </div>
                  </div>
                )}

                {profileRole === 'professor' && (
                  <p className="text-xs text-[#666666]">
                    A random class code will be generated for you
                  </p>
                )}

                {error && (
                  <p className="text-[#EF4444] text-sm text-center">{error}</p>
                )}

                {success && (
                  <p className="text-[#4CAF50] text-sm text-center whitespace-pre-line">{success}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-[#4CAF50] to-[#45A049] text-white font-semibold rounded-full hover:from-[#45A049] hover:to-[#3D8B40] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {loading ? 'Creating account...' : 'Complete Profile'}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Logo */}
              <div className="text-center mb-6">
                <h1 className="text-4xl font-bold mb-2">
                  <span className="text-[#D7F24A]">Learn</span>
                  <span className="text-[#4CAF50]">Quest</span>
                </h1>
                <p className="text-lg font-semibold text-[#2D2D2D]">
                  Welcome Back! 👋
                </p>
                <p className="text-sm text-[#666666]">
                  Continue your learning adventure
                </p>
              </div>

          <div className="flex border-b border-[#CDEB3A] mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login')
                setError('')
              }}
              className={`flex-1 pb-3 text-sm font-semibold transition-colors ${
                activeTab === 'login'
                  ? 'text-[#D7F24A] border-b-2 border-[#D7F24A]'
                  : 'text-[#666666]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('signup')
                setError('')
              }}
              className={`flex-1 pb-3 text-sm font-semibold transition-colors ${
                activeTab === 'signup'
                  ? 'text-[#D7F24A] border-b-2 border-[#D7F24A]'
                  : 'text-[#666666]'
              }`}
            >
              Sign Up
            </button>
          </div>

        {activeTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="sr-only">
                Email
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">📧</span>
                <input
                  id="login-email"
                  type="email"
                  placeholder="Email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">🔒</span>
                <input
                  id="login-password"
                  type={showLoginPassword ? "text" : "password"}
                  placeholder="Password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#666666] hover:text-[#D7F24A] cursor-pointer"
                >
                  {showLoginPassword ? "�" : "�👁️"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input type="checkbox" className="mr-2 accent-[#D7F24A]" />
                <span className="text-sm text-[#666666]">Remember me</span>
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm text-black hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {error && (
              <p className="text-[#EF4444] text-sm text-center">{error}</p>
            )}

            {success && (
              <p className="text-[#4CAF50] text-sm text-center whitespace-pre-line">{success}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-[#2E7D32] to-[#388E3C] text-white font-semibold rounded-full hover:from-[#388E3C] hover:to-[#43A047] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#CDEB3A]"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-[#666666]">OR</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3 border-2 border-[#CDEB3A] rounded-full text-[#2D2D2D] font-semibold hover:bg-[#CDEB3A] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="text-xl">G</span>
              <span className="text-sm">Google</span>
            </button>

            <p className="text-center text-sm text-[#666666]">
              Don't have an account? <a href="#" onClick={() => setActiveTab('signup')} className="text-black hover:underline font-semibold">Sign up</a>
            </p>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label htmlFor="full-name" className="sr-only">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">👤</span>
                <input
                  id="full-name"
                  type="text"
                  placeholder="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="signup-email" className="sr-only">
                Email
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">📧</span>
                <input
                  id="signup-email"
                  type="email"
                  placeholder="Email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="signup-password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">🔒</span>
                <input
                  id="signup-password"
                  type={showSignupPassword ? "text" : "password"}
                  placeholder="Password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#666666] hover:text-[#D7F24A] cursor-pointer"
                >
                  {showSignupPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="confirm-password" className="sr-only">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">🔒</span>
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm Password"
                  className="w-full pl-12 pr-12 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#666666] hover:text-[#D7F24A] cursor-pointer"
                >
                  {showConfirmPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#666666] mb-2">I am a:</label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="student"
                    checked={role === 'student'}
                    onChange={(e) => setRole(e.target.value)}
                    className="mr-2 accent-[#D7F24A]"
                  />
                  <span className="text-[#2D2D2D]">Student</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="professor"
                    checked={role === 'professor'}
                    onChange={(e) => setRole(e.target.value)}
                    className="mr-2 accent-[#D7F24A]"
                  />
                  <span className="text-[#2D2D2D]">Professor</span>
                </label>
              </div>
            </div>
            {role === 'student' && (
              <div>
                <label htmlFor="class-code" className="sr-only">
                  Class Code
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#666666]">🎓</span>
                  <input
                    id="class-code"
                    type="text"
                    placeholder="Enter 6-digit class code"
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-[#F5F5F5] rounded-full focus:outline-none focus:ring-2 focus:ring-[#D7F24A] focus:border-transparent text-[#2D2D2D] placeholder-[#999999]"
                  />
                </div>
              </div>
            )}
            {role === 'professor' && (
              <p className="text-xs text-[#666666]">
                A random class code will be generated for you after signup
              </p>
            )}

            {error && (
              <p className="text-[#EF4444] text-sm text-center">{error}</p>
            )}

            {success && (
              <p className="text-[#4CAF50] text-sm text-center whitespace-pre-line">{success}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-[#4CAF50] to-[#45A049] text-white font-semibold rounded-full hover:from-[#45A049] hover:to-[#3D8B40] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#CDEB3A]"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-[#666666]">OR</span>
              </div>
            </div>

            <button
              type="button"
              className="w-full py-3 border-2 border-[#CDEB3A] rounded-full text-[#2D2D2D] font-semibold hover:bg-[#CDEB3A] transition-all flex items-center justify-center gap-2"
            >
              <span className="text-xl">G</span>
            </button>

            <p className="text-center text-sm text-[#666666]">
              Already have an account? <a href="#" onClick={() => setActiveTab('login')} className="text-black hover:underline font-semibold">Login</a>
            </p>
          </form>
        )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginPage
