import React, { useState } from 'react';
import './Login.css';
import axios from 'axios';

const LoginPage = ({ onLogin }) => {
  const [selectedRole, setSelectedRole] = useState('student');
  const [regNo, setRegNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await axios.post(
        'http://192.168.1.5:5111/api/auth/login',
        {
          userId: regNo,
          password: password,
          role: selectedRole
        }
      );

      if (res.data.success) {
        //alert(`Login Successful as ${selectedRole.toUpperCase()} ✅`);

        if (onLogin) {
          onLogin({
            role: selectedRole,
            regNo,
            userId: res.data.userId,
            name: res.data.name,
            email: res.data.email,
            userType: res.data.userType
          });
        } else {
          if (selectedRole === 'admin') window.location.href = '/admin-dashboard';
          else if (selectedRole === 'teacher') window.location.href = '/teacher-dashboard';
          else window.location.href = '/student-dashboard';
        }
      } else {
        setError('Invalid registration number or password for selected role.');
      }
    } catch (err) {
      setError(
        err.response?.data ||
        err.response?.data?.message ||
        'Login failed. Please check API connection.'
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-blue-100 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-indigo-700 text-white py-6 text-center">
          <h1 className="text-2xl font-bold">BIIT Survey Monkey</h1>
          <p className="text-indigo-200 text-sm">Survey Management System</p>
        </div>

        {/* Form */}
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-1">Welcome</h2>
          <p className="text-gray-500 text-sm mb-6">Please enter your details to sign in</p>

          <form onSubmit={handleSubmit}>
            {/* Role Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Your Role
              </label>
              <div className="flex gap-3">
                {['admin', 'teacher', 'student'].map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`flex-1 py-2 px-3 rounded-md font-medium capitalize transition-colors ${
                      selectedRole === role
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Registration Number */}
            <div className="mb-4">
              <label htmlFor="regNo" className="block text-sm font-medium text-gray-700 mb-1">
                Reg. No
              </label>
              <input
                type="text"
                id="regNo"
                placeholder="e.g. 2023-ARID-0339"
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            {/* Password */}
            <div className="mb-6">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                type="password"
                id="password"
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 text-red-600 text-sm bg-red-50 p-2 rounded">
                {error}
              </div>
            )}

            {/* Sign In Button */}
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-md transition duration-200"
            >
              Sign In
            </button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center text-xs text-gray-400 border-t pt-4">
            © 2026 Barani Institute of Information Technology.
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;