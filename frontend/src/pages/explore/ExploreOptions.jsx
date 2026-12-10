
import './ExploreOptions.css';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
function Icon({ type }) {
    const common = {
        width: 30,
        height: 30,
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
        college: <><path d="m2 9 10-6 10 6-10 6z" /><path d="M5 11v7m4-5v5m6-5v5m4-7v7M3 21h18M2 9h20" /></>,
        branch: <><circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" /><path d="M12 7.5v4m0 0H5v5m7-5h7v5" /></>,
        graduation: <><path d="m2 9 10-6 10 6-10 6z" /><path d="M6 12v5c4 3 8 3 12 0v-5m4-3v7" /></>,
        cutoff: <><path d="M4 20V12h4v8zm6 0V7h4v13zm6 0V3h4v17z" /></>,
        sparkle: <><path d="m12 2 2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" /><path d="m19 16 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" /></>,
        arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
        logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
        bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
        chat: <><path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.2A8.5 8.5 0 1 1 21 11.5z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></>,
    };

    return <svg {...common}>{paths[type]}</svg>;
}

function ExploreOptions() {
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

    const features = [
        {
            title: 'College Explorer',
            description: 'Discover colleges, compare facilities and save your preferred institutes.',
            icon: 'college',
            path: '/explore/colleges',
        },
        {
            title: 'Branch Explorer',
            description: 'Explore engineering branches and save your interests.',
            icon: 'branch',
            path: '/explore/branches',
        },
        {
            title: 'My Recommendations',
            description: 'Generate a personalized college and branch list.',
            icon: 'graduation',
            path: '/recommendations',
        },
        {
            title: 'JoSAA Cutoffs',
            description: 'Explore previous-year opening and closing ranks.',
            icon: 'cutoff',
            path: '/josaa-cutoffs',
        },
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
                            {/* Large north-pointing needle */}
                            <path
                                d="M24 8L29 24L24 21L19 24L24 8Z"
                                fill="currentColor"
                            />

                            {/* Large south-pointing needle */}
                            <path
                                d="M24 40L19 24L24 27L29 24L24 40Z"
                                fill="#9BB8DF"
                            />
                            <circle cx="24" cy="24" r="2" fill="currentColor" />
                        </svg>
                    </div>
                    <span>College<span>Compass</span></span>
                </div>

                <nav className="sidebar-nav">
                    <button className="nav-item active" onClick={() => navigate('/explore')}>
                        <Icon type="home" /> Home
                    </button>
                    <button className="nav-item" onClick={() => navigate('/saved')}>
                        <Icon type="saved" /> Saved
                    </button>
                    <button className="nav-item" onClick={() => navigate('/profile')}>
                        <Icon type="profile" /> Profile
                    </button>
                    <button className="nav-item" onClick={() => navigate('/settings')}>
                        <Icon type="settings" /> Settings
                    </button>
                </nav>

                <div className="sidebar-bottom">
                    <div className="motivation-card">
                        <Icon type="graduation" />
                        <h3>Dream Big,<br />Plan Smart!</h3>
                        <div className="motivation-line" />
                    </div>

                    <button className="logout-button" onClick={() => navigate('/login')}>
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
                    <button className="profile-button" onClick={() => navigate('/profile')}>
                        <span className="profile-avatar">
                            {studentName.charAt(0).toUpperCase()}
                        </span>
                        <span>{studentName}</span>
                        <span className="profile-chevron">⌄</span>
                    </button>
                </header>

                <section className="welcome-banner">
                    <div className="welcome-content">
                        <p className="welcome-label">WELCOME TO</p>
                        <h1>CollegeCompass!</h1>
                        <p>Your journey to discovering the right college,<br />
                            branch and career starts here.</p>
                        <div className="welcome-underline" />
                    </div>
                    <div className="welcome-campus" />
                </section>

                <section className="explore-section">
                    <h2 className="section-title">
                        <span className="section-accent" />
                        What would you like to explore?
                    </h2>

                    <div className="feature-grid">
                        {features.map((feature) => (
                            <button
                                className="feature-card"
                                key={feature.title}
                                onClick={() => navigate(feature.path)}
                            >
                                <span className="feature-icon">
                                    <Icon type={feature.icon} />
                                </span>
                                <span className="feature-copy">
                                    <strong>{feature.title}</strong>
                                    <span>{feature.description}</span>
                                </span>
                                <span className="feature-arrow">
                                    <Icon type="arrow" />
                                </span>
                            </button>
                        ))}
                    </div>
                </section>

                <section className="ai-guide-card">
                    <div className="ai-sparkles">
                        <Icon type="sparkle" />
                    </div>
                    <div className="ai-guide-content">
                        <div className="ai-title-row">
                            <h2>AI Interest Guide</h2>
                            <span className="ai-badge">AI Powered</span>
                        </div>
                        <p>Talk with our AI guide, discover your interests, understand your strengths<br className="desktop-break" />
                            and explore possible career directions.</p>
                    </div>
                    <button className="ai-chat-button" onClick={() => navigate('/ai-guide')}>
                        <Icon type="chat" /> Start Chat <Icon type="arrow" />
                    </button>
                </section>
            </main>
        </div>
    );
}

export default ExploreOptions;


