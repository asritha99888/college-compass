import './login.css';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginStudent } from '../../services/authServiceTemp.js';

function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    async function handleLogin(event) {
        event.preventDefault();

        setError('');
        setMessage('');

        try {
            setLoading(true);

            const data = await loginStudent(email, password);

            console.log('Logged in user:', data.user);

            // Navigate to Student Profile after successful login
            navigate('/student-profile');

        } catch (err) {
            setError(err.message || 'Login failed. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-container">
            <div className="login-card">

                <a href="/" className="home-pill-btn">
                    ← Home
                </a>

                <h1 className="login-title">SIGN IN</h1>

                {error && <div className="error-banner">{error}</div>}
                {message && <div className="success-banner">{message}</div>}

                <form onSubmit={handleLogin} className="login-form">

                    <div className="input-group">
                        <label htmlFor="email">Username / Email</label>

                        <input
                            id="email"
                            type="email"
                            placeholder="Enter your CollegeCompass email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="password">Password</label>

                        <input
                            id="password"
                            type="password"
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="signin-btn"
                        disabled={loading}
                    >
                        {loading ? 'SIGNING IN...' : 'SIGN IN'}
                    </button>

                </form>

                <div className="login-footer">

                    <a href="/forgot-password" className="footer-link">
                        Forgot Password?
                    </a>

                    <a href="/register" className="footer-link">
                        Don't Have an Account?
                    </a>

                </div>

            </div>
        </div>
    );
}

export default Login;