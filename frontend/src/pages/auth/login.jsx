import './Login.css';
function Login() {
    return (
        <div className="login-container">

            <div className="login-card">

                <h1>CollegeCompass</h1>
                <p>Welcome back! Please login to continue.</p>

                <form>

                    <label>User mail</label>
                    <input
                        type="email"
                        placeholder="user email id"
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter password"
                        required
                    />

                    <div className="forgot-password">
                        <a href="#">Forgot Password?</a>
                    </div>

                    <button type="submit">
                        Login
                    </button>

                </form>

            </div>

        </div>
    );
}

export default Login;