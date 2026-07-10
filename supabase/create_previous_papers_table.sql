-- Create previous_papers table
CREATE TABLE IF NOT EXISTS previous_papers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  released BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create storage bucket for previous papers if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('previous-papers', 'previous-papers', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on previous_papers table
ALTER TABLE previous_papers ENABLE ROW LEVEL SECURITY;

-- Create policies for previous_papers
-- Professors can do everything
CREATE POLICY "Professors can view all previous papers"
  ON previous_papers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

CREATE POLICY "Professors can insert previous papers"
  ON previous_papers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

CREATE POLICY "Professors can update previous papers"
  ON previous_papers FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

CREATE POLICY "Professors can delete previous papers"
  ON previous_papers FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

-- Students can only view released papers
CREATE POLICY "Students can view released previous papers"
  ON previous_papers FOR SELECT
  TO authenticated
  USING (
    released = true AND
    EXISTS (
      SELECT 1 FROM students
      WHERE students.user_id = auth.uid()
    )
  );

-- Storage policies for previous-papers bucket
CREATE POLICY "Professors can upload to previous-papers"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'previous-papers' AND
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

CREATE POLICY "Professors can delete from previous-papers"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'previous-papers' AND
    EXISTS (
      SELECT 1 FROM professors
      WHERE professors.user_id = auth.uid()
    )
  );

CREATE POLICY "Everyone can view previous-papers"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'previous-papers');

-- Create profile-photos bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-photos', 'profile-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Create policy for profile-photos
CREATE POLICY "allow_all_photos"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'profile-photos')
WITH CHECK (bucket_id = 'profile-photos');
