const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Shift = require('../models/Shift');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany();
    await Shift.deleteMany();
    console.log('🗑️  Cleared old data');

    // Create default shift
    const morningShift = await Shift.create({
      shiftName: 'Morning Shift',
      startTime: '09:00',
      endTime: '18:00',
      graceMinutes: 15,
      absentCutoffMinutes: 120,
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      isActive: true
    });

    console.log('✅ Created default shift');

    // Hash passwords before creating users
    const hashPassword = async (password) => {
      const salt = await bcrypt.genSalt(10);
      return await bcrypt.hash(password, salt);
    };

    // Hash all passwords first (meeting password policy: min 8 chars, uppercase, lowercase, number)
    const adminPassword = await hashPassword('Admin123');
    const hrPassword = await hashPassword('Hr123456');
    const accPassword = await hashPassword('Acc12345');
    const empPassword = await hashPassword('Emp12345');

    // Create users with hashed passwords
    const users = [
      {
        employeeId: 'EMP001',
        name: 'Admin User',
        email: 'admin@hrms.com',
        password: adminPassword,
        role: 'admin',
        department: 'IT',
        designation: 'System Admin',
        shiftId: morningShift._id,
        baseSalary: 80000
      },
      {
        employeeId: 'EMP002',
        name: 'HR Manager',
        email: 'hr@hrms.com',
        password: hrPassword,
        role: 'hr',
        department: 'Human Resources',
        designation: 'HR Manager',
        shiftId: morningShift._id,
        baseSalary: 60000
      },
      {
        employeeId: 'EMP003',
        name: 'Accountant',
        email: 'accountant@hrms.com',
        password: accPassword,
        role: 'accountant',
        department: 'Finance',
        designation: 'Senior Accountant',
        shiftId: morningShift._id,
        baseSalary: 55000
      },
      {
        employeeId: 'EMP004',
        name: 'Ali Ahmed',
        email: 'ali@hrms.com',
        password: empPassword,
        role: 'employee',
        department: 'IT',
        designation: 'Software Developer',
        shiftId: morningShift._id,
        baseSalary: 45000
      },
      {
        employeeId: 'EMP005',
        name: 'Fatima Khan',
        email: 'fatima@hrms.com',
        password: empPassword,
        role: 'employee',
        department: 'Marketing',
        designation: 'Marketing Executive',
        shiftId: morningShift._id,
        baseSalary: 40000
      }
    ];

    await User.insertMany(users);
    console.log('✅ Created sample users');

    console.log('\n📋 Login Credentials:');
    console.log('Admin     : admin@hrms.com / Admin123');
    console.log('HR        : hr@hrms.com / Hr123456');
    console.log('Accountant: accountant@hrms.com / Acc12345');
    console.log('Employee  : ali@hrms.com / Emp12345');
    console.log('Employee  : fatima@hrms.com / Emp12345');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedData();