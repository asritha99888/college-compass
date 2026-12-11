
import './DashboardLayout.css';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

function Icon({ type }) {
    const common = {
        width: 21,
        height: 21,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
    };

    const paths = {
        home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9" /><path d="M9 21v-8h6v8" /></>,
        saved: <path d="M6 3h12v18l-6-4-6 4z" />,
        profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
        settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.5.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.5-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.5.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.7z" /></>,
        graduation: <><path d="m2 9 10-6 10 6-10 6z" /><path d="M6 12v5c4 3 8 3 12 0v-5m4-3v7" /></>,
        logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
        bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    };

    return <svg {...common}>{paths[type]}</svg>;
}

function DashboardLayout({ children, activePage = 'home' }) {
    const navigate = useNavigate();
    const [studentName, setStudentName] = useState('Student');

    useEffect(() => {
        async function fetchStudentName() {
            const { data: { user }, error } = await supabase.auth.getUser();

            if (error) {
                console.error('Error fetching student:', error.message);
                return;
            }

            const name = user?.user_metadata?.full_name;

            if (name) {
                setStudentName(name);
            }
        }

        fetchStudentName();
    }, []);

    const navItems = [
        { label: 'Home', icon: 'home', page: 'home', path: '/explore' },
        { label: 'Saved', icon: 'saved', page: 'saved', path: '/saved' },
        { label: 'Profile', icon: 'profile', page: 'profile', path: '/profile' },
        { label: 'Settings', icon: 'settings', page: 'settings', path: '/settings' },
    ];

    return (
        <div className="dashboard">
            <aside className="dashboard-sidebar">
                <div className="brand">
                    <div className="brand-compass">
                        <svg viewBox="0 0 48 48" fill="none">
                            <circle cx="24" cy="24" r="19" stroke="currentColor" strokeWidth="1.8" />
                            <path d="M24 7V11 M41 24H37 M24 41V37 M7 24H11"
                                stroke="currentColor" strokeWidth="1.5" />
                            <path d="M24 8L29 24L24 21L19 24L24 8Z" fill="currentColor" />
                            <path d="M24 40L19 24L24 27L29 24L24 40Z" fill="#9BB8DF" />
                            <circle cx="24" cy="24" r="2" fill="currentColor" />
                        </svg>
                    </div>
                    <span>College<span>Compass</span></span>
                </div>

                <nav className="sidebar-nav">
                    {navItems.map((item) => (
                        <button
                            key={item.page}
                            className={`nav-item ${activePage === item.page ? 'active' : ''}`}
                            onClick={() => navigate(item.path)}
                        >
                            <Icon type={item.icon} />
                            {item.label}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="motivation-card">
                        <Icon type="graduation" />
                        <h3>Dream Big,<br />Plan Smart!</h3>
                        <div className="motivation-line" />
                    </div>

                    <button
                        className="logout-button"
                        onClick={() => navigate('/login')}
                    >
                        <Icon type="logout" /> Logout
                    </button>
                </div>
            </aside>

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div className="header-spacer" />

                    <button className="notification-button" aria-label="Notifications">
                        <Icon type="bell" />
                    </button>

                    <button
                        className="profile-button"
                        onClick={() => navigate('/profile')}
                    >
                        <span className="profile-avatar">
                            {studentName.charAt(0).toUpperCase()}
                        </span>
                        <span>{studentName}</span>
                        <span className="profile-chevron">⌄</span>
                    </button>
                </header>

                {children}
            </main>
        </div>
    );
}

export default DashboardLayout;
