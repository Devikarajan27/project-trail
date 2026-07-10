# LearnQuest - Architecture & Workflow Documentation

## Overview
LearnQuest is a gamified Python learning platform that combines interactive games, AI-powered tutoring, and progress tracking to help students master programming concepts through engaging gameplay.

## Technology Stack

### Frontend
- **Framework**: React with Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router
- **Icons**: Lucide React
- **PDF Processing**: pdf.js (for text extraction)

### Backend & Database
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime subscriptions

### AI/ML
- **AI Model**: Google Gemini 2.5 Flash
- **API**: Google Generative Language API
- **Usage**: 
  - AI Mentor chat responses
  - PDF question extraction
  - (Planned) Open-ended answer evaluation

## AI Implementation Details

### AI Model Used
**Google Gemini 2.5 Flash** - A fast, efficient generative AI model from Google

### AI Use Cases

#### 1. AI Mentor (MentorPage.jsx)
- **Purpose**: Answer student questions about Python concepts
- **Workflow**:
  1. Student types a question
  2. Question sent to Gemini API with specific prompt
  3. AI generates structured response (max 100 words)
  4. Response displayed in chat interface
- **Prompt Engineering**: Uses specific instructions for concise, beginner-friendly explanations

#### 2. PDF Question Extraction (ProfessorDashboard.jsx)
- **Purpose**: Extract quiz questions from uploaded PDFs
- **Workflow**:
  1. Professor uploads PDF files
  2. pdf.js extracts raw text from PDFs
  3. Extracted text sent to Gemini API with structured prompt
  4. AI parses questions and returns JSON array with:
     - question text
     - options (a, b, c, d)
     - correct answer
     - difficulty level
     - has_options flag
  5. Professor reviews and saves to database
- **No Vector Database**: Direct text-to-JSON conversion using prompt engineering

#### 3. Open-Ended Answer Evaluation (Planned - PracticeMode.jsx)
- **Purpose**: Evaluate student's text answers for open-ended questions
- **Status**: Infrastructure in place, not fully implemented
- **Workflow**:
  1. Student submits text answer
  2. Answer sent to Gemini API with evaluation prompt
  3. AI returns verdict (correct/incorrect) and feedback
  4. Results saved to database with flag for professor review

### AI Limitations & Considerations
- **Rate Limits**: Free tier has 15 RPM, 1,500 RPD limits
- **Cost**: Pay-per-use for production deployment
- **Security**: API key stored in environment variables (frontend exposure risk)
- **No Vector Database**: Uses direct prompt engineering, not RAG or embeddings

## Database Architecture (Supabase/PostgreSQL)

### Tables

#### 1. `users`
- Stores user accounts and profiles
- Fields: id, email, password, role (student/professor), class_code, course_completed
- Used for authentication and progress tracking

#### 2. `questions`
- Stores all quiz/exam questions
- Fields: id, question, topic, option_a, option_b, option_c, option_d, correct_answer, difficulty, has_options, is_ai_generated
- Supports multiple question types: MCQ, rearrange, fill-blank, find-error, open-ended

#### 3. `topic_progress`
- Tracks student progress per topic
- Fields: id, user_email, topic_slug, completed, score, ai_verdict, student_answer, needs_review
- Used for progress tracking and AI evaluation results

#### 4. `question_papers`
- Stores uploaded previous year question papers
- Fields: id, title, module, year, file_url, created_at
- Used for reference and PDF extraction source

#### 5. `nudges`
- Stores AI-generated nudges/reminders for students
- Fields: id, user_email, message, type, created_at
- Used for personalized learning recommendations

### No Vector Database
- Uses traditional relational SQL database
- No embeddings or semantic search
- All AI interactions are prompt-based, not retrieval-based

## Application Workflow

### Student Journey

#### 1. Registration/Login
- Student signs up with email/password
- Enters class code (provided by professor)
- Role assigned as 'student'

#### 2. Dashboard
- View overall progress and XP
- Access modules and topics
- See weak areas and recommendations
- Navigate to games, AI Mentor, scoreboard

#### 3. World Map
- Visual representation of learning modules
- Modules unlock progressively
- Boss battles at end of each module
- Course completion tracking

#### 4. Topic Learning
- Each topic has: description, key points, code examples
- "Play" button to start practice games
- Multiple game types per topic

#### 5. Practice Games
- **Fix the Flow**: Arrange code blocks in correct order
- **Predict Output**: Determine code execution result
- **Which Path**: Conditional statement logic
- **Name That Variable**: Variable naming conventions
- **Debug or Die**: Find and fix code errors
- **Type Sorting**: Categorize data types
- **Function Builder**: Construct function syntax
- **Loop Tracer**: Trace loop execution
- **Recursion Unravel**: Understand recursive functions
- **Build the Class**: OOP concepts
- **Error Hunter**: Exception handling
- **Real World Mission**: File I/O operations
- **Package Quest**: Python packages

#### 6. AI Mentor
- Ask questions about Python concepts
- Get AI-generated explanations
- Access topic-specific resources
- View weak areas with practice recommendations

#### 7. Scoreboard
- View class ranking
- Track XP and league status
- See personal best and weekly progress
- Spotlight achievements

### Professor Journey

#### 1. Registration/Login
- Professor signs up with email/password
- Role assigned as 'professor'
- Creates class code for students

#### 2. Dashboard
- View student statistics
- Monitor class progress
- Access content management tools

#### 3. Content Upload
- Create modules and topics
- Add descriptions and code examples
- Upload previous year question papers

#### 4. Question Bank Management
- **Manual Entry**: Create questions manually
- **AI Generation**: Generate questions using AI prompts
- **PDF Extraction**: Extract questions from uploaded PDFs using AI
- Assign topics and difficulty levels
- Review and edit extracted questions

#### 5. Student Monitoring
- View individual student progress
- Track topic completion rates
- Identify struggling students
- Review AI-flagged answers for manual override

## PDF Extraction Workflow (Detailed)

### Current Implementation
```
PDF Upload → pdf.js Text Extraction → Gemini API → JSON Parsing → Database Storage
```

### Step-by-Step Process

1. **PDF Upload**
   - Professor selects PDF files
   - Files validated (PDF format only)
   - Files stored in browser memory (not uploaded to server)

2. **Text Extraction**
   - Uses pdf.js library
   - Extracts raw text from PDF pages
   - Concatenates text from multiple PDFs
   - Shows character count for confirmation

3. **AI Processing**
   - Sends extracted text to Gemini API
   - Prompt: "Extract ONLY quiz/exam questions... Return JSON array"
   - AI filters out headers, instructions, course codes
   - AI structures data as JSON with question fields

4. **JSON Parsing**
   - Extracts JSON array from AI response
   - Validates structure
   - Maps to internal question format

5. **Review & Edit**
   - Professor reviews extracted questions
   - Can edit question text, options, answers
   - Assigns topics (if not pre-selected)
   - Can delete incorrect extractions

6. **Database Storage**
   - Questions saved to `questions` table
   - Marked as `is_ai_generated: true`
   - Linked to module and topic
   - Available for student practice

### No Vector Database or Embeddings
- Pure text extraction and AI parsing
- No semantic search or similarity matching
- No document chunking or embedding storage
- Relies on Gemini's understanding of the text

## Game Mechanics

### XP System
- XP awarded for correct answers
- Different XP based on difficulty
- XP stored in localStorage and database
- Used for ranking and league system

### Streak System
- Tracks consecutive correct answers
- Bonus XP for streaks
- Encourages consistent practice

### League System
- Ranks based on XP: Legend (1-3), Gold (4-10), Silver (11-20), Bronze (21+)
- Visual badges and progress indicators
- Competitive element for engagement

### Module Unlocking
- Sequential module progression
- Previous module completion required
- Boss battles as gatekeepers
- Course completion unlocks all for free practice

## Security Considerations

### Current Implementation
- API keys stored in environment variables
- Frontend exposes API keys (security risk)
- Supabase Row Level Security (RLS) for data access
- Password hashing via Supabase Auth

### Recommendations for Production
1. Move API calls to backend proxy
2. Implement rate limiting
3. Add request authentication
4. Use server-side environment variables
5. Implement CORS policies
6. Add input sanitization

## Deployment Architecture

### Current Setup
- Frontend: Vite dev server
- Database: Supabase cloud
- AI: Google Gemini API (direct calls from frontend)

### Recommended Production Setup
- Frontend: Vercel/Netlify
- Backend: Node.js/Express server
- Database: Supabase (existing)
- AI: Backend proxy for Gemini API
- CDN: Static assets
- Monitoring: Error tracking, analytics

## Future Enhancements (Planned)

1. **Backend Proxy**: Move AI calls to server
2. **Vector Database**: Add semantic search for questions
3. **RAG System**: Implement retrieval-augmented generation
4. **Advanced AI**: Multi-turn conversations, context awareness
5. **Real-time Collaboration**: Student groups, peer learning
6. **Analytics Dashboard**: Detailed learning analytics
7. **Mobile App**: React Native implementation
8. **Offline Mode**: PWA capabilities

## Summary

LearnQuest is a React-based educational platform that uses:
- **Google Gemini AI** for question extraction and tutoring
- **Supabase PostgreSQL** for data storage (no vector DB)
- **pdf.js** for PDF text extraction
- **Direct prompt engineering** (no embeddings or RAG)

The platform focuses on gamified learning with AI assistance, using traditional SQL database and direct AI API calls rather than advanced ML infrastructure like vector databases or embedding models.
