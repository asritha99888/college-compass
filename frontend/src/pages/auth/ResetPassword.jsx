

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

function ResetPassword() {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [sessionValid, setSessionValid] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let mounted = true;

        async function checkSession() {
            const { data, error } = await supabase.auth.getSession();

            if (!mounted) return;

            if (error || !data.session) {
                setSessionValid(false);
            } else {
                setSessionValid(true);
            }

            setCheckingSession(false);
        }

        checkSession();

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
            if (!mounted) return;

            if (
                event === 'PASSWORD_RECOVERY' ||
                (event === 'SIGNED_IN' && session)
            ) {
                setSessionValid(true);
            }

            if (!session) {
                setSessionValid(false);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    async function handleSubmit(event) {
        event.preventDefault();
        setMessage('');
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        if (password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }

        try {
            setLoading(true);

            const { data } = await supabase.auth.getSession();

            if (!data.session) {
                setSessionValid(false);
                throw new Error(
                    'Your reset link is invalid or expired. Please request a new one.'
                );
            }

            const { error } = await supabase.auth.updateUser({
                password,
            });

            if (error) throw error;

            setMessage('Password updated successfully! You can now log in.');
            setPassword('');
            setConfirmPassword('');
        } catch (err) {
            setError(err.message || 'Unable to update password.');
        } finally {
            setLoading(false);
        }
    }

    if (checkingSession) {
        return (
            <div className="login-container">
                <div className="login-card">
                    <h1>Reset Password</h1>
                    <p>Verifying your reset link...</p>
                </div>
            </div>
        );
    }

    if (!sessionValid) {
        return (
            <div className="login-container">
                <div className="login-card">
                    <h1>Reset Password</h1>
                    <p className="error">
                        Your reset link is invalid or expired.
                        Please request a new password reset link.
                    </p>
                    <a href="/forgot-password">Request a new reset link</a>
                </div>
            </div>
        );
    }

    return (
        <div className="login-container">
            <div className="login-card">
                <h1>Reset Password</h1>
                <p>Enter your new password below.</p>

                {error && <p className="error">{error}</p>}
                {message && <p className="message">{message}</p>}

                {!message && (
                    <form onSubmit={handleSubmit}>
                        <label>New Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter new password"
                            required
                        />

                        <label>Confirm New Password</label>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Update Password'}
                        </button>
                    </form>
                )}

                {message && <p><a href="/login">Go to Login</a></p>}
            </div>
        </div>
    );
}

export default ResetPassword;
