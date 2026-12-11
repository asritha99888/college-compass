
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import './MyRecommendations.css';

const initialRecommendations = [
    {
        id: 1,
        college: 'Sample College A',
        branch: 'Computer Science and Engineering',
    },
    {
        id: 2,
        college: 'Sample College B',
        branch: 'Electronics and Communication Engineering',
    },
    {
        id: 3,
        college: 'Sample College C',
        branch: 'Mathematics and Computing',
    },
];

function MyRecommendations() {
    const location = useLocation();
    const navigate = useNavigate();

    const colleges = location.state?.colleges || [];
    const branches = location.state?.branches || [];

    const generatedRecommendations = colleges.flatMap((college, collegeIndex) =>
        branches.map((branch, branchIndex) => ({
            id: `${collegeIndex}-${branchIndex}`,
            college,
            branch,
        }))
    );

    const [recommendations, setRecommendations] =
        useState(generatedRecommendations);

    const [originalRecommendations, setOriginalRecommendations] =
        useState(generatedRecommendations);

    const [editing, setEditing] = useState(false);
    function moveItem(index, direction) {
        setRecommendations((current) => {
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

    function removeItem(id) {
        setRecommendations((current) =>
            current.filter((item) => item.id !== id)
        );
    }

    function saveChanges() {
        setOriginalRecommendations(recommendations);
        setEditing(false);
    }

    function discardChanges() {
        setRecommendations(originalRecommendations);
        setEditing(false);
    }

    return (
        <DashboardLayout activePage="home">
            <main className="recommendations-page">
                {(colleges.length === 0 || branches.length === 0) && (
                    <div className="recommendation-empty">
                        <h3>Select colleges and branches first</h3>
                        <p>
                            Choose at least one college and one branch to see
                            their combinations here.
                        </p>
                        <button onClick={() => navigate('/selected-options')}>
                            Go to Selected Options
                        </button>
                    </div>
                )}
                <div className="recommendations-heading">
                    <p className="recommendations-eyebrow">YOUR RESULTS</p>
                    <h1>My Recommendations</h1>
                    <p>
                        Your personalized college and branch combinations,
                        arranged according to your preferences.
                    </p>
                </div>

                <div className="recommendations-toolbar">
                    <div>
                        <h2>Your Ranked List</h2>
                        <p>Higher positions represent stronger preferences.</p>
                    </div>

                    {!editing ? (
                        <button
                            className="recommendation-edit-btn"
                            onClick={() => setEditing(true)}
                            disabled={recommendations.length === 0}
                        >
                            Edit List
                        </button>
                    ) : (
                        <div className="recommendation-edit-actions">
                            <button onClick={discardChanges}>
                                Discard
                            </button>
                            <button onClick={saveChanges}>
                                Save Changes
                            </button>
                        </div>
                    )}
                </div>

                <div className="recommendation-list">
                    {colleges.length === 0 || branches.length === 0 ? (
                        <div className="recommendation-empty">
                            <h3>No recommendations available</h3>
                            <p>
                                Your college and branch combinations will appear
                                here after generating your recommendations.
                            </p>
                        </div>
                    ) : (
                        recommendations.map((item, index) => (
                            <article className="recommendation-card" key={item.id}>
                                <div className="recommendation-rank">
                                    {index + 1}
                                </div>

                                <div className="recommendation-details">
                                    <h3>{item.college}</h3>
                                    <p>{item.branch}</p>

                                    <div className="recommendation-metrics">
                                        <span>Interest match: Pending</span>
                                        <span>Admission chance: Not available</span>
                                    </div>
                                </div>

                                {editing && (
                                    <div className="recommendation-actions">
                                        <button
                                            onClick={() => moveItem(index, -1)}
                                            disabled={index === 0}
                                            aria-label="Move up"
                                        >
                                            ↑
                                        </button>

                                        <button
                                            onClick={() => moveItem(index, 1)}
                                            disabled={index === recommendations.length - 1}
                                            aria-label="Move down"
                                        >
                                            ↓
                                        </button>

                                        <button
                                            onClick={() => removeItem(item.id)}
                                            aria-label="Remove recommendation"
                                        >
                                            ×
                                        </button>
                                    </div>
                                )}
                            </article>
                        ))
                    )}
                </div>

                <p className="recommendation-note">
                    Demo data only. Actual recommendations and calculated
                    scores will be connected later.
                </p>
            </main>
        </DashboardLayout>
    );
}

export default MyRecommendations;
