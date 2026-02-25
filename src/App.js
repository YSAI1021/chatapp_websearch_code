import { useState } from 'react';
import Auth from './components/Auth';
import Chat from './components/Chat';
import YouTubeChannelDownload from './components/YouTubeChannelDownload';
import './App.css';

function App() {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('chatapp_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return typeof raw === 'string' ? { username: raw, firstName: null, lastName: null } : null;
    }
  });

  const [activeTab, setActiveTab] = useState('chat');

  const handleLogin = (userObj) => {
    const u = userObj && typeof userObj === 'object'
      ? { username: userObj.username, firstName: userObj.firstName || null, lastName: userObj.lastName || null }
      : { username: userObj, firstName: null, lastName: null };
    localStorage.setItem('chatapp_user', JSON.stringify(u));
    setUser(u);
  };

  const handleLogout = () => {
    localStorage.removeItem('chatapp_user');
    setUser(null);
  };

  if (user) {
    return (
      <div className="app-authenticated">
        <header className="app-tabs">
          <div className="app-tabs-left">
            <button
              type="button"
              className={`app-tab ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              Chat
            </button>
            <button
              type="button"
              className={`app-tab ${activeTab === 'youtube' ? 'active' : ''}`}
              onClick={() => setActiveTab('youtube')}
            >
              YouTube Channel Download
            </button>
          </div>
          <button type="button" className="app-logout" onClick={handleLogout}>
            Log out
          </button>
        </header>
        {activeTab === 'chat' && <Chat user={user} onLogout={handleLogout} />}
        {activeTab === 'youtube' && <YouTubeChannelDownload />}
      </div>
    );
  }
  return <Auth onLogin={handleLogin} />;
}

export default App;
