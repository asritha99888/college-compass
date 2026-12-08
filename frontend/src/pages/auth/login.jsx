import { useState } from 'react';
import './Login.css';
import { loginStudent } from '../../services/authServiceTemp.js';
function Login() {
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

            setMessage('Login successful! Welcome to CollegeCompass.');

        } catch (err) {

            setError(err.message || 'Login failed. Please try again.');

        } finally {

            setLoading(false);

        }
    }

    return (
        <div className="login-container">

            <div className="login-card">

                <h1>CollegeCompass</h1>

                <p>Welcome back! Please login to continue.</p>

                {error && (
                    <p className="error">{error}</p>
                )}

                {message && (
                    <p className="message">{message}</p>
                )}

                <form onSubmit={handleLogin}>

                    <label>User mail</label>

                    <input
                        type="email"
                        placeholder="user email id"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>

                    <input
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <div className="forgot-password">
                        <a href="/forgot-password">Forgot Password?</a>
                    </div>

                    <div className="register-link">
                        <p>
                            Don't have an account?{' '}
                            <a href="/register">Register here</a>
                        </p>
                    </div>

                    <button type="submit" disabled={loading}>
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                </form>

            </div>

        </div>
    );
}
export default Login;
