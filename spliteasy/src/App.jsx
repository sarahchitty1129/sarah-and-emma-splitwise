import React, { useState } from 'react';
import LoginPage from './components/LoginPage';
import SplitCalculator from './components/SplitCalculator';

function App() {
  const [user, setUser] = useState(null);

  return user ? <SplitCalculator user={user} onLogout={() => setUser(null)} /> : <LoginPage onLogin={setUser} />;
}

export default App;