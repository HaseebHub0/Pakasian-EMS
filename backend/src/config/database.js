const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Use MONGO_URI or MONGODB_URI (both supported)
    let mongoURI = process.env.MONGO_URI || process.env.MONGODB_URI;
    
    if (!mongoURI) {
      console.error('\n❌ MongoDB URI is not defined in environment variables');
      console.error('Please create a .env file in the backend folder with:');
      console.error('MONGO_URI=mongodb://localhost:27017/hrms-system');
      console.error('Or for MongoDB Atlas:');
      console.error('MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/hrms-system\n');
      process.exit(1);
    }

    // Remove quotes if present (common issue with .env files)
    mongoURI = mongoURI.replace(/^["']|["']$/g, '').trim();

    // Ensure database name is included in connection string
    // If using MongoDB Atlas and database name is missing, add it
    if (mongoURI.includes('mongodb+srv://')) {
      // Check if database name is missing
      const urlMatch = mongoURI.match(/mongodb\+srv:\/\/[^/]+(\/[^?]*)?(\?.*)?$/);
      if (urlMatch) {
        const pathPart = urlMatch[1];
        const queryPart = urlMatch[2] || '';
        
        // If no database name or just /, add hrms-system
        if (!pathPart || pathPart === '/') {
          mongoURI = mongoURI.replace(/(mongodb\+srv:\/\/[^/]+)\/?(\?|$)/, '$1/hrms-system$2');
          console.log('⚠️  Added database name to connection string');
        }
      }
    }

    console.log('🔄 Connecting to MongoDB...');
    console.log(`📍 Connection string: ${mongoURI.replace(/:[^:@]+@/, ':****@')}`); // Hide password
    
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000, // Increased timeout to 10s
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
  } catch (error) {
    console.error('\n❌ MongoDB Connection Error:', error.message);
    console.error('\nError Details:');
    console.error('- Error Name:', error.name);
    if (error.reason) {
      console.error('- Reason:', error.reason.message || error.reason);
    }
    
    console.error('\nTroubleshooting steps:');
    console.error('1. Check MongoDB Atlas Network Access - ensure your IP is whitelisted');
    console.error('2. Verify username and password in connection string');
    console.error('3. Check if database name is correct (hrms-system)');
    console.error('4. Verify connection string format in .env file');
    console.error('5. Ensure .env file has NO quotes around MONGO_URI value');
    console.error('   Correct: MONGO_URI=mongodb+srv://...');
    console.error('   Wrong:   MONGO_URI="mongodb+srv://..."\n');
    
    // Don't exit in development - allow server to start without DB
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('⚠️  Server will continue without database connection (development mode)');
    }
  }
};

// Handle connection events
mongoose.connection.on('disconnected', () => {
  console.log('⚠️  MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err.message);
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected');
});

module.exports = connectDB;
