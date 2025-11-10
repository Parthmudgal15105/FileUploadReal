# PostgreSQL Migration Guide

## Changes Made

This project has been migrated from SQLite to PostgreSQL for better scalability and production readiness.

## Key Differences

### 1. Database Driver
- **Before**: `sqlite` and `sqlite3` packages
- **After**: `pg` (node-postgres) package

### 2. Query Syntax
- **Placeholders**: Changed from `?` to `$1, $2, $3...`
- **UPSERT**: Changed from `INSERT OR REPLACE` to `INSERT ... ON CONFLICT DO UPDATE`
- **Auto-increment**: Changed from `AUTOINCREMENT` to `SERIAL`
- **Data Types**: `INTEGER` → `BIGINT` for file_size, `DATETIME` → `TIMESTAMP`

### 3. Connection
- **Before**: Single file-based database (`uploads.db`)
- **After**: Client-server connection with connection pooling

## Setup Instructions

### 1. Install PostgreSQL

**Windows:**
```powershell
# Download and install from https://www.postgresql.org/download/windows/
# Or use chocolatey:
choco install postgresql
```

**Mac:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### 2. Create Database

```bash
# Connect to PostgreSQL (default password might be empty or 'postgres')
psql -U postgres

# In PostgreSQL shell:
CREATE DATABASE fileupload;

# List databases to verify
\l

# Exit
\q
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your PostgreSQL credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fileupload
DB_USER=postgres
DB_PASSWORD=your_password_here
```

### 4. Install Dependencies

```bash
cd backend
npm install
```

This will install the new `pg` and `@types/pg` packages and remove the old SQLite dependencies.

### 5. Start the Application

```bash
# From backend directory
npm run dev

# Or from root directory
npm run dev
```

The application will automatically create the required tables on first run.

## Database Schema

The PostgreSQL schema is equivalent to the SQLite schema:

```sql
-- Uploads table
CREATE TABLE IF NOT EXISTS uploads (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  total_chunks INTEGER NOT NULL,
  file_size BIGINT DEFAULT 0,
  received_chunks TEXT DEFAULT '[]',
  file_hash TEXT,
  status TEXT DEFAULT 'uploading',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);

-- Chunks table
CREATE TABLE IF NOT EXISTS chunks (
  id SERIAL PRIMARY KEY,
  upload_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  chunk_hash TEXT NOT NULL,
  file_path TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (upload_id) REFERENCES uploads (id) ON DELETE CASCADE,
  UNIQUE (upload_id, chunk_index)
);
```

## Migrating Existing Data (Optional)

If you have existing uploads in SQLite that you want to migrate:

### Option 1: Export/Import via CSV

```bash
# Export from SQLite
sqlite3 uploads.db
.mode csv
.output uploads.csv
SELECT * FROM uploads;
.output chunks.csv
SELECT * FROM chunks;
.quit

# Import to PostgreSQL
psql -U postgres -d fileupload
\copy uploads FROM 'uploads.csv' CSV;
\copy chunks FROM 'chunks.csv' CSV;
```

### Option 2: Fresh Start

Simply delete the old `uploads.db` file and let PostgreSQL start fresh. Note that you'll lose any existing upload history.

## Troubleshooting

### Connection Refused
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```
- Ensure PostgreSQL is running: `pg_ctl status` or check services
- Windows: Check "Services" app for PostgreSQL service
- Mac: `brew services list`
- Linux: `sudo systemctl status postgresql`

### Authentication Failed
```
Error: password authentication failed for user "postgres"
```
- Verify credentials in `.env` file
- Reset password if needed:
  ```bash
  psql -U postgres
  ALTER USER postgres PASSWORD 'new_password';
  ```

### Database Does Not Exist
```
Error: database "fileupload" does not exist
```
- Create the database as shown in step 2 above

### Permission Denied
```
Error: permission denied for schema public
```
- Grant necessary permissions:
  ```sql
  GRANT ALL PRIVILEGES ON DATABASE fileupload TO postgres;
  ```

## Benefits of PostgreSQL

1. **Better Scalability**: Handles concurrent connections better
2. **Advanced Features**: Full-text search, JSON support, window functions
3. **Production Ready**: Industry-standard for web applications
4. **Better Performance**: Optimized for larger datasets
5. **Backup Tools**: Advanced backup and replication options
6. **Cloud Deployment**: Easy integration with cloud platforms (AWS RDS, Heroku, etc.)

## Cloud Deployment Options

### Heroku Postgres
```bash
heroku addons:create heroku-postgresql:hobby-dev
heroku config:get DATABASE_URL
```

### AWS RDS
- Create RDS PostgreSQL instance
- Update `.env` with RDS endpoint

### Supabase
```bash
# Free tier includes PostgreSQL
# Get connection string from Supabase dashboard
```

## Rollback to SQLite (if needed)

If you need to rollback to SQLite:

1. Checkout previous git commit
2. Run `npm install` in backend
3. Delete `.env` file
4. Restart the application

```bash
git log --oneline
git checkout <commit-before-postgres>
cd backend && npm install
```
