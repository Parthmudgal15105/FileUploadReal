# PostgreSQL Quick Reference

## Essential Commands

### Connection
```bash
# Connect to PostgreSQL
psql -U postgres

# Connect to specific database
psql -U postgres -d fileupload

# Connect to remote host
psql -U postgres -h hostname -p 5432 -d fileupload
```

### Database Operations
```sql
-- List all databases
\l

-- Create database
CREATE DATABASE fileupload;

-- Drop database
DROP DATABASE fileupload;

-- Connect to database
\c fileupload

-- Show current database
SELECT current_database();
```

### Table Operations
```sql
-- List all tables
\dt

-- Describe table structure
\d uploads
\d chunks

-- View all uploads
SELECT * FROM uploads;

-- View all chunks
SELECT * FROM chunks;

-- Count records
SELECT COUNT(*) FROM uploads;
SELECT COUNT(*) FROM chunks;
```

### User Management
```sql
-- Create user
CREATE USER fileupload_user WITH PASSWORD 'secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE fileupload TO fileupload_user;

-- List users
\du
```

### Backup & Restore
```bash
# Backup database
pg_dump -U postgres fileupload > backup.sql

# Backup with custom format (recommended)
pg_dump -U postgres -F c fileupload > backup.dump

# Restore from SQL file
psql -U postgres fileupload < backup.sql

# Restore from custom format
pg_restore -U postgres -d fileupload backup.dump
```

### Monitoring
```sql
-- Show active connections
SELECT * FROM pg_stat_activity WHERE datname = 'fileupload';

-- Show database size
SELECT pg_size_pretty(pg_database_size('fileupload'));

-- Show table sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Useful Queries for This App
```sql
-- View all uploads with their status
SELECT id, filename, status, total_chunks, 
       LENGTH(received_chunks) - LENGTH(REPLACE(received_chunks, ',', '')) + 1 as received_count,
       created_at
FROM uploads
ORDER BY created_at DESC;

-- Find incomplete uploads
SELECT * FROM uploads WHERE status = 'uploading';

-- Find failed uploads
SELECT * FROM uploads WHERE status = 'failed';

-- Find completed uploads
SELECT * FROM uploads WHERE status = 'completed';

-- Get upload statistics
SELECT 
  status,
  COUNT(*) as count,
  SUM(file_size) as total_size,
  pg_size_pretty(SUM(file_size)) as total_size_human
FROM uploads
GROUP BY status;

-- Find orphaned chunks (chunks without parent upload)
SELECT c.* FROM chunks c
LEFT JOIN uploads u ON c.upload_id = u.id
WHERE u.id IS NULL;

-- Clean up old incomplete uploads (older than 7 days)
DELETE FROM uploads 
WHERE status = 'uploading' 
AND created_at < NOW() - INTERVAL '7 days';
```

### Maintenance
```sql
-- Vacuum (reclaim storage)
VACUUM uploads;
VACUUM chunks;

-- Analyze (update statistics)
ANALYZE uploads;
ANALYZE chunks;

-- Reindex
REINDEX TABLE uploads;
REINDEX TABLE chunks;
```

### Performance Tuning
```sql
-- Create index on upload_id in chunks table (improves join performance)
CREATE INDEX idx_chunks_upload_id ON chunks(upload_id);

-- Create index on status (if you query by status frequently)
CREATE INDEX idx_uploads_status ON uploads(status);

-- Create index on created_at for time-based queries
CREATE INDEX idx_uploads_created_at ON uploads(created_at);
```

### Exit
```sql
-- Exit psql
\q
-- or
exit
```

## Windows Specific

### Start/Stop PostgreSQL Service
```powershell
# Start service
Start-Service postgresql-x64-14

# Stop service
Stop-Service postgresql-x64-14

# Check status
Get-Service postgresql-x64-14
```

### Find PostgreSQL installation
```powershell
# Find psql executable
Get-Command psql

# Common locations
C:\Program Files\PostgreSQL\14\bin\psql.exe
```

## Mac Specific

### Using Homebrew
```bash
# Start PostgreSQL
brew services start postgresql@14

# Stop PostgreSQL
brew services stop postgresql@14

# Restart PostgreSQL
brew services restart postgresql@14

# Check status
brew services list
```

## Linux Specific

### Using systemd
```bash
# Start PostgreSQL
sudo systemctl start postgresql

# Stop PostgreSQL
sudo systemctl stop postgresql

# Restart PostgreSQL
sudo systemctl restart postgresql

# Check status
sudo systemctl status postgresql

# Enable auto-start on boot
sudo systemctl enable postgresql
```

## Environment Variables

```bash
# Set for current session
export PGHOST=localhost
export PGPORT=5432
export PGDATABASE=fileupload
export PGUSER=postgres
export PGPASSWORD=postgres

# Then simply run
psql
```

## Connection String Format

```
postgresql://[user]:[password]@[host]:[port]/[database]

# Example
postgresql://postgres:postgres@localhost:5432/fileupload
```

## Troubleshooting

### Can't connect to PostgreSQL
```bash
# Check if PostgreSQL is running
# Windows
Get-Service postgresql-x64-14

# Mac
brew services list

# Linux
sudo systemctl status postgresql

# Check if port 5432 is listening
netstat -an | findstr 5432  # Windows
netstat -an | grep 5432     # Linux/Mac
```

### Reset password
```bash
# Connect as postgres user
psql -U postgres

# Change password
ALTER USER postgres PASSWORD 'new_password';
```

### Database connection limit reached
```sql
-- Check current connections
SELECT count(*) FROM pg_stat_activity;

-- Check max connections
SHOW max_connections;

-- Increase max connections (requires restart)
ALTER SYSTEM SET max_connections = 200;

-- Terminate idle connections
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE state = 'idle' 
AND state_change < NOW() - INTERVAL '10 minutes';
```

## pgAdmin (GUI Tool)

Download from: https://www.pgadmin.org/

- Visual database management
- Query tool with syntax highlighting
- Database designer
- Backup/restore GUI
- Performance monitoring

## VSCode Extension

Install: **PostgreSQL** by Chris Kolkman

Features:
- Run queries from VSCode
- View database structure
- Manage connections
- IntelliSense for SQL
