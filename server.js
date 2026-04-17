require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);
const bcrypt = require('bcrypt');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: true,
  credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: 'session',
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET || 'default_secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 30 * 60 * 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  }
}));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/campus', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'campus.html'));
});

app.get('/faculty', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'faculty.html'));
});

app.get('/features', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'features.html'));
});

app.get('/courses', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'courses.html'));
});

app.get('/contact', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});

app.get('/candidates', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'candidates.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/voting', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'voting.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/student-login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'student-login.html'));
});

app.get('/admin-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.post('/api/register', async (req, res) => {
  const client = await pool.connect();
  try {
    const { name, class: studentClass, rollNumber, gender, mobile, email, password } = req.body;

    console.log('Registration attempt:', { name, email, rollNumber });

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const checkUser = await client.query(
      'SELECT * FROM users WHERE email = $1 OR roll_number = $2',
      [email, rollNumber]
    );

    if (checkUser.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'User already registered or roll number exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await client.query(
      'INSERT INTO users (name, class, roll_number, gender, mobile, email, password, has_voted) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id',
      [name, studentClass, rollNumber, gender, mobile, email, hashedPassword, false]
    );

    console.log('User registered:', result.rows[0].id);

    req.session.userId = result.rows[0].id;
    req.session.userEmail = email;
    req.session.userRole = 'student';

    res.json({ success: true, message: 'Registration successful', userId: result.rows[0].id });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  } finally {
    client.release();
  }
});

app.post('/api/student-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const user = result.rows[0];

    if (!user.password || user.password === null || user.password === '') {
      return res.status(401).json({ success: false, message: 'Please register again - password not found' });
    }

    let validPassword = false;
    if (user.password.startsWith('$2')) {
      validPassword = await bcrypt.compare(password, user.password);
    } else {
      validPassword = (password === user.password);
    }

    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userRole = 'student';

    res.json({ success: true, message: 'Login successful', userId: user.id, hasVoted: user.has_voted });
  } catch (err) {
    console.error('Student login error:', err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'Logged out successfully' });
});

app.post('/api/vote', async (req, res) => {
  console.log('Vote request:', { body: req.body, session: req.session });
  try {
    const userId = req.session.userId || req.body.userId;
    console.log('User ID:', userId);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Please login to vote' });
    }

    const checkElection = await pool.query('SELECT is_active FROM election_settings ORDER BY id DESC LIMIT 1');
    console.log('Election status:', checkElection.rows);
    if (checkElection.rows.length === 0 || !checkElection.rows[0].is_active) {
      return res.status(400).json({ success: false, message: 'Elections are currently closed' });
    }

    const checkUser = await pool.query('SELECT has_voted FROM users WHERE id = $1', [userId]);
    console.log('User check:', checkUser.rows);

    if (checkUser.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'User not found' });
    }

    if (checkUser.rows[0].has_voted) {
      return res.status(400).json({ success: false, message: 'You have already voted' });
    }

    const { votes } = req.body;
    console.log('Votes:', votes);

    for (const [position, candidateId] of Object.entries(votes)) {
      await pool.query(
        'INSERT INTO votes (user_id, position, candidate_id) VALUES ($1, $2, $3)',
        [userId, position, candidateId]
      );

      await pool.query(
        'UPDATE candidates SET vote_count = vote_count + 1 WHERE id = $1',
        [candidateId]
      );
    }

    await pool.query('UPDATE users SET has_voted = true WHERE id = $1', [userId]);

    res.json({ success: true, message: 'Vote cast successfully' });
  } catch (err) {
    console.error('Vote error:', err);
    res.status(500).json({ success: false, message: 'Server error: ' + err.message });
  }
});

