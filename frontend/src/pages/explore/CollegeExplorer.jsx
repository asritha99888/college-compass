
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import './CollegeExplorer.css';

function CollegeExplorer() {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [instituteType, setInstituteType] = useState('All');

    return (
        <DashboardLayout activePage="home">
            <main className="college-explorer">
                <div className="college-heading">
                    <div>
                        <p className="college-eyebrow">EXPLORE</p>
                        <h1>College Explorer</h1>
                        <p className="college-subtitle">
                            Explore engineering colleges and discover the opportunities
                            they offer.
                        </p>
                    </div>

                    <div className="college-count">
                        <span>—</span>
                        <small>Colleges available</small>
                    </div>
                </div>

                <div className="college-controls">
                    <input
                        type="text"
                        placeholder="Search colleges by name or location..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <select
                        value={instituteType}
                        onChange={(event) => setInstituteType(event.target.value)}
                    >
                        <option value="All">All institute types</option>
                        <option value="IIT">IIT</option>
                        <option value="NIT">NIT</option>
                        <option value="IIIT">IIIT</option>
                        <option value="GFTI">GFTI</option>
                        <option value="Other">Other institutes</option>
                    </select>
                </div>

                <section className="college-results">
                    <div className="college-results-heading">
                        <h2>Engineering Colleges</h2>

                        <button
                            className="selected-options-button"
                            onClick={() => navigate('/selected-options')}
                        >
                            View Selected Options →
                        </button>
                    </div>

                    <div className="college-empty-state">
                        <div className="college-empty-icon">⌕</div>
                        <h3>College data connection is coming next</h3>
                        <p>
                            College information will appear here after we connect the
                            JoSAA college dataset through our API.
                        </p>
                    </div>
                </section>
            </main>
        </DashboardLayout>
    );
}

export default CollegeExplorer;
