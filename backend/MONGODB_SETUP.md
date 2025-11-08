# MongoDB Setup Guide for HRMS System

## Quick Setup

### Option 1: Local MongoDB (Recommended for Development)

1. **Install MongoDB Community Edition**
   - Download from: https://www.mongodb.com/try/download/community
   - Or use Chocolatey: `choco install mongodb`

2. **Start MongoDB**
   ```powershell
   # Check if MongoDB service exists
   Get-Service MongoDB
   
   # Start MongoDB service
   Start-Service MongoDB
   
   # Or start manually
   mongod --dbpath "C:\data\db"
   ```

3. **Create .env file** in `backend` folder:
   ```env
   MONGO_URI=mongodb://localhost:27017/hrms-system
   PORT=5000
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   CLIENT_URL=http://localhost:3000
   ```

### Option 2: MongoDB Atlas (Cloud - Free Tier Available)

1. **Create Account**: https://www.mongodb.com/cloud/atlas/register
2. **Create Cluster** (Free tier available)
3. **Get Connection String**:
   - Click "Connect" → "Connect your application"
   - Copy connection string
   - Replace `<password>` with your database password
   - Replace `<dbname>` with `hrms-system`

4. **Update .env file**:
   ```env
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/hrms-system?retryWrites=true&w=majority
   ```

### Option 3: Docker MongoDB (If Docker is installed)

```powershell
docker run -d -p 27017:27017 --name mongodb mongo
```

Then use: `MONGO_URI=mongodb://localhost:27017/hrms-system`

## Troubleshooting

### Error: "MongoServerError: connect ECONNREFUSED"
- **Solution**: MongoDB is not running
- Start MongoDB service or check if port 27017 is available

### Error: "MongoParseError: Invalid connection string"
- **Solution**: Check your MONGO_URI format in .env file
- Local: `mongodb://localhost:27017/hrms-system`
- Atlas: `mongodb+srv://user:pass@cluster.mongodb.net/hrms-system`

### Error: "Authentication failed"
- **Solution**: Check username/password in connection string
- For Atlas: Ensure IP is whitelisted in Network Access

### Create .env File Manually

If `.env` file doesn't exist, create it in `backend` folder:

```env
# Database
MONGO_URI=mongodb://localhost:27017/hrms-system

# Server
PORT=5000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long
JWT_EXPIRE=30d

# CORS
CLIENT_URL=http://localhost:3000

# Bcrypt
BCRYPT_SALT_ROUNDS=10
```

## Verify Connection

After starting backend server, you should see:
```
🔄 Connecting to MongoDB...
✅ MongoDB Connected: localhost:27017
📊 Database: hrms-system
🚀 Server running on port 5000 in development mode
```

If you see connection errors, follow the troubleshooting steps above.
