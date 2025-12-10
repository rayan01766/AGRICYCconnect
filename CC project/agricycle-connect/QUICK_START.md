# AgriCycle Connect - Quick Start Guide

**For running Backend & Frontend locally without deployment errors**

---

## Prerequisites

- Node.js 18+ installed
- Docker installed (for PostgreSQL)
- Port 3000, 5000, 5432 available
- Located in: `/home/rayan/Downloads/CC project (2)/CC project/agricycle-connect`

---

## One-Time Setup (First Time Only)

### 1. Start PostgreSQL Database

```bash
# Create PostgreSQL container
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15

# Wait 15 seconds for container to fully start
sleep 15

# Create database
docker exec -it agricycle-postgres psql -U postgres -c "CREATE DATABASE agricycle_connect;"

# Import schema (creates tables)
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# Verify tables exist (you should see: users, waste_listings)
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"
```

Expected output for verification:
```
             List of relations
 Schema |      Name      | Type  |  Owner   
--------+----------------+-------+----------
 public | users          | table | postgres
 public | waste_listings | table | postgres
```

---

## Every Time You Start

### Terminal 1: Start Backend

```bash
# Navigate to backend
cd /home/rayan/Downloads/CC\ project\ \(2\)/CC\ project/agricycle-connect/backend

# Install dependencies (if not done)
npm install

# Start backend
npm run dev
```

**Wait for this output:**
```
Server running on port 5000
Connected to PostgreSQL
[nodemon] watching path(s): *.*
```

⚠️ **Keep this terminal open!**

---

### Terminal 2: Start Frontend (New Terminal)

```bash
# Navigate to frontend
cd /home/rayan/Downloads/CC\ project\ \(2\)/CC\ project/agricycle-connect/frontend

# Install dependencies (if not done)
npm install

# Start frontend
npm run dev
```

**Wait for this output:**
```
> ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

⚠️ **Keep this terminal open!**

---

## Access the Application

Open your browser and go to:
```
http://localhost:3000
```

You should see the AgriCycle Connect login page.

---

## Test It

### Sign Up a New User

1. Click "Sign Up"
2. Fill in the form:
   - **Name**: John Farmer
   - **Email**: john@farmer.com
   - **Password**: password123
   - **Phone**: 9876543210
   - **Role**: Farmer (dropdown)
3. Click "Sign Up"
4. You should be redirected to `/dashboard/farmer`

---

## Common Errors & Solutions

### Error 1: CORS Error - "CORS request did not succeed"

**What it looks like:**
```
Cross-Origin Request Blocked: The Same Origin Policy disallows reading 
the remote resource at http://localhost:5000/api/auth/register
```

**Cause**: Backend not running

**Fix**:
```bash
# Check if backend is running
curl http://localhost:5000

# If error, go to backend terminal and ensure it's running
cd backend
npm run dev

# Should show: "Server running on port 5000"
```

---

### Error 2: "Cannot find module 'jwt-decode'" or 'axios'

**What it looks like:**
```
Module not found: Can't resolve 'jwt-decode'
Module not found: Can't resolve 'axios'
```

**Cause**: Frontend dependencies not installed

**Fix**:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

### Error 3: "relation users does not exist"

**What it looks like:**
```
error: relation "users" does not exist
at /path/to/authController.js:20:28
```

**Cause**: Database tables weren't created

**Fix**:
```bash
# Check if tables exist
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"

# If empty, reimport schema
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# Verify
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"
```

---

### Error 4: WebSocket Error - "Firefox can't establish connection"

**What it looks like:**
```
Firefox can't establish a connection to the server at 
ws://localhost:3000/_next/webpack-hmr?id=...
```

**Cause**: Frontend dev server not running

**Fix**:
```bash
# Go to frontend terminal
cd frontend

# Clear cache
rm -rf .next

# Restart
npm run dev
```

---

### Error 5: Docker PostgreSQL Container Already Exists

**What it looks like:**
```
Error response from daemon: No such container: agricycle-postgres
Error: failed to start containers: agricycle-postgres
```

**Cause**: Container exists but isn't running, or name conflict

**Fix**:
```bash
# Remove old container
docker rm -f agricycle-postgres

# Verify port is free
lsof -i :5432

# Start fresh
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
sleep 15

# Recreate database
docker exec -it agricycle-postgres psql -U postgres -c "CREATE DATABASE agricycle_connect;"
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect
```

---

### Error 6: Port Already in Use

**What it looks like:**
```
Error: listen EADDRINUSE: address already in use :::5000
```

**Cause**: Another process is using the port

**Fix**:
```bash
# Find process using port 5000
lsof -i :5000

# Kill it (replace PID with the number from above)
kill -9 <PID>

# Or kill all npm processes
pkill -f "npm run dev"

# Restart
npm run dev
```

---

## Database Credentials

- **Host**: localhost
- **Port**: 5432
- **Username**: postgres
- **Password**: password
- **Database**: agricycle_connect

---

## .env Files Location & Content

### Backend: `backend/.env`

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/agricycle_connect
JWT_SECRET=your_secret_key
PORT=5000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

### Frontend: `frontend/.env.local`

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Quick Commands

### Check Services Status

```bash
# Check backend
curl http://localhost:5000

