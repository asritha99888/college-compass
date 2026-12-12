
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import DashboardLayout from '../../components/DashboardLayout';
import './SelectedOptions.css';

const API_BASE_URL =
    import.meta.env.VITE_JOSAA_API_URL || 'http://127.0.0.1:8000';

const INSTITUTE_TYPES = ['IIT', 'NIT', 'IIIT', 'GFTI'];

const INSTITUTE_LABELS = {
    IIT: 'IITs',
    NIT: 'NITs',
    IIIT: 'IIITs',
    GFTI: 'GFTIs',
};

function SelectedOptions() {
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [metadataLoading, setMetadataLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [message, setMessage] = useState('');
    const [metadataError, setMetadataError] = useState('');

    const [branches, setBranches] = useState([]);
    const [branchSearch, setBranchSearch] = useState('');

    const [selectedTypes, setSelectedTypes] = useState([]);
    const [selectedBranches, setSelectedBranches] = useState([]);

    // Load JoSAA academic programs.
    useEffect(() => {
        let isMounted = true;

        async function loadMetadata() {
            try {
                setMetadataLoading(true);
                setMetadataError('');

                const response = await fetch(
                    `${API_BASE_URL}/api/metadata`
                );

                if (!response.ok) {
                    throw new Error(
                        `Metadata request failed: ${response.status}`
                    );
                }

                const data = await response.json();

                if (!data.success || !Array.isArray(data.branches)) {
                    throw new Error(
                        data.error || 'Invalid metadata received from API.'
                    );
                }

                if (isMounted) {
                    setBranches(data.branches);
                }
            } catch (error) {
                if (isMounted) {
                    setMetadataError(error.message);
                }
            } finally {
                if (isMounted) {
                    setMetadataLoading(false);
                }
            }
        }

        loadMetadata();

        return () => {
            isMounted = false;
        };
    }, []);

    // Load saved student preferences.
    useEffect(() => {
        let isMounted = true;

        async function loadPreferences() {
            try {
                const {
                    data: { user },
                    error: userError,
                } = await supabase.auth.getUser();

                if (userError || !user) {
                    if (isMounted) {
                        setMessage('Please log in to view your preferences.');
                    }
                    return;
                }

                const { data, error } = await supabase
                    .from('student_preferences')
                    .select(
                        'selected_institute_types, selected_branches'
                    )
                    .eq('user_id', user.id)
                    .maybeSingle();

                if (error) {
                    throw error;
                }

                if (isMounted && data) {
                    setSelectedTypes(
                        (data.selected_institute_types || []).filter(
                            (type) => INSTITUTE_TYPES.includes(type)
                        )
                    );

                    setSelectedBranches(data.selected_branches || []);
                }
            } catch (error) {
                if (isMounted) {
                    setMessage(
                        `Could not load preferences: ${error.message}`
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadPreferences();

        return () => {
            isMounted = false;
        };
    }, []);

    // Select or deselect an institute category.
    function toggleInstituteType(type) {
        setSelectedTypes((current) =>
            current.includes(type)
                ? current.filter((item) => item !== type)
                : [...current, type]
        );
    }

    // Search academic programs.
    const filteredBranches = useMemo(() => {
        const search = branchSearch.trim().toLowerCase();

        return branches.filter((branch) =>
            branch.toLowerCase().includes(search)
        );
    }, [branches, branchSearch]);

    // Select or deselect a branch.
    function toggleBranch(branch) {
        setSelectedBranches((current) =>
            current.includes(branch)
                ? current.filter((item) => item !== branch)
                : [...current, branch]
        );
    }

    // Change branch preference order.
    function moveBranch(index, direction) {
        setSelectedBranches((current) => {
            const updated = [...current];
            const newIndex = index + direction;

            if (newIndex < 0 || newIndex >= updated.length) {
                return current;
            }

            [updated[index], updated[newIndex]] = [
                updated[newIndex],
                updated[index],
            ];

            return updated;
        });
    }

    // Save categories and branches to Supabase.
    async function savePreferences() {
        setSaving(true);
        setMessage('');

        try {
            const {
                data: { user },
                error: userError,
            } = await supabase.auth.getUser();

            if (userError || !user) {
                setMessage('Please log in before saving preferences.');
                return false;
            }

            const { error } = await supabase
                .from('student_preferences')
                .upsert(
                    {
                        user_id: user.id,
                        selected_institute_types: selectedTypes,
                        selected_branches: selectedBranches,
                        updated_at: new Date().toISOString(),
                    },
                    { onConflict: 'user_id' }
                );

            if (error) {
                throw error;
            }

            setMessage('Your preferences have been saved successfully!');
            return true;
        } catch (error) {
            setMessage(`Could not save preferences: ${error.message}`);
            return false;
        } finally {
            setSaving(false);
        }
    }

    // Save before opening the recommendations page.
    async function continueToRecommendations() {
        if (selectedTypes.length === 0) {
            setMessage('Please select at least one institute category.');
            return;
        }

        if (selectedBranches.length === 0) {
            setMessage('Please select at least one preferred branch.');
            return;
        }

        const saved = await savePreferences();

        if (!saved) {
            return;
        }

        navigate('/recommendations', {
            state: {
                instituteTypes: selectedTypes,
                branches: selectedBranches,
            },
        });
    }

    return (
        <DashboardLayout activePage="home">
            <main className="selected-options">

                <div className="selected-heading">
                    <p className="selected-eyebrow">
                        YOUR PREFERENCES
                    </p>

                    <h1>Choose Your Preferences</h1>

                    <p>
                        Select the institute categories and academic
                        programs you want in your JoSAA preference list.
                        We will find the matching colleges for you.
                    </p>
                </div>

                {/* API loading and error messages */}
                {metadataLoading && (
                    <p className="selection-empty">
                        Loading JoSAA academic programs...
                    </p>
                )}

                {metadataError && (
                    <div className="selection-empty">
                        <p>
                            Unable to load JoSAA data: {metadataError}
                        </p>
                        <p>
                            Check that your Python API server is running.
                        </p>
                    </div>
                )}

                {!metadataLoading && !metadataError && (
                    <p className="preference-help">
                        Loaded {branches.length} academic programs.
                    </p>
                )}

                {/* Institute category selection */}
                <section className="selection-section">
                    <div className="selection-title">
                        <div>
                            <span className="selection-number">01</span>
                            <h2>Institute Categories</h2>
                            <p>
                                Choose the types of institutes you want
                                to consider.
                            </p>
                        </div>

                        <span className="selection-count">
                            {selectedTypes.length} selected
                        </span>
                    </div>

                    <div className="institute-type-checkboxes">
                        {INSTITUTE_TYPES.map((type) => (
                            <label
                                key={type}
                                className="institute-type-checkbox"
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedTypes.includes(type)}
                                    onChange={() => toggleInstituteType(type)}
                                />

                                <span>{INSTITUTE_LABELS[type]}</span>
                            </label>
                        ))}
                    </div>
                </section>

                {/* Academic program selection */}
                <section className="selection-section">
                    <div className="selection-title">
                        <div>
                            <span className="selection-number">02</span>
                            <h2>Preferred Branches / Programs</h2>
                            <p>
                                Select your preferred programs and
                                arrange them in your priority order.
                            </p>
                        </div>

                        <span className="selection-count">
                            {selectedBranches.length} selected
                        </span>
                    </div>

                    <input
                        className="selection-search"
                        type="text"
                        placeholder="Search branches or programs..."
                        value={branchSearch}
                        onChange={(event) =>
                            setBranchSearch(event.target.value)
                        }
                        disabled={metadataLoading || !!metadataError}
                    />

                    <div className="selection-list">
                        {filteredBranches.map((branch) => (
                            <label
                                className="selection-item"
                                key={branch}
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedBranches.includes(branch)}
                                    onChange={() => toggleBranch(branch)}
                                    disabled={
                                        metadataLoading || !!metadataError
                                    }
                                />

                                <span>{branch}</span>
                            </label>
                        ))}

                        {!metadataLoading &&
                            !metadataError &&
                            filteredBranches.length === 0 && (
                                <p className="selection-empty">
                                    No academic programs found.
                                </p>
                            )}
                    </div>

                    {selectedBranches.length > 0 && (
                        <div className="selected-summary">
                            <h3>Your Branch Preference Order</h3>

                            <p className="preference-help">
                                Use the arrows to change your priority.
                            </p>

                            {selectedBranches.map((branch, index) => (
                                <div
                                    className="preference-item"
                                    key={branch}
                                >
                                    <span className="preference-rank">
                                        {index + 1}
                                    </span>

                                    <span className="preference-name">
                                        {branch}
                                    </span>

                                    <div className="preference-actions">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                moveBranch(index, -1)
                                            }
                                            disabled={index === 0}
                                            aria-label="Move branch up"
                                        >
                                            ↑
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                moveBranch(index, 1)
                                            }
                                            disabled={
                                                index ===
                                                selectedBranches.length - 1
                                            }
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

                {/* Footer */}
                <div className="selection-footer">
                    <p>
                        Your selections will be used to generate your
                        personalized JoSAA preference list.
                    </p>

                    <button
                        type="button"
                        className="continue-recommendations-button"
                        onClick={savePreferences}
                        disabled={
                            saving ||
                            loading ||
                            metadataLoading ||
                            !!metadataError
                        }
                    >
                        {saving ? 'Saving...' : 'Save Preferences'}
                    </button>

                    <button
                        type="button"
                        className="continue-recommendations-button"
                        onClick={continueToRecommendations}
                        disabled={
                            saving ||
                            loading ||
                            metadataLoading ||
                            !!metadataError
                        }
                    >
                        Generate My Recommendations →
                    </button>

                    {message && (
                        <p role="status">{message}</p>
                    )}
                </div>

            </main>
        </DashboardLayout>
    );
}

export default SelectedOptions;



