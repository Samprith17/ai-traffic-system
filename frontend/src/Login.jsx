import { useState } from 'react';

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username === 'admin' && password === 'admin') {
      onLogin();
    } else {
      setError('Invalid credentials (use admin/admin)');
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100vw',
      margin: 0,
      padding: 0
    }}>
      <div className="neu-card" style={{
        padding: '50px 40px',
        width: '400px',
        textAlign: 'center',
      }}>
        <div style={{
          width: '80px',
          height: '80px',
          margin: '0 auto 20px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '40px'
        }} className="neu-card">
          🚦
        </div>
        <h2 style={{ margin: '0 0 30px 0', fontSize: '28px', fontWeight: '700', color: 'var(--accent-blue)' }}>AI Traffic Management</h2>

        {error && <div style={{ color: 'var(--accent-red)', marginBottom: '15px', fontSize: '14px', fontWeight: 'bold' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <input
            type="text"
            placeholder="Username (admin)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="neu-input"
          />
          <input
            type="password"
            placeholder="Password (admin)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="neu-input"
          />
          <button
            type="submit"
            className="neu-button"
            style={{
              marginTop: '20px',
              padding: '15px',
              fontSize: '16px',
              color: 'var(--accent-blue)',
            }}
          >
            Log In securely
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
