-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  role TEXT CHECK (role IN ('student', 'professor')) NOT NULL,
  class_code TEXT,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  streak INTEGER DEFAULT 0,
  last_active DATE,
  api_key TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create topic_progress table
CREATE TABLE IF NOT EXISTS topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES users(id) ON DELETE CASCADE,
  topic_name TEXT NOT NULL,
  question_id INTEGER,
  student_answer TEXT,
  ai_verdict TEXT,
  ai_feedback TEXT,
  score INTEGER DEFAULT 0,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMP WITH TIME ZONE,
  flagged_for_review BOOLEAN DEFAULT FALSE,
  professor_override TEXT,
  UNIQUE(student_id, topic_name, question_id)
);

-- Create nudges table
CREATE TABLE IF NOT EXISTS nudges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id UUID REFERENCES users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_class_code ON users(class_code);
CREATE INDEX IF NOT EXISTS idx_topic_progress_student_id ON topic_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_topic_progress_topic_name ON topic_progress(topic_name);
CREATE INDEX IF NOT EXISTS idx_nudges_student_id ON nudges(student_id);
CREATE INDEX IF NOT EXISTS idx_nudges_professor_id ON nudges(professor_id);
