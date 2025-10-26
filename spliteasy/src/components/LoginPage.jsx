import React, { useState } from 'react';
import { Receipt } from 'lucide-react';

export default function LoginPage({ onLogin }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!email || !password || (isSignUp && !name)) {
      setError('Please fill in all fields');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      if (isSignUp) {
        // Check localStorage instead of window.storage for local dev
        const existingUser = localStorage.getItem(`user:${email}`);
        if (existingUser) {
          setError('User already exists. Please login.');
          return;
        }
        const userData = { email, name, password, createdAt: new Date().toISOString() };
        localStorage.setItem(`user:${email}`, JSON.stringify(userData));
        onLogin({ email, name });
      } else {
        const userDataStr = localStorage.getItem(`user:${email}`);
        if (!userDataStr) {
          setError('User not found. Please sign up.');
          return;
        }
        const userData = JSON.parse(userDataStr);
        if (userData.password !== password) {
          setError('Incorrect password');
          return;
        }
        onLogin({ email, name: userData.name });
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full mb-4">
            <Receipt className="text-white" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-purple-900 mb-2">SplitEasy</h1>
          <p className="text-gray-600">Split bills fairly with friends</p>
        </div>
        <div className="bg-white rounded-xl shadow-xl p-8">
          <div className="flex gap-4 mb-6">
            <button 
              onClick={() => { setIsSignUp(false); setError(''); }} 
              className={`flex-1 py-2 font-semibold rounded-lg transition-colors ${!isSignUp ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              Login
            </button>
            <button 
              onClick={() => { setIsSignUp(true); setError(''); }} 
              className={`flex-1 py-2 font-semibold rounded-lg transition-colors ${isSignUp ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              Sign Up
            </button>
          </div>
          <div className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="Enter your name" 
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" 
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                onKeyPress={(e) => e.key === 'Enter' && handleSubmit()} 
                placeholder="Enter your email" 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                onKeyPress={(e) => e.key === 'Enter' && handleSubmit()} 
                placeholder="Enter your password" 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" 
              />
            </div>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
            <button 
              onClick={handleSubmit} 
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg"
            >
              {isSignUp ? 'Create Account' : 'Login'}
            </button>
          </div>
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-center text-sm text-gray-600">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button 
                onClick={() => { setIsSignUp(!isSignUp); setError(''); }} 
                className="text-purple-600 font-semibold hover:text-purple-700"
              >
                {isSignUp ? 'Login' : 'Sign up'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}