

import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';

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
        college: <><path d="m2 9 10-6 10 6-10 6z" /><path d="M5 11v7m4-5v5m6-5v5m4-7v7M3 21h18M2 9h20" /></>,
        branch: <><circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="19" r="2.5" /><circle cx="19" cy="19" r="2.5" /><path d="M12 7.5v4m0 0H5v5m7-5h7v5" /></>,
        graduation: <><path d="m2 9 10-6 10 6-10 6z" /><path d="M6 12v5c4 3 8 3 12 0v-5m4-3v7" /></>,
        cutoff: <><path d="M4 20V12h4v8zm6 0V7h4v13zm6 0V3h4v17z" /></>,
        sparkle: <><path d="m12 2 2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" /><path d="m19 16 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" /></>,
        arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
        chat: <><path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.2A8.5 8.5 0 1 1 21 11.5z" /><path d="M8 11h.01M12 11h.01M16 11h.01" /></>,
    };

    return <svg {...common}>{paths[type]}</svg>;
}

function ExploreOptions() {
    const navigate = useNavigate();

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
            title: 'Selected Options',
            description: 'View and manage your preferred colleges and branches.',
            icon: 'graduation',
            path: '/selected-options',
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
        <DashboardLayout activePage="home">
            <section className="welcome-banner">
                <div className="welcome-content">
                    <p className="welcome-label">WELCOME TO</p>
                    <h1>CollegeCompass!</h1>
                    <p>
                        Your journey to discovering the right college,<br />
                        branch and career starts here.
                    </p>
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
                    <p>
                        Talk with our AI guide, discover your interests, understand your strengths
                        <br className="desktop-break" />
                        and explore possible career directions.
                    </p>
                </div>
                <button
                    className="ai-chat-button"
                    onClick={() => navigate('/ai-guide')}
                >
                    <Icon type="chat" /> Start Chat <Icon type="arrow" />
                </button>
            </section>
        </DashboardLayout>
    );
}

export default ExploreOptions;
