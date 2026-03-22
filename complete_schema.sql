-- COMPLETE DATABASE SETUP FOR SKILL TRACKER
-- Run this in a fresh Supabase project

-- ==================== TABLES ====================

-- 1. Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    photo_url TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'student', -- 'student' or 'staff'
    department TEXT,
    skills TEXT[], -- array of skills
    interests TEXT[], -- array of interests
    bio TEXT,
    linkedin_url TEXT,
    github_url TEXT,
    is_profile_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Connections table (student-staff connections)
CREATE TABLE IF NOT EXISTS connections (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    requester_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, accepted, rejected
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(requester_id, receiver_id)
);

-- 3. Messages table
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== RLS POLICIES ====================

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone" 
    ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" 
    ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
    ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Connections policies
CREATE POLICY "Users can view their own connections"
    ON connections FOR SELECT
    USING (requester_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can create connection requests"
    ON connections FOR INSERT
    WITH CHECK (requester_id = auth.uid());

CREATE POLICY "Users can update their connection status"
    ON connections FOR UPDATE
    USING (receiver_id = auth.uid() OR requester_id = auth.uid());

-- Messages policies
CREATE POLICY "Users can view messages they're involved in"
    ON messages FOR SELECT
    USING (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can send messages"
    ON messages FOR INSERT
    WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update their received messages"
    ON messages FOR UPDATE
    USING (receiver_id = auth.uid());

-- ==================== SAMPLE USERS ====================

-- Create STAFF user
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'staff@example.com',
  crypt('password123', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"role":"staff"}',
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET 
  encrypted_password = crypt('password123', gen_salt('bf')),
  email_confirmed_at = NOW();

-- Create STAFF profile
INSERT INTO profiles (id, full_name, photo_url, role, department, bio, is_profile_completed, created_at, updated_at)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Staff Admin',
  'https://ui-avatars.com/api/?name=Staff+Admin&background=0D8ABC&color=fff',
  'staff',
  'Career Services',
  'Career counselor helping students connect with opportunities',
  true,
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET 
  role = 'staff',
  full_name = 'Staff Admin',
  is_profile_completed = true;

-- Create STUDENT user
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  'student@example.com',
  crypt('password123', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"role":"student"}',
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET 
  encrypted_password = crypt('password123', gen_salt('bf')),
  email_confirmed_at = NOW();

-- Create STUDENT profile
INSERT INTO profiles (id, full_name, photo_url, role, department, skills, interests, bio, linkedin_url, github_url, is_profile_completed, created_at, updated_at)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  'John Student',
  'https://ui-avatars.com/api/?name=John+Student&background=4CAF50&color=fff',
  'student',
  'Computer Science',
  ARRAY['JavaScript', 'React', 'Node.js', 'Python'],
  ARRAY['Web Development', 'AI/ML', 'Open Source'],
  'Computer Science student passionate about web development and AI',
  'https://linkedin.com/in/johnstudent',
  'https://github.com/johnstudent',
  true,
  NOW(),
  NOW()
) ON CONFLICT (id) DO UPDATE SET 
  role = 'student',
  full_name = 'John Student',
  is_profile_completed = true;

-- ==================== VERIFICATION ====================

SELECT 'STAFF USER' as type, email, raw_user_meta_data->>'role' as role 
FROM auth.users WHERE email = 'staff@example.com'
UNION ALL
SELECT 'STUDENT USER' as type, email, raw_user_meta_data->>'role' as role 
FROM auth.users WHERE email = 'student@example.com';

SELECT 'STAFF PROFILE' as type, full_name, role, is_profile_completed::text 
FROM profiles WHERE id = '11111111-1111-1111-1111-111111111111'
UNION ALL
SELECT 'STUDENT PROFILE' as type, full_name, role, is_profile_completed::text 
FROM profiles WHERE id = '22222222-2222-2222-2222-222222222222';