app.post('/api/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const result = await pool.query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'admin')");
    const tableExists = result.rows[0].exists;

    if (tableExists) {
      const adminResult = await pool.query('SELECT * FROM admin WHERE email = $1', [email]);

      if (adminResult.rows.length > 0) {
        const admin = adminResult.rows[0];

        if (admin.password && admin.password.startsWith('$2')) {
          const validPassword = await bcrypt.compare(password, admin.password);
          if (!validPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
          }
        } else if (admin.password !== password) {
          return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        req.session.userId = admin.id;
        req.session.userEmail = admin.email;
        req.session.userRole = 'admin';

        return res.json({ success: true, message: 'Admin login successful' });
      }
    }

    if (email === 'admin@vrscollege.edu' && password === 'Admin@2024') {
      req.session.userId = 1;
      req.session.userEmail = email;
      req.session.userRole = 'admin';

      return res.json({ success: true, message: 'Admin login successful' });
    }

    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  } catch (err) {
    console.error('Admin login error:', err);

    const { email, password } = req.body;
    if (email === 'admin@vrscollege.edu' && password === 'Admin@2024') {
      req.session.userId = 1;
      req.session.userEmail = email;
      req.session.userRole = 'admin';
      return res.json({ success: true, message: 'Admin login successful' });
    }

    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/election-status', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM election_settings ORDER BY id DESC LIMIT 1');
    if (result.rows.length > 0) {
      res.json({ success: true, data: result.rows[0] });
    } else {
      res.json({ success: true, data: { is_active: false } });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/api/admin/toggle-election', async (req, res) => {
  try {
    if (req.session.userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { isActive } = req.body;

    await pool.query(
      'UPDATE election_settings SET is_active = $1 WHERE id = (SELECT id FROM election_settings ORDER BY id DESC LIMIT 1)',
      [isActive]
    );

    res.json({ success: true, message: isActive ? 'Elections activated' : 'Elections deactivated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/api/debug/toggle-election', async (req, res) => {
  try {
    const { isActive } = req.body;
    await pool.query('UPDATE election_settings SET is_active = $1', [isActive]);
    res.json({ success: true, message: isActive ? 'Elections activated' : 'Elections deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/admin/add-candidate', async (req, res) => {
  try {
    if (req.session.userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { name, position } = req.body;

    const result = await pool.query(
      'INSERT INTO candidates (name, position) VALUES ($1, $2) RETURNING id',
      [name, position]
    );

    res.json({ success: true, message: 'Candidate added successfully', candidateId: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/api/admin/reset-votes', async (req, res) => {
  try {
    if (req.session.userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await pool.query('UPDATE candidates SET vote_count = 0');
    await pool.query('DELETE FROM votes');
    await pool.query('UPDATE users SET has_voted = false');

    res.json({ success: true, message: 'All votes reset successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.post('/api/admin/clear-candidates', async (req, res) => {
  try {
    console.log('Clear candidates - session:', req.session);
    console.log('User role:', req.session.userRole);
    
    if (req.session.userRole !== 'admin') {
      console.log('Access denied - not admin');
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await pool.query('DELETE FROM votes');
    await pool.query('DELETE FROM candidates');
    await pool.query('UPDATE users SET has_voted = false');

    res.json({ success: true, message: 'All candidates deleted and votes cleared' });
  } catch (err) {
    console.error('Clear candidates error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    if (req.session.userRole !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const totalUsers = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalVotes = await pool.query('SELECT COUNT(*) as count FROM votes');
    const votedUsers = await pool.query('SELECT COUNT(*) as count FROM users WHERE has_voted = true');
    const electionStatus = await pool.query('SELECT is_active FROM election_settings ORDER BY id DESC LIMIT 1');

    res.json({
      success: true,
      data: {
        totalUsers: parseInt(totalUsers.rows[0].count),
        totalVotes: parseInt(totalVotes.rows[0].count),
        votedUsers: parseInt(votedUsers.rows[0].count),
        isActive: electionStatus.rows[0]?.is_active || false
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/results', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.position, c.name as candidate_name, c.vote_count 
      FROM candidates c 
      ORDER BY c.position, c.vote_count DESC
    `);

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/candidates', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, name, position 
      FROM candidates 
      ORDER BY position, name
    `);

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ success: true, database: 'connected', time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, database: 'disconnected' });
  }
});

app.get('/api/version', (req, res) => {
  res.json({ version: '2.0', time: new Date().toISOString() });
});

app.post('/api/setup-tables', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('DROP TABLE IF EXISTS votes CASCADE');
    await client.query('DROP TABLE IF EXISTS users CASCADE');
    await client.query('DROP TABLE IF EXISTS candidates CASCADE');
    await client.query('DROP TABLE IF EXISTS election_settings CASCADE');
    await client.query('DROP TABLE IF EXISTS admin CASCADE');
    await client.query('DROP TABLE IF EXISTS session CASCADE');

    await client.query(`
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
      )
    `);

    await client.query(`
      CREATE TABLE admin (
        id SERIAL PRIMARY KEY,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE candidates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        position VARCHAR(50) NOT NULL,
        vote_count INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE votes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        position VARCHAR(50) NOT NULL,
        candidate_id INTEGER REFERENCES candidates(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE election_settings (
        id SERIAL PRIMARY KEY,
        election_name VARCHAR(100) NOT NULL,
        is_active BOOLEAN DEFAULT FALSE,
        start_date TIMESTAMP,
        end_date TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE "session" (
        "sid" varchar NOT NULL COLLATE "default",
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL,
        PRIMARY KEY ("sid")
      )
    `);

    await client.query(`
      CREATE INDEX "IDX_session_expire" ON "session" ("expire")
    `);

    await client.query("INSERT INTO admin (email, password, name) VALUES ('admin@vrscollege.edu', 'Admin@2024', 'Administrator')");

    await client.query("INSERT INTO election_settings (election_name, is_active) VALUES ('Campus Democracy Election 2024', FALSE)");

    const tables = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);

    res.json({ success: true, message: 'All tables recreated successfully', tables: tables.rows });
  } catch (err) {
    console.error('Setup error:', err);
    res.status(500).json({ success: false, message: err.message });
  } finally {
    client.release();
  }
});

async function testConnection() {
  try {
    const client = await pool.connect();
    console.log('Database connection established successfully');
    client.release();
  } catch (err) {
    console.error('Database connection failed:', err.message);
  }
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  testConnection();
});