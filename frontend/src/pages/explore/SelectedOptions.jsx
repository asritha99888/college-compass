
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import './SelectedOptions.css';

const sampleColleges = [
    'IIT Madras',
    'IIT Bombay',
    'IIT Delhi',
    'NIT Trichy',
    'NIT Warangal',
];

const sampleBranches = [
    'Computer Science and Engineering',
    'Electronics and Communication Engineering',
    'Mathematics and Computing',
    'Artificial Intelligence and Data Science',
    'Electrical Engineering',
];

function SelectedOptions() {
    const navigate = useNavigate();

    const [collegeSearch, setCollegeSearch] = useState('');
    const [branchSearch, setBranchSearch] = useState('');
    const [selectedColleges, setSelectedColleges] = useState([]);
    const [selectedBranches, setSelectedBranches] = useState([]);

    const filteredColleges = sampleColleges.filter((college) =>
        college.toLowerCase().includes(collegeSearch.toLowerCase())
    );

    const filteredBranches = sampleBranches.filter((branch) =>
        branch.toLowerCase().includes(branchSearch.toLowerCase())
    );

    function toggleCollege(college) {
        setSelectedColleges((current) =>
            current.includes(college)
                ? current.filter((item) => item !== college)
                : [...current, college]
        );
    }

    function toggleBranch(branch) {
        setSelectedBranches((current) =>
            current.includes(branch)
                ? current.filter((item) => item !== branch)
                : [...current, branch]
        );
    }

    function moveBranch(index, direction) {
        setSelectedBranches((current) => {
            const updated = [...current];
            const newIndex = index + direction;

            if (newIndex < 0 || newIndex >= updated.length) return current;

            [updated[index], updated[newIndex]] = [
                updated[newIndex],
                updated[index],
            ];

            return updated;
        });
    }

    return (
        <DashboardLayout activePage="home">
            <main className="selected-options">
                <div className="selected-heading">
                    <p className="selected-eyebrow">YOUR PREFERENCES</p>
                    <h1>Selected Colleges and Branches</h1>
                    <p>
                        Choose the colleges and engineering branches you want to
                        consider for your recommendations.
                    </p>
                </div>

                {/* College Selection */}
                <section className="selection-section">
                    <div className="selection-title">
                        <div>
                            <span className="selection-number">01</span>
                            <h2>Selected Colleges</h2>
                            <p>Select the colleges you are interested in.</p>
                        </div>
                        <span className="selection-count">
                            {selectedColleges.length} selected
                        </span>
                    </div>

                    <input
                        className="selection-search"
                        type="text"
                        placeholder="Search colleges..."
                        value={collegeSearch}
                        onChange={(event) => setCollegeSearch(event.target.value)}
                    />

                    <div className="selection-list">
                        {filteredColleges.map((college) => (
                            <label className="selection-item" key={college}>
                                <input
                                    type="checkbox"
                                    checked={selectedColleges.includes(college)}
                                    onChange={() => toggleCollege(college)}
                                />
                                <span>{college}</span>
                            </label>
                        ))}
                        {filteredColleges.length === 0 && (
                            <p className="selection-empty">No colleges found.</p>
                        )}
                    </div>

                    {selectedColleges.length > 0 && (
                        <div className="selected-summary">
                            <h3>Your selected colleges</h3>
                            {selectedColleges.map((college) => (
                                <div className="selected-chip" key={college}>
                                    {college}
                                    <button
                                        type="button"
                                        onClick={() => toggleCollege(college)}
                                        aria-label={`Remove ${college}`}
                                    >
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Branch Selection */}
                <section className="selection-section">
                    <div className="selection-title">
                        <div>
                            <span className="selection-number">02</span>
                            <h2>Selected Branches</h2>
                            <p>Select branches and arrange them by preference.</p>
                        </div>
                        <span className="selection-count">
                            {selectedBranches.length} selected
                        </span>
                    </div>

                    <input
                        className="selection-search"
                        type="text"
                        placeholder="Search branches..."
                        value={branchSearch}
                        onChange={(event) => setBranchSearch(event.target.value)}
                    />

                    <div className="selection-list">
                        {filteredBranches.map((branch) => (
                            <label className="selection-item" key={branch}>
                                <input
                                    type="checkbox"
                                    checked={selectedBranches.includes(branch)}
                                    onChange={() => toggleBranch(branch)}
                                />
                                <span>{branch}</span>
                            </label>
                        ))}
                        {filteredBranches.length === 0 && (
                            <p className="selection-empty">No branches found.</p>
                        )}
                    </div>

                    {selectedBranches.length > 0 && (
                        <div className="selected-summary">
                            <h3>Branch preference order</h3>
                            <p className="preference-help">
                                Use the arrows to change your preference priority.
                            </p>

                            {selectedBranches.map((branch, index) => (
                                <div className="preference-item" key={branch}>
                                    <span className="preference-rank">{index + 1}</span>
                                    <span className="preference-name">{branch}</span>

                                    <div className="preference-actions">
                                        <button
                                            type="button"
                                            onClick={() => moveBranch(index, -1)}
                                            disabled={index === 0}
                                            aria-label="Move branch up"
                                        >
                                            ↑
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveBranch(index, 1)}
                                            disabled={index === selectedBranches.length - 1}
                                            aria-label="Move branch down"
                                        >
                                            ↓
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => toggleBranch(branch)}
                                            aria-label={`Remove ${branch}`}
                                        >
                                            ×
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
                <div className="selection-footer">
                    <p>
                        Your selections are temporary until we connect database storage.
                    </p>

                    <button
                        type="button"
                        className="continue-recommendations-button"
                        onClick={() =>
                            navigate('/recommendations', {
                                state: {
                                    colleges: selectedColleges,
                                    branches: selectedBranches,
                                },
                            })
                        }
                    >
                        Continue to My Recommendations →
                    </button>
                </div>
            </main>
        </DashboardLayout>
    );
}

export default SelectedOptions;
