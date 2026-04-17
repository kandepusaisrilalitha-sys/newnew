-- Database Schema for Campus Democracy Voting System

-- Create database
CREATE DATABASE campus_democracy;

-- Connect to database and run these queries

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    class VARCHAR(50) NOT NULL,
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    has_voted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Admin table
CREATE TABLE admin (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default admin
INSERT INTO admin (email, password, name) VALUES 
('admin@vrscollege.edu', 'Admin@2024', 'Administrator');

-- Candidates table
CREATE TABLE candidates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    position VARCHAR(50) NOT NULL,
    vote_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Votes table
CREATE TABLE votes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    position VARCHAR(50) NOT NULL,
    candidate_id INTEGER REFERENCES candidates(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Election settings table
CREATE TABLE election_settings (
    id SERIAL PRIMARY KEY,
    election_name VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT FALSE,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default election settings
INSERT INTO election_settings (election_name, is_active) VALUES 
('Campus Democracy Election 2024', FALSE);

-- Insert default candidates
INSERT INTO candidates (name, position) VALUES 
('John Smith', 'Student Union President'),
('Sarah Johnson', 'Student Union President'),
('Mike Williams', 'Sports President'),
('Lisa Brown', 'Sports President'),
('Emily Davis', 'Culturals President'),
('David Wilson', 'Culturals President'),
('Anna Martinez', 'Academics President'),
('Robert Taylor', 'Academics President');
