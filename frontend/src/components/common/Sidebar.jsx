import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  FileText, 
  Settings,
  Clock,
  BarChart3,
  CheckCircle,
  DollarSign,
  Receipt
} from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  
  const isHR = user?.role === 'hr' || user?.role === 'accountant' || user?.role === 'admin';
  const isEmployee = user?.role === 'employee';

  // Base menu items for all users
  const baseMenuItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/attendance', icon: Clock, label: 'Mark Attendance' },
    { path: '/attendance/reports', icon: BarChart3, label: 'Attendance Reports' },
  ];

  // Employee-specific menu items
  const employeeMenuItems = [
    { path: '/leaves/apply', icon: Calendar, label: 'Apply Leave' },
    { path: '/leaves', icon: FileText, label: 'My Leaves' },
    { path: '/advances/request', icon: DollarSign, label: 'Request Advance' },
    { path: '/advances', icon: DollarSign, label: 'My Advances' },
    { path: '/payroll', icon: Receipt, label: 'My Payroll' },
  ];

  // HR/Admin-specific menu items
  const hrMenuItems = [
    { path: '/leaves/approval', icon: CheckCircle, label: 'Leave Approval' },
    { path: '/advances/approval', icon: CheckCircle, label: 'Advance Approval' },
    { path: '/payroll', icon: Receipt, label: 'Payroll Management' },
    { path: '/reports', icon: BarChart3, label: 'Reports' },
    { path: '/shifts', icon: Calendar, label: 'Shifts' },
    { path: '/employees', icon: Users, label: 'Employees' },
  ];

  // Combine menu items based on role
  let menuItems = [...baseMenuItems];
  
  if (isEmployee) {
    menuItems = [...menuItems, ...employeeMenuItems];
  }
  
  if (isHR) {
    menuItems = [...menuItems, ...hrMenuItems];
  }

  // Add settings for all authenticated users
  menuItems.push({ path: '/settings', icon: Settings, label: 'Settings' });

  return (
    <aside className="w-64 bg-gray-800 text-white min-h-screen p-4">
      <div className="mb-8">
        <h2 className="text-xl font-bold">HRMS</h2>
        {user && (
          <p className="text-sm text-gray-400 mt-1 capitalize">{user.role}</p>
        )}
      </div>
      <nav>
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
              (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`flex items-center gap-3 p-3 rounded-lg transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;

