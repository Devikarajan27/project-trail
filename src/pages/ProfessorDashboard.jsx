import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import supabase from '../supabase'
import * as pdfjsLib from 'pdfjs-dist'

// Set up PDF.js worker using unpkg (more reliable than cdnjs)
try {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`
  console.log('PDF.js worker configured:', pdfjsLib.GlobalWorkerOptions.workerSrc)
} catch (error) {
  console.error('Failed to configure PDF.js worker:', error)
}

const MODULES = [
  {
    id: 1,
    name: 'Problem Solving',
    topics: [
      'Sequence, Selection, Repetition',
      'Expressions & Logic',
      'Selection & Conditions',
      'Variables & Data Organization'
    ]
  },
  {
    id: 2,
    name: 'Basics of Python',
    topics: [
      'Python Syntax & Basic Structure',
      'Variables & Data Types',
      'Functions',
      'Loops & Iterations',
      'Recursion'
    ]
  },
  {
    id: 3,
    name: 'Advanced Concepts',
    topics: [
      'Object Oriented Programming',
      'Errors & Debugging',
      'Reading & Writing Data',
      'Python Packages'
    ]
  },
]

const MODULE_1_TOPICS = ['Sequence, Selection, Repetition', 'Expressions & Logic', 'Selection & Conditions', 'Variables & Data Organization']
const MODULE_2_TOPICS = ['Python Syntax & Basic Structure', 'Variables & Data Types', 'Functions', 'Loops & Iterations', 'Recursion']
const MODULE_3_TOPICS = ['Object Oriented Programming', 'Errors & Debugging', 'Reading & Writing Data', 'Python Packages']

function calculateStudentStatus(student) {
  if (student.xp === 0) return 'Critical'
  if (student.streak === 0 || student.xp < 100 || (student.level === 1 && student.xp > 0)) return 'At Risk'
  return 'Good'
}

function getInitials(name) {
  if (!name) return 'S'
  const parts = name.trim().split(' ')
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return parts[0][0].toUpperCase()
}

function ProfessorDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = location.state

  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedModule, setSelectedModule] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('')
  const [topicFiles, setTopicFiles] = useState([])
  const [questionFiles, setQuestionFiles] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [contentSaved, setContentSaved] = useState(false)
  const [students, setStudents] = useState([])
  const [loadingStudents, setLoadingStudents] = useState(true)
  const [nudgePopup, setNudgePopup] = useState({ show: false, studentId: null, studentName: '' })
  const [nudgeMessage, setNudgeMessage] = useState('')
  const [nudgeSuccess, setNudgeSuccess] = useState('')
  const [nudgeError, setNudgeError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false)
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false)
  const [editProfileName, setEditProfileName] = useState('')
  const [nudges, setNudges] = useState([])
  const [avatarModalOpen, setAvatarModalOpen] = useState(false)
  const [selectedAvatar, setSelectedAvatar] = useState('')
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  // Question Bank state
  const [questionForm, setQuestionForm] = useState({
    questionType: 'mcq',
    question: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: '',
    difficulty: 'low',
    items: '',
    correctOrder: '',
    codeWithBug: '',
    correctFix: ''
  })
  const [savedQuestions, setSavedQuestions] = useState([])
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [questionBankMode, setQuestionBankMode] = useState('manual')
  const [pdfFiles, setPdfFiles] = useState([])
  const [extractedQuestions, setExtractedQuestions] = useState([])
  const [isExtracting, setIsExtracting] = useState(false)
  const [aiGeneratedQuestions, setAiGeneratedQuestions] = useState([])
  const [pdfExtractModule, setPdfExtractModule] = useState('')
  const [pdfExtractTopic, setPdfExtractTopic] = useState('')

  // Previous Papers state
  const [previousPapers, setPreviousPapers] = useState([])
  const [loadingPreviousPapers, setLoadingPreviousPapers] = useState(false)
  const [previousPaperFiles, setPreviousPaperFiles] = useState([])
  const [uploadingPreviousPaper, setUploadingPreviousPaper] = useState(false)

  // Previous Year Papers state
  const [papers, setPapers] = useState([])
  const [loadingPapers, setLoadingPapers] = useState(false)
  const [paperForm, setPaperForm] = useState({
    moduleId: '',
    title: '',
    description: '',
    files: []
  })
  const [uploadingPaper, setUploadingPaper] = useState(false)
  const [previewUrls, setPreviewUrls] = useState({})
  const [uploadStatus, setUploadStatus] = useState([])

  // Flagged Answers state
  const [flaggedAnswers, setFlaggedAnswers] = useState([])
  const [loadingFlaggedAnswers, setLoadingFlaggedAnswers] = useState(false)

  useEffect(() => {
    fetchStudents()
    fetchProfessor()
    if (selectedTopic) {
      fetchQuestions()
    }
  }, [selectedTopic])

  useEffect(() => {
    if (activeTab === 'papers') {
      fetchPapers()
    }
    if (activeTab === 'previous_papers') {
      fetchPreviousPapers()
    }
    if (activeTab === 'flagged_answers') {
      fetchFlaggedAnswers()
    }
  }, [activeTab])

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach(url => {
        if (url) URL.revokeObjectURL(url)
      })
    }
  }, [previewUrls])

  const fetchQuestions = async () => {
    if (!selectedTopic) return
    setLoadingQuestions(true)
    try {
      const { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('topic', selectedTopic)
      if (error) throw error
      setSavedQuestions(data || [])
    } catch (error) {
      console.error('Error fetching questions:', error)
    } finally {
      setLoadingQuestions(false)
    }
  }

  const fetchProfessor = async () => {
    try {
      const { data: authData } = await supabase.auth.getUser()
      if (authData?.user) {
        const { data: profData } = await supabase
          .from('users')
          .select('*')
          .eq('email', authData.user.email)
          .single()
        setCurrentUser(profData)
        if (profData) {
          fetchNudges(profData.id)
        }
      }
    } catch (error) {
      console.error('Error fetching professor:', error)
    }
  }

  const fetchNudges = async (professorId) => {
    try {
      const { data, error } = await supabase
        .from('nudges')
        .select('*, students(full_name)')
        .eq('professor_id', professorId)
        .order('created_at', { ascending: false })
        .limit(5)

      if (error) throw error
      setNudges(data || [])
    } catch (error) {
      console.error('Error fetching nudges:', error)
      setNudges([])
    }
  }

  const fetchStudents = async () => {
    try {
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'student')

      if (usersError) throw usersError

      // Fetch all topic_progress records
      const { data: progressData, error: progressError } = await supabase
        .from('topic_progress')
        .select('*')

      if (progressError) {
        console.error('Could not fetch topic_progress:', progressError)
      }

      const allProgress = progressData || []

      const studentsWithStats = (usersData || []).map(student => {
        const studentProgress = allProgress.filter(p => p.student_id === student.id)
        const completedTopics = studentProgress.filter(p => p.completed).map(p => p.topic_name)

        const mod1Done = MODULE_1_TOPICS.every(t => completedTopics.includes(t)) ? 1 : 0
        const mod2Done = MODULE_2_TOPICS.every(t => completedTopics.includes(t)) ? 1 : 0
        const mod3Done = MODULE_3_TOPICS.every(t => completedTopics.includes(t)) ? 1 : 0
        const modulesCompleted = mod1Done + mod2Done + mod3Done

        // Average score from topic_progress; fall back to XP-based approximation
        const avgScore = studentProgress.length > 0
          ? Math.min(100, Math.round(studentProgress.reduce((sum, p) => sum + (p.score || 0), 0) / studentProgress.length))
          : student.xp > 0 ? Math.min(100, Math.round(student.xp / 10)) : 0

        const needingAttention = studentProgress.filter(p => (p.score || 0) < 40).length
        const workingTowards = studentProgress.filter(p => (p.score || 0) >= 40 && (p.score || 0) < 70).length
        const mastered = studentProgress.filter(p => (p.score || 0) >= 70).length

        return {
          ...student,
          modulesCompleted,
          avgScore,
          needingAttention,
          workingTowards,
          mastered,
          status: calculateStudentStatus(student),
          lastActive: student.last_active ? new Date(student.last_active).toLocaleDateString() : 'Never'
        }
      })

      setStudents(studentsWithStats)
    } catch (error) {
      console.error('Error fetching students:', error)
    } finally {
      setLoadingStudents(false)
    }
  }

  // Derived class stats
  const classStats = useMemo(() => {
    if (students.length === 0) return { avgScore: 0, gradeAvg: 0, onTrack: 0, onTrackPct: 0, onTrackAvg: 0, workingTowards: 0, workingPct: 0, workingAvg: 0, needsAttention: 0, needsPct: 0, needsAvg: 0 }

    const totalScore = students.reduce((sum, s) => sum + s.avgScore, 0)
    const avgScore = Math.round(totalScore / students.length)
    const gradeAvg = Math.round((avgScore * 1.05))

    const onTrackStudents = students.filter(s => s.avgScore >= 70)
    const workingStudents = students.filter(s => s.avgScore >= 40 && s.avgScore < 70)
    const needsStudents = students.filter(s => s.avgScore < 40)

    const pct = (arr) => Math.round((arr.length / students.length) * 100)
    const avg = (arr) => arr.length > 0 ? Math.round(arr.reduce((s, x) => s + x.avgScore, 0) / arr.length) : 0

    return {
      avgScore,
      gradeAvg: Math.min(100, gradeAvg),
      onTrack: onTrackStudents.length,
      onTrackPct: pct(onTrackStudents),
      onTrackAvg: avg(onTrackStudents),
      workingTowards: workingStudents.length,
      workingPct: pct(workingStudents),
      workingAvg: avg(workingStudents),
      needsAttention: needsStudents.length,
      needsPct: pct(needsStudents),
      needsAvg: avg(needsStudents),
    }
  }, [students])

  const alertStudents = students.filter(s => s.status === 'At Risk' || s.status === 'Critical')

  const handleSendNudge = async () => {
    setNudgeError('')
    setNudgeSuccess('')
    if (!nudgeMessage.trim()) { setNudgeError('Please enter a message'); return }
    if (!currentUser?.id) { setNudgeError('Professor ID not found'); return }
    try {
      const { error } = await supabase.from('nudges').insert([{
        professor_id: currentUser.id,
        student_id: nudgePopup.studentId,
        message: nudgeMessage
      }])
      if (error) { setNudgeError('Failed to send nudge: ' + error.message); return }
      setNudgeSuccess('Nudge sent! ✅')
      setNudgeMessage('')
      setNudgePopup({ show: false, studentId: null, studentName: '' })
      setTimeout(() => setNudgeSuccess(''), 3000)
    } catch (error) {
      setNudgeError('Failed to send nudge')
    }
  }

  if (!user?.email) return <Navigate to="/" replace />
  if (user.role !== 'professor') return <Navigate to="/dashboard" replace state={user} />

  const availableTopics = selectedModule ? MODULES.find(m => m.id === parseInt(selectedModule))?.topics || [] : []

  const handleSaveContent = () => {
    const content = {
      module: selectedModule,
      topic: selectedTopic,
      topicFiles: topicFiles.map(f => f.name),
      questionFiles: questionFiles.map(f => f.name),
    }
    const key = `learnquest_content_${MODULES.find(m => m.id === parseInt(selectedModule))?.name}_${selectedTopic}`
    try {
      localStorage.setItem(key, JSON.stringify(content))
      setContentSaved(true)
      alert('Content uploaded successfully! ✅')
    } catch (error) {
      alert('Failed to save content')
    }
  }

  const handleGenerateQuestions = async () => {
    if (!selectedTopic) return
    setIsGenerating(true)
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Generate 10 multiple choice questions for Python programming topic: ${selectedTopic}. Return JSON array only with fields: question, optionA, optionB, optionC, optionD, correctAnswer` }] }]
        })
      }
    )
    try {
      const data = await response.json()
      const content = data.candidates[0].content.parts[0].text
      const questions = JSON.parse(content)
      const aiKey = `learnquest_ai_questions_${selectedTopic}`
      localStorage.setItem(aiKey, JSON.stringify(questions))
      alert('10 questions generated! ✅')
    } catch (error) {
      alert('Failed to generate questions. Please check your API key.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleTopicFileChange = (e) => {
    const files = Array.from(e.target.files)
    const validExtensions = ['.pdf', '.doc', '.docx', '.jpg', '.png', '.jpeg']
    const validFiles = files.filter(file => {
      const ext = '.' + file.name.split('.').pop().toLowerCase()
      return validExtensions.includes(ext)
    })
    if (validFiles.length === 0) { alert('Please upload valid files (PDF, Word, or Images)'); return }
    if (files.length !== validFiles.length) alert('Some files were skipped. Only PDF, Word, and Image files are allowed.')
    setTopicFiles(prev => [...prev, ...validFiles])
  }

  const handleRemoveTopicFile = (index) => setTopicFiles(prev => prev.filter((_, i) => i !== index))
  const handleClearTopicFiles = () => setTopicFiles([])
  const handleQuestionFileChange = (e) => setQuestionFiles(Array.from(e.target.files))

  const handleSaveQuestion = async () => {
    if (!selectedModule || !selectedTopic) { alert('Please select a module and topic first'); return }
    const { questionType, question, optionA, optionB, optionC, optionD, correctAnswer, difficulty, items, correctOrder, codeWithBug, correctFix } = questionForm
    if (!question) { alert('Please enter the question'); return }
    if (questionType === 'mcq' && (!optionA || !optionB || !optionC || !optionD || !correctAnswer)) { alert('Please fill in all MCQ fields'); return }
    if (questionType === 'rearrange' && (!items || !correctOrder)) { alert('Please fill in all rearrange fields'); return }
    if (questionType === 'fill_blank' && !correctAnswer) { alert('Please enter the correct answer'); return }
    if (questionType === 'find_error' && (!codeWithBug || !correctFix)) { alert('Please fill in all find error fields'); return }
    try {
      const questionData = {
        question_type: questionType,
        question,
        correct_answer: correctAnswer,
        difficulty,
        is_ai_generated: false
      }
      if (questionType === 'mcq') { questionData.option_a = optionA; questionData.option_b = optionB; questionData.option_c = optionC; questionData.option_d = optionD }
      else if (questionType === 'rearrange') { questionData.items = items; questionData.correct_order = correctOrder }
      else if (questionType === 'find_error') { questionData.code_with_bug = codeWithBug; questionData.correct_fix = correctFix }
      const { error } = await supabase.from('questions').insert([questionData])
      if (error) throw error
      alert('Question saved successfully! ✅')
      setQuestionForm({ questionType: 'mcq', question: '', optionA: '', optionB: '', optionC: '', optionD: '', correctAnswer: '', difficulty: 'low', items: '', correctOrder: '', codeWithBug: '', correctFix: '' })
      fetchQuestions()
    } catch (error) {
      alert('Failed to save question')
    }
  }

  const handleGenerateAIQuestions = async () => {
    if (!selectedTopic) { alert('Please select a topic first'); return }
    setIsGenerating(true)
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY
    console.log('Gemini API Key:', apiKey)
    const prompt = `Generate 12 multiple choice questions for Python programming topic: ${selectedTopic}. Return JSON array only with fields: question, optionA, optionB, optionC, optionD, correctAnswer, difficulty. Include exactly 4 questions with difficulty "low", 4 with "medium", and 4 with "high".`
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) }
      )
      console.log('API Response:', response)
      const data = await response.json()
      console.log('API Response Data:', data)
      
      if (!response.ok) {
        throw new Error(`API Error (${response.status}): ${JSON.stringify(data)}`)
      }
      
      const content = data.candidates[0].content.parts[0].text
      console.log('Raw content:', content)
      
      // Extract JSON from response - handle markdown code blocks and extra text
      let jsonString = content
      
      // Remove markdown code block markers if present
      jsonString = jsonString.replace(/```json/g, '').replace(/```/g, '')
      
      // Try to extract JSON array
      const jsonMatch = jsonString.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        jsonString = jsonMatch[0]
      }
      
      console.log('Extracted JSON string:', jsonString)
      
      const questions = JSON.parse(jsonString)
      const questionsToSave = questions.map(q => ({
        question: q.question,
        option_a: q.optionA, option_b: q.optionB, option_c: q.optionC, option_d: q.optionD,
        correct_answer: q.correctAnswer, difficulty: q.difficulty, is_ai_generated: true
      }))
      console.log('Questions to save:', questionsToSave)
      console.log('First question structure:', questionsToSave[0])
      
      // Store in state for review instead of auto-saving
      setAiGeneratedQuestions(questionsToSave)
      alert('12 AI questions generated! Review and edit them before saving.')
      fetchQuestions()
    } catch (error) {
      console.log('Error details:', error)
      alert(`Failed to generate questions: ${error.message}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleUpdateAIQuestion = (index, field, value) => {
    const updated = [...aiGeneratedQuestions]
    updated[index][field] = value
    setAiGeneratedQuestions(updated)
  }

  const handleDeleteAIQuestion = (index) => {
    setAiGeneratedQuestions(aiGeneratedQuestions.filter((_, i) => i !== index))
  }

  const handleSaveAllAIQuestions = async () => {
    if (aiGeneratedQuestions.length === 0) return
    try {
      const { error } = await supabase.from('questions').insert(aiGeneratedQuestions)
      if (error) {
        console.log('Supabase error:', error)
        throw error
      }
      alert(`${aiGeneratedQuestions.length} questions saved to question bank! ✅`)
      setAiGeneratedQuestions([])
      fetchQuestions()
    } catch (error) {
      console.log('Error details:', error)
      alert(`Failed to save questions: ${error.message}`)
    }
  }

  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
      let text = ''
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const textContent = await page.getTextContent()
        text += textContent.items.map(item => item.str).join(' ') + '\n'
      }
      return text
    } catch (error) {
      if (error.message && error.message.includes('worker')) throw new Error('PDF processing temporarily unavailable. Please try again or refresh.')
      throw new Error(`PDF extraction failed: ${error.message}`)
    }
  }

  const handlePdfUpload = (e) => {
    const files = Array.from(e.target.files)
    const validFiles = files.filter(file => file.type === 'application/pdf')
    if (validFiles.length === 0) { alert('Please upload PDF files only'); return }
    if (files.length !== validFiles.length) alert('Some files were skipped. Only PDF files are allowed.')
    setPdfFiles(prev => [...prev, ...validFiles])
  }

  const handleRemovePdfFile = (index) => setPdfFiles(prev => prev.filter((_, i) => i !== index))
  const handleClearPdfFiles = () => setPdfFiles([])

  const getFileIcon = (file) => {
    if (file.type === 'application/pdf') return '📄'
    if (file.type.includes('word') || file.name.endsWith('.doc') || file.name.endsWith('.docx')) return '📝'
    if (file.type.startsWith('image/')) return '🖼️'
    return '📎'
  }

  const handleExtractQuestions = async () => {
    if (pdfFiles.length === 0) { alert('Please upload PDF files first'); return }
    setIsExtracting(true)
    setExtractedQuestions([])
    try {
      let allExtractedText = ''
      for (const pdfFile of pdfFiles) {
        const text = await extractTextFromPDF(pdfFile)
        allExtractedText += text + '\n\n--- END OF FILE ---\n\n'
      }
      const showRawText = confirm(`Extracted ${allExtractedText.length} characters from ${pdfFiles.length} PDF(s).\n\nClick OK to proceed with AI extraction, or Cancel to see the raw text first.`)
      if (!showRawText) { alert('Raw extracted text (first 1000 chars):\n\n' + allExtractedText.substring(0, 1000)); setIsExtracting(false); return }
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY
      if (!apiKey) throw new Error('Gemini API key not found. Please add VITE_GEMINI_API_KEY to your .env file.')
      const prompt = `Extract ONLY the actual quiz/exam questions from this text. IGNORE headers, course codes, submission dates, instructions, and course outcomes (CO1, CO2 etc). For EACH question found, return JSON with: question, has_options, option_a, option_b, option_c, option_d, correct_answer, difficulty. Return ONLY valid JSON array.\n\nText:\n${allExtractedText}`
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      })
      if (!response.ok) throw new Error(`Gemini API error (${response.status})`)
      const data = await response.json()
      const content = data.candidates[0].content.parts[0].text
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      const questions = JSON.parse(jsonMatch ? jsonMatch[0] : content)
      // Auto-assign topic if pre-selected
      const autoTopic = pdfExtractTopic || ''
      setExtractedQuestions(questions.map((q, index) => ({ ...q, id: index, topic: autoTopic })))
      alert(`${questions.length} questions extracted from ${pdfFiles.length} PDF(s)! Review and save them.`)
    } catch (error) {
      alert(`Failed to extract questions: ${error.message}`)
    } finally {
      setIsExtracting(false)
    }
  }

  const handleUpdateExtractedQuestion = (index, field, value) => {
    const updated = [...extractedQuestions]
    updated[index][field] = value
    setExtractedQuestions(updated)
  }

  const handleDeleteExtractedQuestion = (index) => setExtractedQuestions(extractedQuestions.filter((_, i) => i !== index))

  const handleSaveAllExtractedQuestions = async () => {
    // Skip topic validation if topic was pre-selected
    if (!pdfExtractTopic) {
      const questionsWithoutTopic = extractedQuestions.filter(q => !q.topic)
      if (questionsWithoutTopic.length > 0) { alert('Please assign a topic to all questions before saving.'); return }
    }
    try {
      const questionsToSave = extractedQuestions.map(q => ({
        question: q.question,
        topic: q.topic || pdfExtractTopic,
        option_a: q.option_a || '', option_b: q.option_b || '', option_c: q.option_c || '', option_d: q.option_d || '',
        correct_answer: q.correct_answer || '', difficulty: q.difficulty, has_options: q.has_options !== false, is_ai_generated: true
      }))
      const { error } = await supabase.from('questions').insert(questionsToSave)
      if (error) throw error
      alert(`${extractedQuestions.length} questions saved to question bank! ✅`)
      setExtractedQuestions([]); setPdfFiles([]); setPdfExtractModule(''); setPdfExtractTopic(''); fetchQuestions()
    } catch (error) {
      alert('Failed to save questions.')
    }
  }

  const fetchPapers = async () => {
    setLoadingPapers(true)
    try {
      const { data, error } = await supabase.from('question_papers').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setPapers(data || [])
    } catch (error) {
      setPapers([])
    } finally {
      setLoadingPapers(false)
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const handlePaperFileChange = (e) => {
    const files = Array.from(e.target.files)
    const pdfFilesArr = files.filter(file => file.type === 'application/pdf')
    if (pdfFilesArr.length === 0) { alert('Please upload PDF files only'); return }
    if (pdfFilesArr.length !== files.length) alert(`${files.length - pdfFilesArr.length} non-PDF files were skipped`)
    const newFiles = pdfFilesArr.map(file => ({ id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, file, status: 'pending' }))
    const newPreviewUrls = {}
    newFiles.forEach(({ id, file }) => { newPreviewUrls[id] = URL.createObjectURL(file) })
    setPreviewUrls(prev => ({ ...prev, ...newPreviewUrls }))
    setPaperForm(prev => ({ ...prev, files: [...prev.files, ...newFiles] }))
    setUploadStatus(prev => [...prev, ...newFiles.map(({ id }) => ({ id, status: 'pending', error: null }))])
  }

  const handleRemoveFile = (fileId) => {
    if (previewUrls[fileId]) URL.revokeObjectURL(previewUrls[fileId])
    setPreviewUrls(prev => { const n = { ...prev }; delete n[fileId]; return n })
    setPaperForm(prev => ({ ...prev, files: prev.files.filter(f => f.id !== fileId) }))
    setUploadStatus(prev => prev.filter(s => s.id !== fileId))
  }

  const handlePreviewFile = (fileId) => { if (previewUrls[fileId]) window.open(previewUrls[fileId], '_blank') }

  const handleUploadPaper = async () => {
    if (!paperForm.moduleId || paperForm.files.length === 0) { alert('Please select a module and upload PDF files'); return }
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError || !authData?.user) { alert('You must be logged in to upload papers'); return }
    const uploaderEmail = authData.user.email
    const uploaderId = authData.user.id
    try {
      const { data: userData, error: userError } = await supabase.from('users').select('id, email, role, full_name').eq('id', uploaderId).single()
      if (userError || !userData) { alert('Your user record is not properly configured'); return }
      if (userData.role !== 'professor') { alert('Only professors can upload papers'); return }
    } catch (error) { alert('Failed to verify your user record'); return }
    setUploadingPaper(true)
    const results = []
    for (const fileObj of paperForm.files) {
      setUploadStatus(prev => prev.map(s => s.id === fileObj.id ? { ...s, status: 'uploading' } : s))
      try {
        const fileName = `${Date.now()}-${fileObj.file.name}`
        const { error: uploadError } = await supabase.storage.from('question-papers').upload(fileName, fileObj.file)
        if (uploadError) throw uploadError
        const { data: urlData } = supabase.storage.from('question-papers').getPublicUrl(fileName)
        const insertPayload = { module_id: parseInt(paperForm.moduleId), title: paperForm.title || null, description: paperForm.description || null, file_url: urlData.publicUrl, file_name: fileObj.file.name, is_released: false, uploaded_by: uploaderEmail }
        const { error: dbError } = await supabase.from('question_papers').insert([insertPayload])
        if (dbError) throw dbError
        setUploadStatus(prev => prev.map(s => s.id === fileObj.id ? { ...s, status: 'success' } : s))
        results.push({ file: fileObj.file.name, success: true })
        if (previewUrls[fileObj.id]) { URL.revokeObjectURL(previewUrls[fileObj.id]); setPreviewUrls(prev => { const n = { ...prev }; delete n[fileObj.id]; return n }) }
      } catch (error) {
        setUploadStatus(prev => prev.map(s => s.id === fileObj.id ? { ...s, status: 'failed', error: error.message } : s))
        results.push({ file: fileObj.file.name, success: false, error: error.message })
      }
    }
    const successful = results.filter(r => r.success)
    const failed = results.filter(r => !r.success)
    let message = `Upload complete:\n✅ ${successful.length} file(s) uploaded successfully\n`
    if (failed.length > 0) { message += `❌ ${failed.length} file(s) failed:\n`; failed.forEach(f => { message += `  - ${f.file}: ${f.error}\n` }) }
    alert(message)
    const successfulFileIds = successful.map(r => paperForm.files.find(f => f.file.name === r.file)?.id).filter(Boolean)
    setPaperForm(prev => ({ ...prev, files: prev.files.filter(f => !successfulFileIds.includes(f.id)) }))
    setUploadStatus(prev => prev.filter(s => !successfulFileIds.includes(s.id)))
    fetchPapers()
    setUploadingPaper(false)
  }

  const handleReleasePaper = async (paperId) => {
    try {
      const { error } = await supabase.from('question_papers').update({ is_released: true }).eq('id', paperId)
      if (error) throw error
      alert('Paper released successfully! ✅'); fetchPapers()
    } catch (error) { alert('Failed to release paper') }
  }

  const handleUnreleasePaper = async (paperId) => {
    try {
      const { error } = await supabase.from('question_papers').update({ is_released: false }).eq('id', paperId)
      if (error) throw error
      alert('Paper unreleased successfully!'); fetchPapers()
    } catch (error) { alert('Failed to unrelease paper') }
  }

  const handleDeletePaper = async (paperId, fileName) => {
    if (!confirm('Are you sure you want to delete this paper?')) return
    try {
      const { error: dbError } = await supabase.from('question_papers').delete().eq('id', paperId)
      if (dbError) throw dbError
      await supabase.storage.from('question-papers').remove([fileName])
      alert('Paper deleted successfully!'); fetchPapers()
    } catch (error) { alert('Failed to delete paper') }
  }

  // Previous Papers handlers
  const fetchPreviousPapers = async () => {
    setLoadingPreviousPapers(true)
    try {
      const { data, error } = await supabase.from('previous_papers').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setPreviousPapers(data || [])
    } catch (error) {
      console.error('Error fetching previous papers:', error)
      setPreviousPapers([])
    } finally {
      setLoadingPreviousPapers(false)
    }
  }

  // Flagged Answers handlers
  const fetchFlaggedAnswers = async () => {
    setLoadingFlaggedAnswers(true)
    try {
      const { data, error } = await supabase
        .from('topic_progress')
        .select(`
          *,
          users!topic_progress_student_id_fkey (full_name, email)
        `)
        .eq('flagged_for_review', true)
        .is('professor_override', null)
      if (error) throw error
      setFlaggedAnswers(data || [])
    } catch (error) {
      console.error('Error fetching flagged answers:', error)
      setFlaggedAnswers([])
    } finally {
      setLoadingFlaggedAnswers(false)
    }
  }

  const handleProfessorOverride = async (progressId, override) => {
    try {
      await supabase
        .from('topic_progress')
        .update({ 
          professor_override: override,
          score: override === 'CORRECT' ? 1 : 0,
          completed: override === 'CORRECT'
        })
        .eq('id', progressId)
      
      // Refresh the list
      fetchFlaggedAnswers()
    } catch (error) {
      console.error('Error applying override:', error)
    }
  }

  const handlePreviousPaperFileChange = (e) => {
    const files = Array.from(e.target.files)
    const validFiles = files.filter(file => file.type === 'application/pdf')
    if (validFiles.length === 0) { alert('Please upload PDF files only'); return }
    if (files.length !== validFiles.length) alert('Some files were skipped. Only PDF files are allowed.')
    setPreviousPaperFiles(prev => [...prev, ...validFiles])
  }

  const handleRemovePreviousPaperFile = (index) => {
    setPreviousPaperFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleClearPreviousPaperFiles = () => {
    setPreviousPaperFiles([])
  }

  const handleSavePreviousPapers = async () => {
    if (previousPaperFiles.length === 0) { alert('Please select PDF files first'); return }
    setUploadingPreviousPaper(true)
    try {
      for (const file of previousPaperFiles) {
        const fileName = `${Date.now()}-${file.name}`
        const { error: uploadError } = await supabase.storage.from('previous-papers').upload(fileName, file)
        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage.from('previous-papers').getPublicUrl(fileName)
        
        const { error: dbError } = await supabase.from('previous_papers').insert({
          file_name: file.name,
          file_url: publicUrl,
          released: false
        })
        if (dbError) throw dbError
      }
      alert(`${previousPaperFiles.length} papers uploaded successfully! ✅`)
      setPreviousPaperFiles([])
      fetchPreviousPapers()
    } catch (error) {
      console.error('Error uploading previous papers:', error)
      alert('Failed to upload papers')
    } finally {
      setUploadingPreviousPaper(false)
    }
  }

  const handleReleasePreviousPaper = async (paperId) => {
    try {
      const { error } = await supabase.from('previous_papers').update({ released: true }).eq('id', paperId)
      if (error) throw error
      alert('Paper released successfully! ✅')
      fetchPreviousPapers()
    } catch (error) {
      console.error('Error releasing paper:', error)
      alert('Failed to release paper')
    }
  }

  const handleUnreleasePreviousPaper = async (paperId) => {
    try {
      const { error } = await supabase.from('previous_papers').update({ released: false }).eq('id', paperId)
      if (error) throw error
      alert('Paper unreleased successfully!')
      fetchPreviousPapers()
    } catch (error) {
      console.error('Error unreleasing paper:', error)
      alert('Failed to unrelease paper')
    }
  }

  const handleDeletePreviousPaper = async (paperId, fileName) => {
    if (!confirm('Are you sure you want to delete this paper?')) return
    try {
      const { error: dbError } = await supabase.from('previous_papers').delete().eq('id', paperId)
      if (dbError) throw dbError
      
      const storageFileName = previousPapers.find(p => p.id === paperId)?.file_url?.split('/').pop()
      if (storageFileName) {
        await supabase.storage.from('previous-papers').remove([storageFileName])
      }
      
      alert('Paper deleted successfully!')
      fetchPreviousPapers()
    } catch (error) {
      console.error('Error deleting paper:', error)
      alert('Failed to delete paper')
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

  const scrollToAlertsSection = () => {
    const element = document.getElementById('students-needing-attention')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

  // ────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen w-full bg-[#F0F4F8] p-6">

      {/* ── TOP NAVBAR ─────────────────────────────────────────────────────── */}
      <nav className="bg-white rounded-2xl px-6 py-[14px] mb-6 shadow-sm">
        <div className="flex items-center justify-between">

          {/* Left: Logo */}
          <h1 className="text-xl font-medium text-[#4CAF50] tracking-tight select-none">
            LearnQuest
          </h1>

          {/* Center: Nav Items */}
          <div className="hidden md:flex items-center gap-7">
            {[
              { label: 'Dashboard',       tab: 'dashboard' },
              { label: 'Content Upload', tab: 'upload' },
              { label: 'Question Bank',  tab: 'questions' },
              { label: 'Previous Papers', tab: 'previous_papers' },
              { label: 'Flagged Answers', tab: 'flagged_answers' },
            ].map(({ label, tab }) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`text-sm font-medium transition-colors pb-0.5 ${
                  activeTab === tab
                    ? 'text-[#2D2D2D] border-b-2 border-[#2D2D2D]'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Right: Bell + Avatar */}
          <div className="flex items-center gap-3 relative">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationDropdownOpen(!notificationDropdownOpen)}
                className="relative p-2 hover:bg-gray-50 rounded-xl transition-colors"
                type="button"
              >
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {nudges.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white">
                    {nudges.length}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {notificationDropdownOpen && (
                <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
                  <div className="p-4 border-b border-gray-100">
                    <h4 className="text-sm font-semibold text-gray-800">Recent Nudges</h4>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {nudges.length === 0 ? (
                      <p className="p-4 text-sm text-gray-500 text-center">No nudges sent yet</p>
                    ) : (
                      nudges.map(nudge => (
                        <div key={nudge.id} className="p-4 border-b border-gray-50 last:border-0">
                          <p className="text-sm text-gray-800">{nudge.message}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            To: {nudge.students?.full_name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(nudge.created_at).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="w-9 h-9 rounded-full bg-[#4CAF50] flex items-center justify-center text-white text-sm font-bold shadow hover:opacity-90 transition-opacity overflow-hidden"
                type="button"
              >
                {currentUser?.avatar_url ? (
                  <img src={currentUser.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  getInitials(currentUser?.full_name)
                )}
              </button>

              {/* Profile Dropdown */}
              {profileDropdownOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
                  <div className="p-4 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-800">{currentUser?.full_name}</p>
                    <p className="text-xs text-gray-500">{currentUser?.email}</p>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setAvatarModalOpen(true)
                        setProfileDropdownOpen(false)
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      type="button"
                    >
                      Change Photo
                    </button>
                    <button
                      onClick={() => {
                        setEditProfileName(currentUser?.full_name || '')
                        setEditProfileModalOpen(true)
                        setProfileDropdownOpen(false)
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      type="button"
                    >
                      Edit Profile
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

      {/* ── CONTENT ROUTER ─────────────────────────────────────────────────── */}
      {activeTab === 'dashboard' && (
        <div>
          {/* ── HEADER ROW ─────────────────────────────────────────────────── */}
          <div className="flex items-center justify-between mb-6">

            {/* Left: Title + Course pill + Avatars */}
            <div className="flex items-center gap-4 flex-wrap">
              <h2 className="text-[26px] font-medium text-[#2D2D2D]">Dashboard</h2>

              {/* Course selector pill */}
              <button
                type="button"
                className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm hover:shadow transition-shadow"
              >
                <span className="text-sm text-gray-700 font-medium">Python Programming</span>
                <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Overlapping student avatars */}
              {students.length > 0 && (
                <div className="flex items-center">
                  {students.slice(0, 5).map((student, index) => (
                    <div
                      key={student.id}
                      title={student.full_name}
                      className="w-8 h-8 rounded-full bg-[#4CAF50] flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                      style={{ marginLeft: index > 0 ? '-8px' : '0', zIndex: 5 - index }}
                    >
                      {getInitials(student.full_name)}
                    </div>
                  ))}
                  {students.length > 5 && (
                    <div
                      className="ml-2 bg-gray-100 text-gray-600 text-xs font-semibold px-2 py-0.5 rounded-full border border-gray-200"
                      style={{ marginLeft: '-4px' }}
                    >
                      +{students.length - 5}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Alerts pill */}
            <button
              type="button"
              onClick={scrollToAlertsSection}
              className="flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm hover:shadow transition-shadow cursor-pointer"
            >
              <svg className="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <span className="text-sm text-gray-700 font-medium">Alerts</span>
              <span className="bg-[#F5C842] text-white text-xs font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                {alertStudents.length}
              </span>
            </button>

          </div>

          {/* ── STATS GRID ─────────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px] mb-6">

            {/* Card 1 – Overall Class Score (white) */}
            <div className="bg-white rounded-2xl p-[18px] shadow-sm">
              <p className="text-sm text-gray-500 font-medium">Overall Class Score</p>
              <p className="text-[30px] font-bold text-[#2D2D2D] mt-1 leading-none">
                {loadingStudents ? '—' : `${classStats.avgScore}%`}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Grade average {loadingStudents ? '—' : `${classStats.gradeAvg}%`}
              </p>
            </div>

            {/* Card 2 – On Track (green) */}
            <div className="bg-[#7ED321] rounded-2xl p-[18px] text-white relative shadow-sm overflow-hidden">
              <p className="text-[30px] font-bold leading-none">
                {loadingStudents ? '—' : classStats.onTrack}
              </p>
              <p className="text-sm mt-1 opacity-90 font-medium">On Track</p>
              <p className="text-xs mt-1 opacity-75">
                {loadingStudents ? '' : `${classStats.onTrackPct}% of class · avg ${classStats.onTrackAvg}%`}
              </p>
              <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-white text-base font-bold">
                ✓
              </div>
            </div>

            {/* Card 3 – Working Towards (yellow) */}
            <div className="bg-[#F5C842] rounded-2xl p-[18px] text-white relative shadow-sm overflow-hidden">
              <p className="text-[30px] font-bold leading-none">
                {loadingStudents ? '—' : classStats.workingTowards}
              </p>
              <p className="text-sm mt-1 opacity-90 font-medium">Working Towards</p>
              <p className="text-xs mt-1 opacity-75">
                {loadingStudents ? '' : `${classStats.workingPct}% of class · avg ${classStats.workingAvg}%`}
              </p>
              <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-white text-base font-bold">
                ~
              </div>
            </div>

            {/* Card 4 – Needs Attention (red) */}
            <div className="bg-[#F5745C] rounded-2xl p-[18px] text-white relative shadow-sm overflow-hidden">
              <p className="text-[30px] font-bold leading-none">
                {loadingStudents ? '—' : classStats.needsAttention}
              </p>
              <p className="text-sm mt-1 opacity-90 font-medium">Needs Attention</p>
              <p className="text-xs mt-1 opacity-75">
                {loadingStudents ? '' : `${classStats.needsPct}% of class · avg ${classStats.needsAvg}%`}
              </p>
              <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/25 flex items-center justify-center text-white text-base font-bold">
                !
              </div>
            </div>

          </div>

          {/* ── STUDENTS TABLE ─────────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[17px] font-medium text-[#2D2D2D]">Students Proficiency</h3>
              {nudgeSuccess && (
                <span className="text-sm text-green-600 font-medium">{nudgeSuccess}</span>
              )}
            </div>

            {loadingStudents ? (
              <div className="py-12 text-center text-gray-400 text-sm">Loading students…</div>
            ) : students.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-sm">No students found</div>
            ) : (
              <div className="overflow-x-auto">
                {/* Table Header */}
                <div className="grid gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 px-3"
                  style={{ gridTemplateColumns: '2fr 1fr 2fr 1fr 1fr 1fr' }}>
                  <div>Full Name</div>
                  <div>Modules</div>
                  <div>Average Score</div>
                  <div className="text-center">⚠ Attention</div>
                  <div className="text-center">~ Working</div>
                  <div className="text-center">✓ Mastered</div>
                </div>

                {/* Table Rows */}
                <div className="space-y-2">
                  {students.map((student) => {
                    const s = student.avgScore
                    const rowColor = s < 40 ? 'bg-red-50' : s < 70 ? 'bg-yellow-50' : 'bg-green-50'
                    const barColor = s < 40 ? 'bg-red-400' : s < 70 ? 'bg-yellow-400' : 'bg-green-500'

                    return (
                      <div
                        key={student.id}
                        onClick={() => navigate('/student-analytics', { state: { student } })}
                        className={`grid gap-2 items-center px-3 py-2.5 rounded-xl ${rowColor} cursor-pointer transition-opacity hover:opacity-95`}
                        style={{ gridTemplateColumns: '2fr 1fr 2fr 1fr 1fr 1fr' }}
                      >
                        {/* Name */}
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#4CAF50] flex-shrink-0 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                            {getInitials(student.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#2D2D2D] text-sm truncate">{student.full_name || 'Student'}</p>
                            <p className="text-xs text-gray-400 truncate">{student.email}</p>
                          </div>
                        </div>

                        {/* Modules Completed */}
                        <div className="text-sm font-medium text-gray-600">
                          {student.modulesCompleted}/3
                        </div>

                        {/* Average Score */}
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 bg-white rounded-full h-2 shadow-inner overflow-hidden min-w-[60px]">
                            <div
                              className={`h-2 rounded-full transition-all ${barColor}`}
                              style={{ width: `${s}%` }}
                            />
                          </div>
                          <span className="text-sm font-semibold text-gray-700 w-9 text-right">{s}%</span>
                        </div>

                        {/* Needing Attention badge */}
                        <div className="flex justify-center">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ${
                            student.needingAttention > 0 ? 'bg-red-400' : 'bg-gray-200 text-gray-400'
                          }`}>
                            {student.needingAttention}
                          </div>
                        </div>

                        {/* Working Towards badge */}
                        <div className="flex justify-center">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ${
                            student.workingTowards > 0 ? 'bg-yellow-400' : 'bg-gray-200 text-gray-400'
                          }`}>
                            {student.workingTowards}
                          </div>
                        </div>

                        {/* Mastered badge */}
                        <div className="flex justify-center">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ${
                            student.mastered > 0 ? 'bg-green-500' : 'bg-gray-200 text-gray-400'
                          }`}>
                            {student.mastered}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Nudge Popup */}
            {nudgePopup.show && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-2">
                    Send Nudge to {nudgePopup.studentName}
                  </h3>
                  {nudgeError && <p className="text-red-500 text-sm mb-2">{nudgeError}</p>}
                  <textarea
                    value={nudgeMessage}
                    onChange={(e) => setNudgeMessage(e.target.value)}
                    placeholder="Type your message to the student..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] resize-none"
                    rows={4}
                  />
                  <div className="flex gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => { setNudgePopup({ show: false, studentId: null, studentName: '' }); setNudgeMessage('') }}
                      className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSendNudge}
                      className="flex-1 px-4 py-2.5 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] transition-colors"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* At-Risk Alerts Section */}
            {alertStudents.length > 0 && (
              <div id="students-needing-attention" className="mt-6 pt-5 border-t border-gray-100">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Students Needing Attention</h4>
                <div className="space-y-2">
                  {alertStudents.map(student => (
                    <div
                      key={student.id}
                      className={`flex items-center justify-between gap-4 p-3 rounded-xl border ${
                        student.status === 'Critical' ? 'bg-red-50 border-red-100' : 'bg-amber-50 border-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#4CAF50] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {getInitials(student.full_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{student.full_name}</p>
                          <p className="text-xs text-gray-500">
                            Avg: {student.avgScore}% · Last active: {student.lastActive}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setNudgePopup({ show: true, studentId: student.id, studentName: student.full_name }); setNudgeError(''); setNudgeSuccess('') }}
                        className="shrink-0 px-3 py-1.5 bg-[#185FA5] text-white text-xs font-semibold rounded-lg hover:bg-[#144a85] transition-colors"
                      >
                        Send Nudge
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── QUESTION BANK TAB ──────────────────────────────────────────────── */}
      {activeTab === 'questions' && (
        <div className="space-y-5">
          {/* Mode Toggle */}
          <div className="bg-white rounded-2xl p-4 shadow-sm flex flex-wrap gap-3">
            {[
              { id: 'manual', label: 'Manual Entry' },
              { id: 'ai', label: 'AI Generate' },
              { id: 'upload', label: 'PDF Extract' },
            ].map(mode => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setQuestionBankMode(mode.id)}
                className={`px-4 py-2 text-sm font-medium rounded-xl transition-colors ${
                  questionBankMode === mode.id
                    ? 'bg-[#4CAF50] text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Manual Entry */}
          {questionBankMode === 'manual' && (
            <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-gray-800">Add Question Manually</h3>
              
              {/* Module & Topic selectors for Manual Entry */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Module</label>
                  <select
                    value={selectedModule}
                    onChange={(e) => { setSelectedModule(e.target.value); setSelectedTopic('') }}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                  >
                    <option value="">Select a module</option>
                    {MODULES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Topic</label>
                  <select
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    disabled={!selectedModule}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] disabled:bg-gray-100 disabled:cursor-not-allowed text-sm"
                  >
                    <option value="">Select a topic</option>
                    {availableTopics.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question Type</label>
                <select
                  value={questionForm.questionType}
                  onChange={(e) => setQuestionForm(f => ({ ...f, questionType: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                >
                  <option value="mcq">Multiple Choice</option>
                  <option value="fill_blank">Fill in the Blank</option>
                  <option value="rearrange">Rearrange</option>
                  <option value="find_error">Find the Error</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
                <textarea
                  value={questionForm.question}
                  onChange={(e) => setQuestionForm(f => ({ ...f, question: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] resize-none text-sm"
                  placeholder="Enter the question..."
                />
              </div>
              {questionForm.questionType === 'mcq' && (
                <div className="grid grid-cols-2 gap-3">
                  {['A', 'B', 'C', 'D'].map(opt => (
                    <div key={opt}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Option {opt}</label>
                      <input
                        type="text"
                        value={questionForm[`option${opt}`]}
                        onChange={(e) => setQuestionForm(f => ({ ...f, [`option${opt}`]: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer</label>
                    <select
                      value={questionForm.correctAnswer}
                      onChange={(e) => setQuestionForm(f => ({ ...f, correctAnswer: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                    >
                      <option value="">Select</option>
                      {['A', 'B', 'C', 'D'].map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                    <select
                      value={questionForm.difficulty}
                      onChange={(e) => setQuestionForm(f => ({ ...f, difficulty: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              )}
              {questionForm.questionType === 'fill_blank' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correct Answer</label>
                  <input
                    type="text"
                    value={questionForm.correctAnswer}
                    onChange={(e) => setQuestionForm(f => ({ ...f, correctAnswer: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                  />
                </div>
              )}
              {questionForm.questionType === 'rearrange' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Items (comma separated)</label>
                    <input
                      type="text"
                      value={questionForm.items}
                      onChange={(e) => setQuestionForm(f => ({ ...f, items: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Correct Order</label>
                    <input
                      type="text"
                      value={questionForm.correctOrder}
                      onChange={(e) => setQuestionForm(f => ({ ...f, correctOrder: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                    />
                  </div>
                </>
              )}
              {questionForm.questionType === 'find_error' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code with Bug</label>
                    <textarea
                      value={questionForm.codeWithBug}
                      onChange={(e) => setQuestionForm(f => ({ ...f, codeWithBug: e.target.value }))}
                      rows={4}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] resize-none text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Correct Fix</label>
                    <input
                      type="text"
                      value={questionForm.correctFix}
                      onChange={(e) => setQuestionForm(f => ({ ...f, correctFix: e.target.value }))}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                    />
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={handleSaveQuestion}
                disabled={!selectedModule || !selectedTopic}
                className="w-full py-2.5 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Save Question
              </button>

              {/* Saved Questions */}
              {selectedTopic && (
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">
                    Saved Questions {loadingQuestions ? '' : `(${savedQuestions.length})`}
                  </h4>
                  {loadingQuestions ? (
                    <p className="text-gray-400 text-sm">Loading…</p>
                  ) : savedQuestions.length === 0 ? (
                    <p className="text-gray-400 text-sm">No questions yet for this topic.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {savedQuestions.map((q, i) => (
                        <div key={q.id} className="p-3 bg-gray-50 rounded-xl text-sm">
                          <span className="font-medium text-gray-600 mr-2">{i + 1}.</span>
                          <span className="text-gray-800">{q.question}</span>
                          <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${q.difficulty === 'high' ? 'bg-red-100 text-red-600' : q.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                            {q.difficulty}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* AI Generate */}
          {questionBankMode === 'ai' && (
            <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-gray-800">AI Question Generation</h3>
              
              {/* Module & Topic selectors for AI Generate */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Module</label>
                  <select
                    value={selectedModule}
                    onChange={(e) => { setSelectedModule(e.target.value); setSelectedTopic('') }}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                  >
                    <option value="">Select a module</option>
                    {MODULES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Topic</label>
                  <select
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    disabled={!selectedModule}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] disabled:bg-gray-100 disabled:cursor-not-allowed text-sm"
                  >
                    <option value="">Select a topic</option>
                    {availableTopics.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <p className="text-sm text-gray-500">Generate 12 questions automatically (4 low, 4 medium, 4 high difficulty).</p>
              <button
                type="button"
                onClick={handleGenerateAIQuestions}
                disabled={!selectedModule || !selectedTopic || isGenerating}
                className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Generating…
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Generate AI Questions
                  </>
                )}
              </button>

              {/* AI Generated Questions Review */}
              {aiGeneratedQuestions.length > 0 && (
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-sm font-semibold text-gray-700">
                      Generated Questions ({aiGeneratedQuestions.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => setAiGeneratedQuestions([])}
                      className="text-xs text-red-500 hover:text-red-700 font-medium"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {aiGeneratedQuestions.map((q, i) => (
                      <div key={i} className="p-4 bg-gray-50 rounded-xl space-y-3">
                        <div className="flex items-center gap-2">
                          <label className="block text-xs font-medium text-gray-600 mb-1">Question {i + 1}</label>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            q.difficulty?.toLowerCase() === 'high' ? 'bg-red-100 text-red-600' : 
                            q.difficulty?.toLowerCase() === 'medium' ? 'bg-yellow-100 text-yellow-700' : 
                            'bg-green-100 text-green-700'
                          }`}>
                            {q.difficulty?.toLowerCase() || 'low'}
                          </span>
                        </div>
                        <div>
                          <textarea
                            value={q.question}
                            onChange={(e) => handleUpdateAIQuestion(i, 'question', e.target.value)}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#4CAF50] resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Option A</label>
                            <input
                              type="text"
                              value={q.option_a}
                              onChange={(e) => handleUpdateAIQuestion(i, 'option_a', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Option B</label>
                            <input
                              type="text"
                              value={q.option_b}
                              onChange={(e) => handleUpdateAIQuestion(i, 'option_b', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Option C</label>
                            <input
                              type="text"
                              value={q.option_c}
                              onChange={(e) => handleUpdateAIQuestion(i, 'option_c', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Option D</label>
                            <input
                              type="text"
                              value={q.option_d}
                              onChange={(e) => handleUpdateAIQuestion(i, 'option_d', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Correct Answer</label>
                            <select
                              value={q.correct_answer}
                              onChange={(e) => handleUpdateAIQuestion(i, 'correct_answer', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            >
                              <option value="">Select</option>
                              <option value="A">A</option>
                              <option value="B">B</option>
                              <option value="C">C</option>
                              <option value="D">D</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Difficulty</label>
                            <select
                              value={q.difficulty?.toLowerCase() || 'low'}
                              onChange={(e) => handleUpdateAIQuestion(i, 'difficulty', e.target.value)}
                              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteAIQuestion(i)}
                            className="text-xs text-red-500 hover:text-red-700 font-medium"
                          >
                            Delete Question
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveAllAIQuestions}
                    disabled={aiGeneratedQuestions.length === 0}
                    className="w-full mt-4 py-3 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Save All Questions to Bank
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PDF Extract */}
          {questionBankMode === 'upload' && (
            <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-gray-800">Extract Questions from PDF</h3>
              
              {/* Module and Topic Selectors */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Module (Optional)</label>
                  <select
                    value={pdfExtractModule}
                    onChange={(e) => {
                      setPdfExtractModule(e.target.value)
                      setPdfExtractTopic('')
                    }}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
                  >
                    <option value="">Not selected</option>
                    {MODULES.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Topic (Optional)</label>
                  <select
                    value={pdfExtractTopic}
                    onChange={(e) => setPdfExtractTopic(e.target.value)}
                    disabled={!pdfExtractModule}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">Not selected</option>
                    {pdfExtractModule && MODULES.find(m => m.id === parseInt(pdfExtractModule))?.topics.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-[#4CAF50] transition-colors">
                <input type="file" id="pdfFiles" multiple accept=".pdf" onChange={handlePdfUpload} className="hidden" />
                <label htmlFor="pdfFiles" className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-semibold rounded-xl hover:bg-[#144a85] transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Upload PDFs
                </label>
                <p className="text-xs text-gray-400 mt-2">PDF files only</p>
              </div>
              {pdfFiles.length > 0 && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{pdfFiles.length} PDF(s)</span>
                    <button onClick={handleClearPdfFiles} className="text-xs text-red-500 hover:text-red-700">Clear All</button>
                  </div>
                  {pdfFiles.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl mb-1 text-sm">
                      <span>📄</span>
                      <span className="flex-1 truncate text-gray-700">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const url = URL.createObjectURL(f)
                          window.open(url, '_blank')
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1"
                      >
                        View
                      </button>
                      <button onClick={() => handleRemovePdfFile(i)} className="text-gray-400 hover:text-red-500">✕</button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleExtractQuestions}
                    disabled={isExtracting}
                    className="w-full mt-2 py-2.5 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isExtracting ? 'Extracting…' : 'Extract Questions'}
                  </button>
                </div>
              )}
              {extractedQuestions.length > 0 && (
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">{extractedQuestions.length} Extracted Questions</h4>
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {extractedQuestions.map((q, i) => (
                      <div key={i} className="p-3 bg-gray-50 rounded-xl space-y-2">
                        <p className="text-sm text-gray-800">{i + 1}. {q.question}</p>
                        {pdfExtractTopic ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">Topic: {pdfExtractTopic}</span>
                            <button onClick={() => handleDeleteExtractedQuestion(i)} className="text-red-400 hover:text-red-600 text-xs px-2">Remove</button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <select
                              value={q.topic}
                              onChange={(e) => handleUpdateExtractedQuestion(i, 'topic', e.target.value)}
                              className="flex-1 px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#4CAF50]"
                            >
                              <option value="">Assign topic…</option>
                              {MODULES.flatMap(m => m.topics).map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <button onClick={() => handleDeleteExtractedQuestion(i)} className="text-red-400 hover:text-red-600 text-xs px-2">Remove</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveAllExtractedQuestions}
                    disabled={!selectedModule && !pdfExtractTopic}
                    className="w-full mt-3 py-2.5 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Save All to Question Bank
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── CONTENT UPLOAD TAB ──────────────────────────────────────────────── */}
      {activeTab === 'upload' && (
        <div className="bg-white rounded-2xl p-5 shadow-sm space-y-5">
          <h2 className="text-lg font-semibold text-gray-800">Upload Content</h2>

          {/* Module Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Module</label>
            <select
              value={selectedModule}
              onChange={(e) => { setSelectedModule(e.target.value); setSelectedTopic('') }}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] text-sm"
            >
              <option value="">Select a module</option>
              {MODULES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>

          {/* Topic Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Topic</label>
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              disabled={!selectedModule}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4CAF50] disabled:bg-gray-100 disabled:cursor-not-allowed text-sm"
            >
              <option value="">Select a topic</option>
              {availableTopics.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Files</label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-[#4CAF50] transition-colors">
              <input
                type="file"
                id="contentFiles"
                multiple
                accept=".pdf,.doc,.docx,.jpg,.png,.jpeg"
                onChange={handleTopicFileChange}
                className="hidden"
              />
              <label
                htmlFor="contentFiles"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-semibold rounded-xl hover:bg-[#144a85] transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload Files
              </label>
              <p className="text-xs text-gray-400 mt-2">Accepts: PDF, DOC, DOCX, JPG, PNG, JPEG</p>
            </div>
          </div>

          {/* Selected Files List */}
          {topicFiles.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">{topicFiles.length} file(s) selected</span>
                <button
                  type="button"
                  onClick={handleClearTopicFiles}
                  className="text-xs text-red-500 hover:text-red-700 font-medium"
                >
                  Clear All
                </button>
              </div>
              <div className="space-y-2">
                {topicFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200"
                  >
                    <span className="text-lg">{getFileIcon(file)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{file.name}</p>
                      <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const url = URL.createObjectURL(file)
                        window.open(url, '_blank')
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTopicFile(index)}
                      className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Save Button */}
          <button
            type="button"
            onClick={handleSaveContent}
            disabled={!selectedModule || !selectedTopic || topicFiles.length === 0}
            className="w-full py-3 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            Save Content
          </button>

          {contentSaved && (
            <div className="text-center text-sm text-green-600 font-medium">
              Content saved successfully! ✅
            </div>
          )}
        </div>
      )}

      {/* ── PREVIOUS PAPERS TAB ─────────────────────────────────────────────────── */}
      {activeTab === 'previous_papers' && (
        <div className="space-y-5">
          {/* Upload Section */}
          <div className="bg-white rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-base font-semibold text-gray-800">Upload Previous Papers</h3>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-[#4CAF50] transition-colors">
              <input
                type="file"
                id="previousPaperFiles"
                multiple
                accept=".pdf"
                onChange={handlePreviousPaperFileChange}
                className="hidden"
              />
              <label
                htmlFor="previousPaperFiles"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-semibold rounded-xl hover:bg-[#144a85] transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Upload PDFs
              </label>
              <p className="text-xs text-gray-400 mt-2">PDF files only</p>
            </div>

            {/* Selected Files List */}
            {previousPaperFiles.length > 0 && (
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">{previousPaperFiles.length} file(s) selected</span>
                  <button
                    type="button"
                    onClick={handleClearPreviousPaperFiles}
                    className="text-xs text-red-500 hover:text-red-700 font-medium"
                  >
                    Clear All
                  </button>
                </div>
                <div className="space-y-2">
                  {previousPaperFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-200"
                    >
                      <span className="text-lg">📄</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const url = URL.createObjectURL(file)
                          window.open(url, '_blank')
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium px-2 py-1"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePreviousPaperFile(index)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSavePreviousPapers}
                  disabled={uploadingPreviousPaper || previousPaperFiles.length === 0}
                  className="w-full mt-4 py-3 bg-[#4CAF50] text-white font-semibold rounded-xl hover:bg-[#43a047] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {uploadingPreviousPaper ? 'Uploading…' : 'Save Papers'}
                </button>
              </div>
            )}
          </div>

          {/* Uploaded Papers List */}
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="text-base font-semibold text-gray-800 mb-4">Uploaded Papers</h3>
            {loadingPreviousPapers ? (
              <p className="text-gray-400 text-sm">Loading…</p>
            ) : previousPapers.length === 0 ? (
              <p className="text-gray-400 text-sm">No papers uploaded yet.</p>
            ) : (
              <div className="space-y-3">
                {previousPapers.map(paper => (
                  <div key={paper.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                    <span className="text-xl">📄</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{paper.file_name}</p>
                      <p className="text-xs text-gray-400">{new Date(paper.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      paper.released ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {paper.released ? 'Released' : 'Not Released'}
                    </span>
                    <div className="flex gap-1">
                      <a href={paper.file_url} target="_blank" rel="noreferrer" className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">View</a>
                      {paper.released ? (
                        <button onClick={() => handleUnreleasePreviousPaper(paper.id)} className="text-xs px-2 py-1 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100">Unrelease</button>
                      ) : (
                        <button onClick={() => handleReleasePreviousPaper(paper.id)} className="text-xs px-2 py-1 bg-green-50 text-green-600 rounded-lg hover:bg-green-100">Release</button>
                      )}
                      <button onClick={() => handleDeletePreviousPaper(paper.id, paper.file_name)} className="text-xs px-2 py-1 bg-red-50 text-red-500 rounded-lg hover:bg-red-100">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── FLAGGED ANSWERS TAB ─────────────────────────────────────────────────── */}
      {activeTab === 'flagged_answers' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Flagged Answers for Review</h3>
            <p className="text-sm text-gray-600 mb-4">
              Students have flagged these AI-evaluated answers for manual review. Review and override the AI verdict if needed.
            </p>
            
            {loadingFlaggedAnswers ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#4CAF50]"></div>
                <span className="ml-3 text-sm text-gray-600">Loading flagged answers...</span>
              </div>
            ) : flaggedAnswers.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-400 text-sm">No flagged answers to review.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {flaggedAnswers.map((answer) => (
                  <div key={answer.id} className="border border-gray-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold text-gray-800">{answer.users?.full_name || 'Unknown Student'}</span>
                          <span className="text-xs text-gray-400">({answer.users?.email})</span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">Topic: {answer.topic_name}</p>
                        <div className="bg-gray-50 rounded-lg p-3 mb-2">
                          <p className="text-xs font-semibold text-gray-700 mb-1">Question:</p>
                          <p className="text-sm text-gray-800">{answer.question_id}</p>
                        </div>
                        <div className="bg-gray-900 rounded-lg p-3 mb-2">
                          <p className="text-xs font-semibold text-green-400 mb-1">Student's Answer:</p>
                          <pre className="text-sm text-green-400 whitespace-pre-wrap">{answer.student_answer}</pre>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            answer.ai_verdict === 'CORRECT' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                            AI Verdict: {answer.ai_verdict}
                          </span>
                          {answer.ai_feedback && (
                            <span className="text-gray-600 text-xs">Feedback: {answer.ai_feedback}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => handleProfessorOverride(answer.id, 'CORRECT')}
                        className="flex-1 py-2 bg-green-50 text-green-700 text-sm font-semibold rounded-lg hover:bg-green-100 transition-colors"
                      >
                        Override: Mark Correct
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProfessorOverride(answer.id, 'INCORRECT')}
                        className="flex-1 py-2 bg-red-50 text-red-700 text-sm font-semibold rounded-lg hover:bg-red-100 transition-colors"
                      >
                        Confirm: AI was right
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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

    </div>
  )
}

export default ProfessorDashboard
