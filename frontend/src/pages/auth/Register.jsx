import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Register.css';
import {
  registerStudent,
  verifyEmailOTP,
} from '../../services/authServiceTemp.js';

function Register() {
  // Form information
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otp, setOtp] = useState('');

  // Page state
  const [step, setStep] = useState('register');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // STEP 1: Register student
  async function handleRegister(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    if (password !== confirmPassword) {
      setError('Passwords do not match!');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    try {
      setLoading(true);
      console.log('Registration details:', { email, fullName });
      console.log('Name being sent:', fullName.trim());
      await registerStudent(email, password, fullName.trim());
      setStep('verify');
      setMessage('OTP sent! Check your email.');

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // STEP 2: Verify OTP
  async function handleVerify(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    try {
      setLoading(true);

      await verifyEmailOTP(email, otp);

      setStep('success');
      setMessage('Registration completed successfully!');

      setTimeout(() => {
        navigate('/student-profile');
      }, 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-container">

      <div className="register-card">

        <h1>CollegeCompass</h1>
        <h2>Create Your Account</h2>

        {error && <p className="error">{error}</p>}
        {message && <p className="message">{message}</p>}

        {step === 'register' && (
          <form onSubmit={handleRegister}>

            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter your full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <label>Confirm Password</label>
            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) =>
                setConfirmPassword(e.target.value)
              }
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerify}>

            <p>Enter the OTP sent to {email}</p>

            <label>Email OTP</label>
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

          </form>
        )}

        {step === 'success' && (
          <div>
            <h2>Registration Successful!</h2>
            <p>Your email has been verified.</p>
            <p>You can now use your account.</p>
          </div>
        )}

      </div>

    </div>
  );
}

export default Register;