# Check frontend (should show HTML)
curl http://localhost:3000 | head -20

# Check database
docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "SELECT COUNT(*) FROM users;"
```

### View Logs

```bash
# Backend logs (from backend terminal)
npm run dev

# Frontend logs (from frontend terminal)
npm run dev

# Database logs
docker logs -f agricycle-postgres
```

### Stop Everything

```bash
# In backend terminal: Ctrl+C
# In frontend terminal: Ctrl+C

# To fully stop Docker
docker stop agricycle-postgres
docker rm agricycle-postgres
```

### Restart Everything

```bash
# 1. Check database is running
docker ps | grep agricycle-postgres

# If not running, start it:
docker start agricycle-postgres

# 2. Restart backend
# Go to backend terminal, press Ctrl+C, then:
npm run dev

# 3. Restart frontend
# Go to frontend terminal, press Ctrl+C, then:
npm run dev

# 4. Open http://localhost:3000
```

---

## Test Accounts (After Creating Users)

### Create Via Signup:
1. Farmer - name: `farmer1`, email: `farmer1@example.com`, role: Farmer
2. Company - name: `company1`, email: `company1@example.com`, role: Company
3. Admin - name: `admin1`, email: `admin1@example.com`, role: Admin

All use password: `password123`

---

## API Endpoints (For Testing)

### Auth
- `POST http://localhost:5000/api/auth/register` - Sign up
- `POST http://localhost:5000/api/auth/login` - Login
- `GET http://localhost:5000/api/auth/me` - Get current user

### Waste Listings
- `GET http://localhost:5000/api/waste` - Get all approved listings
- `POST http://localhost:5000/api/waste` - Create listing (Farmer only)
- `GET http://localhost:5000/api/waste/my` - Get my listings
- `GET http://localhost:5000/api/waste/:id` - Get specific listing
- `PATCH http://localhost:5000/api/waste/:id/status` - Update status (Admin only)
- `DELETE http://localhost:5000/api/waste/:id` - Delete listing

---

## Troubleshooting Checklist

Before troubleshooting, verify:

- [ ] Docker is running: `docker ps`
- [ ] PostgreSQL container is running: `docker ps | grep agricycle-postgres`
- [ ] Backend is running: Can curl `http://localhost:5000`
- [ ] Frontend is running: Can access `http://localhost:3000`
- [ ] Database has tables: `docker exec agricycle-postgres psql -U postgres -d agricycle_connect -c "\dt"`
- [ ] .env files exist with correct values
- [ ] Ports 3000, 5000, 5432 are not in use

---

## Fresh Start (Clean Everything)

If something goes wrong and you need to start completely fresh:

```bash
# 1. Kill all npm processes
pkill -f "npm run dev"

# 2. Remove Docker container
docker rm -f agricycle-postgres

# 3. Start fresh database
docker run --name agricycle-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
sleep 15

# 4. Create database and import schema
docker exec -it agricycle-postgres psql -U postgres -c "CREATE DATABASE agricycle_connect;"
cat schema.sql | docker exec -i agricycle-postgres psql -U postgres -d agricycle_connect

# 5. Clean backend
cd backend
rm -rf node_modules package-lock.json
npm install

# 6. Clean frontend
cd ../frontend
rm -rf node_modules package-lock.json .next
npm install

# 7. Start backend (Terminal 1)
cd ../backend && npm run dev

# 8. Start frontend (Terminal 2)
cd ../frontend && npm run dev

# 9. Open http://localhost:3000
```

---

## Still Having Issues?

1. **Check the logs** - Read error messages carefully
2. **Check DEPLOYMENT_GUIDE.md** - More detailed information available
3. **Verify all services** - Use commands from "Check Services Status" section
4. **Try Fresh Start** - Sometimes a clean restart fixes everything
5. **Check ports** - Ensure 3000, 5000, 5432 are available

---

## Important Notes

⚠️ **Keep both terminals open** - Backend and Frontend must both be running

⚠️ **Wait for startup** - Don't access the app until both show their startup messages

⚠️ **Database must exist** - Run one-time setup if you haven't already

⚠️ **Correct paths** - All paths shown are for your specific setup location

---

## Quick Keyboard Shortcuts

| Action | Key |
|--------|-----|
| Stop server | Ctrl+C (in terminal) |
| Restart server | Ctrl+C, then `npm run dev` |
| Kill all npm | `pkill -f "npm run dev"` |
| Check logs | Scroll in terminal |
| Clear terminal | `clear` |

---

## Next Steps

Once running:
1. Sign up with different roles (Farmer, Company, Admin)
2. Test the dashboard features
3. Create waste listings (as Farmer)
4. Browse listings (as Company)
5. Approve/reject listings (as Admin)

When ready to deploy, see **DEPLOYMENT_GUIDE.md** for Docker & Kubernetes setup.
