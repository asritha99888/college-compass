
import './ExploreOptions.css';
import { useNavigate } from 'react-router-dom';

function ExploreOptions() {
    const navigate = useNavigate();

    const handleExploreBranches = () => {
        navigate('/explore/branches');
    };

    const handleCollegeExplorer = () => {
        navigate('/explore/colleges');
    };

    const handleSkip = () => {
        navigate('/dashboard');
    };

    return (
        <div className="explore-options-container">
            <h1>Welcome to CollegeCompass!</h1>
            <p>What would you like to explore today?</p>

            <div className="explore-options">

                <div className="explore-option-card">
                    <h2>Explore Branches</h2>
                    <p>Discover engineering branches and career opportunities.</p>
                    <button onClick={handleExploreBranches}>
                        Explore Branches
                    </button>
                </div>

                <div className="explore-option-card">
                    <h2>College Explorer</h2>
                    <p>Discover and compare colleges.</p>
                    <button onClick={handleCollegeExplorer}>
                        Explore Colleges
                    </button>
                </div>

            </div>

            <button className="skip-button" onClick={handleSkip}>
                Skip for now
            </button>
        </div>
    );
}

export default ExploreOptions;
