# Campus Democracy Voting System

A complete voting system for VRS & YRN College with student registration, candidate profiles, and secure voting functionality.

## Features

- **Home Page**: Welcome banner with college name and Vote Now button
- **About Us**: Campus, Faculty, Features, and Courses sections
- **Contact Us**: Phone (8501880342) and Email (vrs&yrncollege@gmail.com)
- **Candidate Profiles**: Student Union, Sports, Culturals, and Academics Presidents
- **Registration**: Student details form (Name, Class, Roll Number, Gender, Mobile, Email)
- **Voting**: Secure voting for all four positions with one-time vote casting
- **Admin Panel**: Protected dashboard to view live election results

## Tech Stack

- **Frontend**: HTML5, Advanced CSS3, JavaScript
- **Backend**: Node.js with Express
- **Database**: PostgreSQL

## Prerequisites

1. Node.js installed
2. PostgreSQL installed and running

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up PostgreSQL Database

1. Open pgAdmin or use psql
2. Create a database named `campus_democracy`
3. Run the SQL commands from `schema.sql` to create tables and insert sample candidates

```sql
-- Create database
CREATE DATABASE campus_democracy;

-- Connect to database and run the queries in schema.sql
```

### 3. Update Database Configuration

Edit `db.js` to match your PostgreSQL credentials:

```javascript
const pool = new Pool({
  user: 'your_postgres_username',
  host: 'localhost',
  database: 'campus_democracy',
  password: 'your_postgres_password',
  port: 5432,
});
```

### 4. Start the Server

```bash
npm start
```

The server will run at `http://localhost:3000`

## Admin Credentials

- **Email**: admin@vrscollege.edu
- **Password**: Admin@2024

## Project Structure

```
├── public/
│   ├── index.html          # Home page
│   ├── about.html          # About Us page
│   ├── contact.html        # Contact Us page
│   ├── candidates.html     # Candidate Profiles
│   ├── register.html       # Registration form
│   ├── voting.html         # Voting page
│   ├── login.html          # Admin Login
│   ├── admin.html          # Admin Dashboard
│   ├── css/
│   │   └── style.css       # All styling
│   └── js/
│       ├── main.js         # Shared functions
│       ├── register.js     # Registration logic
│       ├── voting.js       # Voting logic
│       ├── login.js        # Login logic
│       └── admin.js        # Admin dashboard logic
├── server.js               # Express server
├── db.js                   # Database configuration
├── schema.sql              # Database schema
└── package.json            # Dependencies
```

## Key Features Implemented

1. **One-time Voting**: Users can only vote once, and cannot change their vote after casting
2. **Registration Validation**: Prevents duplicate registrations
3. **Admin-Only Access**: Admin panel is protected and requires specific credentials
4. **Live Results**: Real-time election results on admin dashboard
5. **Responsive Design**: Works on all device sizes
