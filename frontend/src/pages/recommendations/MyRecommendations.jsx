

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import DashboardLayout from '../../components/DashboardLayout';
import './MyRecommendations.css';

const API_BASE_URL = 'http://127.0.0.1:5001';

function getEligibility(item) {
    if (item.validYearCount < 2) {
        return 'Insufficient Data';
    }

    if (!Number.isFinite(Number(item.hfr))) {
        return 'Unavailable';
    }

    if (item.hfr >= 70) {
        return 'Strong';
    }

    if (item.hfr >= 30) {
        return 'Moderate';
    }

    return 'Low';
}
function getInstituteName(item) {
    return item.institute || item.college || 'Unknown Institute';
}

function getEligibilityClass(item) {
    const eligibility = getEligibility(item);

    if (eligibility === 'Strong') return 'eligibility-high';
    if (eligibility === 'Moderate') return 'eligibility-moderate';
    if (eligibility === 'Low') return 'eligibility-low';

    return 'eligibility-unavailable';
}

function MyRecommendations() {
    const [savedRecommendations, setSavedRecommendations] = useState([]);
    const [draftRecommendations, setDraftRecommendations] = useState([]);

    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [hasSavedList, setHasSavedList] = useState(false);
    const [isDraft, setIsDraft] = useState(false);

    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const loadRecommendations = useCallback(async (forceGenerate = false) => {
        setLoading(true);
        setError('');
        setNotice('');

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error('Please log in.');

            const { data: profile, error: profileError } =
                await supabase
                    .from('student_profiles')
                    .select('*')
                    .eq('id', user.id)
                    .single();

            if (profileError) throw profileError;

            const { data: preferences, error: preferencesError } =
                await supabase
                    .from('student_preferences')
                    .select('*')
                    .eq('user_id', user.id)
                    .maybeSingle();

            if (preferencesError) throw preferencesError;

            if (!preferences) {
                throw new Error('Please select your branches and institute types first.');
            }

            const savedChoices = Array.isArray(preferences.selected_colleges)
                ? preferences.selected_colleges
                : [];

            // Restore saved list unless regeneration was requested.
            // Check whether saved recommendations use the current data format.
            const hasCurrentFormat = savedChoices.length > 0 &&
                savedChoices.every(item =>
                    item &&
                    typeof item.institute === 'string' &&
                    typeof item.branch === 'string' &&
                    typeof item.validYearCount === 'number' &&
                    typeof item.recommendationGroup === 'string'
                );

            // Restore only if saved recommendations use the current format.
            if (!forceGenerate && hasCurrentFormat) {

                const restoredChoices = savedChoices.map((item, index) => ({
                    ...item,
                    id: item.id || `saved-${index}`,
                }));

                setSavedRecommendations(restoredChoices);
                setDraftRecommendations(restoredChoices);
                setHasSavedList(true);
                setIsDraft(false);
                setNotice('Your saved preference list has been restored.');
                return;
            }



            const hasLegacySavedChoices = savedChoices.length > 0 && !hasCurrentFormat;

            // Generate a new draft.
            const instituteTypes =
                preferences.selected_institute_types || [];

            const branches = preferences.selected_branches || [];

            if (!instituteTypes.length || !branches.length) {
                throw new Error('Please select institute types and branches first.');
            }

            if (!profile.jee_main_rank && !profile.jee_advanced_rank) {
                throw new Error('Please add your JEE rank in your profile.');
            }

            if (!profile.state_code_of_eligibility) {
                throw new Error('Please add your State Code of Eligibility.');
            }

            const params = new URLSearchParams();

            if (profile.jee_main_rank) {
                params.set('jee_main_rank', profile.jee_main_rank);
            }

            if (profile.jee_advanced_rank) {
                params.set('jee_advanced_rank', profile.jee_advanced_rank);
            }
            // JEE Main category ranks
            const mainCategoryRanks = [
                'jee_main_ews_rank',
                'jee_main_obc_ncl_rank',
                'jee_main_sc_rank',
                'jee_main_st_rank',
            ];

            // JEE Advanced category ranks
            const advancedCategoryRanks = [
                'jee_advanced_ews_rank',
                'jee_advanced_obc_ncl_rank',
                'jee_advanced_sc_rank',
                'jee_advanced_st_rank',
            ];

            [...mainCategoryRanks, ...advancedCategoryRanks].forEach(field => {
                if (profile[field]) {
                    params.set(field, profile[field]);
                }
            });

            params.set('category', profile.category);
            params.set('gender', profile.gender);

            params.set(
                'state_code_of_eligibility',
                profile.state_code_of_eligibility
            );

            params.set('institute_types', instituteTypes.join(','));
            params.set('branches', branches.join('|'));

            const response = await fetch(
                `${API_BASE_URL}/api/recommendations?${params.toString()}`
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || 'Unable to generate recommendations.'
                );
            }

            // Deduplicate institute + branch combinations.
            const uniqueChoices = [];
            const seen = new Set();

            (result.recommendations || []).forEach((item, index) => {
                const key = `${getInstituteName(item)}|${item.branch}`;

                if (seen.has(key)) return;

                seen.add(key);

                uniqueChoices.push({
                    ...item,
                    id: `draft-${index}-${key}`,
                });
            });

            setDraftRecommendations(uniqueChoices);
            setIsDraft(true);

            if (!forceGenerate) {
                setSavedRecommendations(savedChoices);
                setHasSavedList(savedChoices.length > 0);
            }

            setNotice(
                hasLegacySavedChoices
                    ? `${uniqueChoices.length} fresh recommendations generated. Your older saved list remains unchanged until you save this draft.`
                    : `${uniqueChoices.length} recommendations generated as a draft.`
            );

        } catch (err) {
            console.error('Recommendations error:', err);

            if (err instanceof TypeError && err.message === 'Failed to fetch') {
                setError(
                    'We couldn’t connect to the recommendation server. Please make sure the backend is running and try again. Your saved preference list is safe.'
                );
            } else {
                setError(
                    err.message || 'Unable to load recommendations. Please try again.'
                );
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRecommendations();
    }, [loadRecommendations]);

    // Move choices up or down.
    function moveItem(index, direction) {
        const updated = [...draftRecommendations];
        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= updated.length) return;

        [updated[index], updated[newIndex]] =
            [updated[newIndex], updated[index]];

        setDraftRecommendations(updated);
        setIsDraft(true);
    }

    // Remove a choice from the draft.
    function removeItem(id) {
        setDraftRecommendations(previous =>
            previous.filter(item => item.id !== id)
        );

        setIsDraft(true);
    }

    // Save the current draft to Supabase.
    async function saveChanges() {
        if (!draftRecommendations.length) {
            setError('Your preference list cannot be empty.');
            return;
        }

        setSaving(true);
        setError('');

        try {
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) throw new Error('Please log in.');

            const finalList = draftRecommendations.map(
                ({ id, ...item }) => item
            );

            const { error: saveError } = await supabase
                .from('student_preferences')
                .update({
                    selected_colleges: finalList,
                    updated_at: new Date().toISOString(),
                })
                .eq('user_id', user.id);

            if (saveError) throw saveError;

            setSavedRecommendations(draftRecommendations);
            setHasSavedList(true);
            setIsDraft(false);
            setEditing(false);

            setNotice('Your final preference list has been saved.');

        } catch (err) {
            console.error('Save error:', err);
            setError(err.message || 'Unable to save your preference list.');
        } finally {
            setSaving(false);
        }
    }

    // Discard draft and restore the saved list.

    async function discardChanges() {
        setLoading(true);
        setError('');

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error('Please log in.');

            const { data: preferences, error: preferencesError } =
                await supabase
                    .from('student_preferences')
                    .select('selected_colleges')
                    .eq('user_id', user.id)
                    .maybeSingle();

            if (preferencesError) throw preferencesError;

            const savedChoices = Array.isArray(preferences?.selected_colleges)
                ? preferences.selected_colleges
                : [];

            const restoredChoices = savedChoices.map((item, index) => ({
                ...item,
                id: item.id || `saved-${index}`,
            }));

            setSavedRecommendations(restoredChoices);
            setDraftRecommendations(restoredChoices);
            setHasSavedList(restoredChoices.length > 0);
            setIsDraft(false);
            setEditing(false);

            setNotice('Your saved preference list has been restored.');

        } catch (err) {
            console.error('Discard error:', err);
            setError(err.message || 'Unable to restore your saved list.');
        } finally {
            setLoading(false);
        }
    }


    // Explicit regeneration.
    async function handleRegenerate() {
        const confirmed = window.confirm(
            'Generate new recommendations? Your saved preference list will remain unchanged until you save the new draft.'
        );

        if (!confirmed) return;

        setEditing(false);
        await loadRecommendations(true);
    }

    return (
        <DashboardLayout activePage="home">
            <main className="recommendations-page">

                <header className="recommendations-heading">
                    <span className="recommendations-eyebrow">
                        COLLEGE COMPASS
                    </span>

                    <h1>My Recommendations</h1>

                    <p>
                        Review and arrange your preferred colleges
                        and academic branches in your desired order.
                    </p>
                </header>

                <section className="recommendations-toolbar">
                    <div>
                        <h2>Your JoSAA Preference List</h2>

                        <p>
                            {draftRecommendations.length} choices
                            {' - '}
                            {isDraft ? 'Unsaved draft' : 'Saved list'}
                        </p>
                    </div>

                    <div className="recommendation-edit-actions">

                        <button
                            className="recommendation-edit-btn"
                            onClick={handleRegenerate}
                            disabled={loading || saving || editing}
                        >
                            Regenerate
                        </button>

                        {!editing ? (
                            <button
                                className="recommendation-edit-btn"
                                onClick={() => setEditing(true)}
                                disabled={
                                    loading ||
                                    draftRecommendations.length === 0
                                }
                            >
                                Edit List
                            </button>
                        ) : (
                            <>
                                <button
                                    onClick={discardChanges}
                                    disabled={saving}
                                >
                                    Discard
                                </button>

                                <button
                                    onClick={saveChanges}
                                    disabled={saving}
                                >
                                    {saving ? 'Saving...' : 'Save List'}
                                </button>
                            </>
                        )}

                    </div>
                </section>

                {error && (
                    <div className="recommendation-error" role="alert">
                        <strong>Recommendations temporarily unavailable</strong>
                        <p>{error}</p>
                    </div>
                )}
                {notice && (
                    <div className="recommendation-notice">
                        {notice}
                    </div>
                )}

                {loading ? (
                    <div className="recommendation-empty">
                        Loading recommendations...
                    </div>
                ) : draftRecommendations.length === 0 ? (
                    <div className="recommendation-empty">
                        <h3>No recommendations available yet</h3>
                        <p>
                            We couldn't find recommendations matching your current
                            profile and selected preferences.
                        </p>
                        <p>
                            Check your JEE ranks, category, gender, state eligibility,
                            and selected branches. Then try generating recommendations again.
                        </p>
                    </div>
                ) : (
                    <div className="recommendation-list">    {draftRecommendations.map((item, index) => {
                        const reputationScore = item.reputation?.reputationScore;
                        const hasReputation =
                            item.reputation?.available === true &&
                            Number.isFinite(reputationScore);

                        const hasHFR =
                            item.hfr !== null &&
                            item.hfr !== undefined &&
                            Number.isFinite(Number(item.hfr));

                        const trend = item.trend?.label || 'Unavailable';
                        const validYears = item.validYearCount ?? 0;

                        const group =
                            item.recommendationGroup === 'historically_attainable'
                                ? 'Historically Attainable'
                                : 'Ambitious';

                        return (
                            <article
                                className="recommendation-card"
                                key={item.id}
                            >
                                <div className="recommendation-rank">
                                    {index + 1}
                                </div>

                                <div className="recommendation-details">

                                    <h3>{getInstituteName(item)}</h3>

                                    <p className="recommendation-branch">
                                        {item.branch || 'Branch unavailable'}
                                    </p>

                                    <div className="recommendation-metrics">
                                        <span>{item.instituteType || 'Institute type unavailable'}</span>
                                        <span>Quota: {item.quota || 'N/A'}</span>
                                        <span>Category: {item.category || 'N/A'}</span>
                                        <span>
                                            Eligibility: {' '}
                                            <strong className={getEligibilityClass(item)}>
                                                {getEligibility(item)}
                                            </strong>
                                        </span>
                                    </div>

                                    <div className="recommendation-extra-metrics">

                                        <div className="recommendation-metric-box">
                                            <span className="metric-label">Historical Fit Rate</span>
                                            <strong>
                                                {validYears < 2
                                                    ? 'Insufficient Data'
                                                    : hasHFR
                                                        ? `${Number(item.hfr).toFixed(1)}%`
                                                        : 'Unavailable'}
                                            </strong>
                                        </div>

                                        <div className="recommendation-metric-box">
                                            <span className="metric-label">Five-Year Trend</span>
                                            <strong className={`trend-${trend.toLowerCase()}`}>
                                                {trend}
                                            </strong>
                                        </div>

                                        <div className="recommendation-metric-box">
                                            <span className="metric-label">NIRF Reputation</span>
                                            <strong>
                                                {hasReputation
                                                    ? reputationScore.toFixed(2)
                                                    : 'Unavailable'}
                                            </strong>
                                        </div>

                                        <div className="recommendation-metric-box">
                                            <span className="metric-label">Data Coverage</span>
                                            <strong>{validYears} / 5 years</strong>
                                        </div>

                                    </div>

                                    <div className="recommendation-group">
                                        <span className={
                                            item.recommendationGroup === 'historically_attainable'
                                                ? 'group-attainable'
                                                : 'group-ambitious'
                                        }>
                                            {group}
                                        </span>
                                    </div>

                                </div>

                                {editing && (
                                    <div className="recommendation-actions">

                                        <button
                                            onClick={() => moveItem(index, -1)}
                                            disabled={index === 0}
                                            title="Move up"
                                        >
                                            ↑
                                        </button>

                                        <button
                                            onClick={() => moveItem(index, 1)}
                                            disabled={
                                                index === draftRecommendations.length - 1
                                            }
                                            title="Move down"
                                        >
                                            ↓
                                        </button>

                                        <button
                                            onClick={() => removeItem(item.id)}
                                            title="Remove choice"
                                        >
                                            ×
                                        </button>

                                    </div>
                                )}

                            </article>
                        );
                    })}
                    </div>
                )}

                <p className="recommendation-note">
                    Arrange colleges according to your actual preference.
                    Eligibility indicators are estimates based on historical
                    cutoff data, not admission guarantees.
                </p>

            </main>
        </DashboardLayout>
    );
}

export default MyRecommendations;
