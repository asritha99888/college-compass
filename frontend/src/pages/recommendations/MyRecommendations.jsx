

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import DashboardLayout from '../../components/DashboardLayout';
import './MyRecommendations.css';

const API_BASE_URL = 'http://127.0.0.1:5001';
const YEARS = [2021, 2022, 2023, 2024, 2025];

function getInstituteName(item) {
    return item.institute || item.college || 'Unknown Institute';
}

function getEligibility(item) {
    const years = item.validYearCount ?? 0;
    const rawHfr = item.hfr;

    if (
        years === 0 ||
        rawHfr === null ||
        rawHfr === undefined ||
        rawHfr === '' ||
        !Number.isFinite(Number(rawHfr))
    ) {
        return 'Unavailable';
    }

    const hfr = Number(rawHfr);

    if (hfr >= 70) return 'Strong';
    if (hfr >= 30) return 'Moderate';

    return 'Low';
}

function getEligibilityClass(item) {
    const value = getEligibility(item);
    if (value === 'Strong') return 'eligibility-high';
    if (value === 'Moderate') return 'eligibility-moderate';
    if (value === 'Low') return 'eligibility-low';
    return 'eligibility-unavailable';
}

function getYearRecord(item, year) {
    return (item.annualCutoffs || []).find(
        record => Number(record.year) === year
    );
}

function getTrendExplanation(item) {
    const trend = item.trend || {};
    const count = trend.comparableYears || 0;

    if (count < 3) {
        return `Only ${count} comparable year(s) available. At least 3 are required to identify a trend.`;
    }

    const change = Number(trend.percentageChange);

    if (!Number.isFinite(change)) {
        return 'A reliable closing-rank comparison is unavailable.';
    }

    if (trend.label === 'Improving') {
        return `Closing rank increased by ${Math.abs(change).toFixed(2)}% across the comparison period. The programme became more accessible historically.`;
    }

    if (trend.label === 'Worsening') {
        return `Closing rank decreased by ${Math.abs(change).toFixed(2)}% across the comparison period. The programme became more competitive historically.`;
    }

    return `Closing-rank movement was within the 5% stability threshold (${change.toFixed(2)}%).`;
}

function getRecommendationExplanation(item) {
    const years = item.validYearCount ?? 0;
    const rawHfr = item.hfr;

    if (
        years === 0 ||
        rawHfr === null ||
        rawHfr === undefined ||
        rawHfr === '' ||
        !Number.isFinite(Number(rawHfr))
    ) {
        return 'Classified as Ambitious because no valid historical comparison is available.';
    }

    const hfr = Number(rawHfr);
    const classification =
        hfr >= 70 ? 'Historically Attainable' : 'Ambitious';

    const detail = hfr >= 70
        ? 'your rank was within the historical closing rank in at least 70% of available years.'
        : 'your rank was within the historical closing rank in fewer than 70% of available years.';

    const coverageNote = years < 5
        ? ` This comparison uses ${years} available year(s), so the historical evidence is limited.`
        : '';

    return `Classified as ${classification} because ${detail}${coverageNote}`;
}

function getHFRExplanation(item) {
    const valid = item.validYearCount ?? 0;
    const fit = item.fitYearCount ?? 0;

    if (valid === 0) {
        return 'No valid historical cutoff records are available for comparison.';
    }

    const explanation =
        `${fit} out of ${valid} available years included your rank. ` +
        `HFR = (${fit} ÷ ${valid}) × 100.`;

    if (valid < 5) {
        return `${explanation} Based on ${valid} available year(s); historical data is limited.`;
    }

    return explanation;
}

function getReputation(item) {
    const score = item.reputation?.reputationScore;

    return item.reputation?.available === true &&
        score !== null &&
        score !== undefined &&
        score !== '' &&
        Number.isFinite(Number(score))
        ? Number(score)
        : null;
}
function SeatComparisonCard({ comparison }) {
    const hfr = comparison.hfr;
    const hasHfr =
        comparison.validYearCount > 0 &&
        hfr !== null &&
        hfr !== undefined &&
        hfr !== '' &&
        Number.isFinite(Number(hfr));

    const trend = comparison.trend?.label || 'Unavailable';

    return (
        <div className="seat-comparison-card">
            <div className="seat-comparison-heading">
                <div>
                    <strong>
                        {comparison.category || 'N/A'} ·{' '}
                        {comparison.gender || 'N/A'}
                    </strong>

                    <span>
                        Quota: {comparison.quota || 'N/A'}
                    </span>
                </div>

                <strong className={getEligibilityClass(comparison)}>
                    {hasHfr ? `${Number(hfr).toFixed(1)}% HFR` : 'Unavailable'}
                </strong>
            </div>

            <div className="seat-comparison-stats">
                <div>
                    <span>Historical fit</span>
                    <strong>
                        {comparison.fitYearCount ?? 0}/
                        {comparison.validYearCount ?? 0} years
                    </strong>
                </div>

                <div>
                    <span>Trend</span>
                    <strong className={`trend-${trend.toLowerCase().replace(/\s+/g, '-')}`}>
                        {trend}
                    </strong>
                </div>

                <div>
                    <span>Rank used</span>
                    <strong>
                        {comparison.studentRank != null
                            ? Number(comparison.studentRank).toLocaleString('en-IN')
                            : 'N/A'}
                    </strong>
                </div>
            </div>

            <p className="seat-comparison-explanation">
                {getHFRExplanation(comparison)}
            </p>
        </div>
    );
}

function RecommendationCard({ item, index, editing, total, onMove, onRemove }) {
    const [expanded, setExpanded] = useState(false);

    const reputation = getReputation(item);
    const validYears = item.validYearCount ?? 0;
    const trend = item.trend?.label || 'Unavailable';

    const group =
        item.recommendationGroup === 'historically_attainable'
            ? 'Historically Attainable'
            : 'Ambitious';

    const coverageCount = YEARS.filter(
        year => Boolean(getYearRecord(item, year))
    ).length;

    return (
        <article className="recommendation-card">
            <div className="recommendation-card-top">
                <div className="recommendation-rank">{index + 1}</div>

                <div className="recommendation-details">
                    <div className="recommendation-title-row">
                        <div>
                            <span className="recommendation-institute-type">
                                {item.instituteType || 'Institute'}
                            </span>
                            <h3>{getInstituteName(item)}</h3>
                        </div>

                        <span className={
                            item.recommendationGroup === 'historically_attainable'
                                ? 'group-attainable'
                                : 'group-ambitious'
                        }>
                            {group}
                        </span>
                    </div>

                    <div className="recommendation-campus">
                        {item.branch || 'Programme unavailable'}
                    </div>

                    <div className="recommendation-meta">
                        <span>Quota: <strong>{item.quota || 'N/A'}</strong></span>
                        <span>Category: <strong>{item.category || 'N/A'}</strong></span>
                        <span>Gender: <strong>{item.gender || 'N/A'}</strong></span>
                        <span>
                            Exam: <strong>
                                {item.rankExam === 'advanced' ? 'JEE Advanced' : 'JEE Main'}
                            </strong>
                        </span>
                    </div>
                </div>

                {editing && (
                    <div className="recommendation-actions">
                        <button onClick={() => onMove(index, -1)} disabled={index === 0} title="Move up">↑</button>
                        <button onClick={() => onMove(index, 1)} disabled={index === total - 1} title="Move down">↓</button>
                        <button onClick={() => onRemove(item.id)} title="Remove">×</button>
                    </div>
                )}
            </div>

            <div className="recommendation-analysis">
                <section className="analysis-primary">
                    <div>
                        <span className="metric-label">Historical Fit Rate</span>
                        <strong className={getEligibilityClass(item)}>
                            {item.hfr !== null &&
                                item.hfr !== undefined &&
                                item.hfr !== '' &&
                                Number.isFinite(Number(item.hfr)) &&
                                (item.validYearCount ?? 0) > 0
                                ? `${Number(item.hfr).toFixed(1)}%`
                                : 'Unavailable'}
                        </strong>
                        <p>{getHFRExplanation(item)}</p>
                    </div>
                    {Array.isArray(item.seatComparisons) &&
                        item.seatComparisons.length > 0 && (
                            <section className="seat-comparisons-section">
                                <div className="seat-comparisons-title">
                                    <h4>Eligible seat comparisons</h4>
                                    <span>
                                        {item.seatComparisons.length} comparisons
                                    </span>
                                </div>

                                <div className="seat-comparisons-list">
                                    {item.seatComparisons.map((comparison, comparisonIndex) => (
                                        <SeatComparisonCard
                                            key={`${comparison.quota}-${comparison.category}-${comparison.gender}-${comparisonIndex}`}
                                            comparison={comparison}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}
                    <div className="analysis-hfr-count">
                        <strong>{item.fitYearCount ?? 0}/{validYears}</strong>
                        <span>Years within closing rank</span>
                    </div>
                </section>

                <div className="recommendation-metric-grid">
                    <div className="recommendation-metric-box">
                        <span className="metric-label">Five-Year Trend</span>
                        <strong className={`trend-${trend.toLowerCase().replace(/\s+/g, '-')}`}>
                            {trend}
                        </strong>
                        <p>{item.trend?.comparableYears ?? 0} comparable years</p>
                    </div>

                    <div className="recommendation-metric-box">
                        <span className="metric-label">Data Coverage</span>
                        <strong>{coverageCount} / 5 years</strong>
                        <p>Years with comparable cutoff records</p>
                    </div>

                    <div className="recommendation-metric-box">
                        <span className="metric-label">NIRF Reputation</span>
                        <strong>
                            {reputation !== null ? reputation.toFixed(2) : 'Not available'}
                        </strong>
                        <p>
                            {reputation !== null
                                ? 'Institute-level NIRF score'
                                : 'No matching NIRF score in the available dataset.'}
                        </p>
                    </div>

                    <div className="recommendation-metric-box">
                        <span className="metric-label">Your Rank</span>
                        <strong>{item.studentRank?.toLocaleString('en-IN') || 'N/A'}</strong>
                        <p>{item.rankType || 'Rank'} · {item.rankExam === 'advanced' ? 'Advanced' : 'Main'}</p>
                    </div>
                </div>
            </div>

            <button
                className="recommendation-expand-btn"
                onClick={() => setExpanded(value => !value)}
                aria-expanded={expanded}
            >
                {expanded ? 'Hide detailed analysis' : 'View detailed analysis'}
                <span>{expanded ? '−' : '+'}</span>
            </button>

            {expanded && (
                <div className="recommendation-expanded">
                    <section>
                        <h4>Year-by-year cutoff coverage</h4>
                        <p className="analysis-description">
                            Final-round closing ranks used in the historical comparison.
                        </p>

                        <div className="year-coverage-grid">
                            {YEARS.map(year => {
                                const record = getYearRecord(item, year);

                                return (
                                    <div className={`year-coverage-item ${record ? 'year-available' : 'year-missing'}`} key={year}>
                                        <strong>{year}</strong>
                                        {record ? (
                                            <>
                                                <span>Closing rank</span>
                                                <strong>{Number(record.closingRank).toLocaleString('en-IN')}</strong>
                                                <span className="year-status">Available</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>No comparable record</span>
                                                <span className="year-status">No data</span>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    <section className="analysis-explanation">
                        <h4>How to interpret your historical fit</h4>
                        <p>{getHFRExplanation(item)}</p>
                        <p>
                            A year counts as a historical fit when your applicable
                            category rank is less than or equal to that year's
                            final-round closing rank.
                        </p>
                        <p>
                            HFR is a historical comparison, not an admission probability
                            or a guarantee of admission.
                        </p>
                    </section>

                    <section className="analysis-explanation">
                        <h4>Five-year trend explanation</h4>
                        <p>{getTrendExplanation(item)}</p>
                        <p>
                            Increasing closing ranks indicate improving historical
                            accessibility. Decreasing closing ranks indicate increasing
                            competition. Movements within 5% are labelled Stable.
                        </p>
                    </section>

                    <section className="analysis-explanation">
                        <h4>Why this recommendation group?</h4>
                        <p>{getRecommendationExplanation(item)}</p>
                    </section>

                    <section className="analysis-explanation">
                        <h4>Institute reputation</h4>
                        <p>
                            {reputation !== null
                                ? `The institute-level NIRF reputation score is ${reputation.toFixed(2)}. This is not a separate campus or branch score.`
                                : 'A usable institute-level NIRF reputation score is not available. Missing reputation data is not treated as zero.'}
                        </p>
                        <p>
                            Branch-specific reputation data is not currently included
                            in the recommendation score.
                        </p>
                    </section>

                </div>
            )}
        </article>
    );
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

            const { data: profile, error: profileError } = await supabase
                .from('student_profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profileError) throw profileError;

            const { data: preferences, error: preferencesError } = await supabase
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

            const hasCurrentFormat = savedChoices.length > 0 &&
                savedChoices.every(item =>
                    item &&
                    typeof item.institute === 'string' &&
                    typeof item.branch === 'string' &&
                    typeof item.validYearCount === 'number' &&
                    typeof item.recommendationGroup === 'string'
                );

            if (!forceGenerate && hasCurrentFormat) {
                const restored = savedChoices.map((item, index) => ({
                    ...item,
                    id: item.id || `saved-${index}`,
                }));

                setSavedRecommendations(restored);
                setDraftRecommendations(restored);
                setHasSavedList(true);
                setIsDraft(false);
                setNotice('Your saved preference list has been restored.');
                return;
            }

            const instituteTypes = preferences.selected_institute_types || [];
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

            [
                'jee_main_rank',
                'jee_advanced_rank',
                'jee_main_ews_rank',
                'jee_main_obc_ncl_rank',
                'jee_main_sc_rank',
                'jee_main_st_rank',
                'jee_advanced_ews_rank',
                'jee_advanced_obc_ncl_rank',
                'jee_advanced_sc_rank',
                'jee_advanced_st_rank',
            ].forEach(field => {
                if (profile[field]) params.set(field, profile[field]);
            });

            params.set('category', profile.category);
            params.set('gender', profile.gender);
            params.set('state_code_of_eligibility', profile.state_code_of_eligibility);
            params.set('institute_types', instituteTypes.join(','));
            params.set('branches', branches.join('|'));

            const response = await fetch(
                `${API_BASE_URL}/api/recommendations?${params.toString()}`
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || 'Unable to generate recommendations.');
            }

            const uniqueChoices = [];
            const seen = new Set();

            (result.recommendations || []).forEach((item, index) => {
                const key = `${getInstituteName(item)}|${item.branch}`;
                if (seen.has(key)) return;
                seen.add(key);

                uniqueChoices.push({
                    ...item,
                    id: `recommendation-${index}-${key}`,
                });
            });

            setDraftRecommendations(uniqueChoices);
            setIsDraft(true);

            if (!forceGenerate) {
                setSavedRecommendations(savedChoices);
                setHasSavedList(savedChoices.length > 0);
            }

            setNotice(
                `${uniqueChoices.length} recommendations generated. Review and save your preference list when ready.`
            );
        } catch (err) {
            console.error('Recommendations error:', err);

            setError(
                err instanceof TypeError && err.message === 'Failed to fetch'
                    ? 'Could not connect to the recommendation server. Please check that the backend is running. Your saved preference list is safe.'
                    : err.message || 'Unable to load recommendations.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRecommendations();
    }, [loadRecommendations]);

    function moveItem(index, direction) {
        const updated = [...draftRecommendations];
        const nextIndex = index + direction;

        if (nextIndex < 0 || nextIndex >= updated.length) return;

        [updated[index], updated[nextIndex]] =
            [updated[nextIndex], updated[index]];

        setDraftRecommendations(updated);
        setIsDraft(true);
    }

    function removeItem(id) {
        setDraftRecommendations(previous =>
            previous.filter(item => item.id !== id)
        );
        setIsDraft(true);
    }

    async function saveChanges() {
        if (!draftRecommendations.length) {
            setError('Your preference list cannot be empty.');
            return;
        }

        setSaving(true);
        setError('');

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) throw new Error('Please log in.');

            const finalList = draftRecommendations.map(({ id, ...item }) => item);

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

    async function discardChanges() {
        setLoading(true);
        setError('');

        try {
            const { data: { user }, error: authError } =
                await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error('Please log in.');

            const { data: preferences, error: preferencesError } = await supabase
                .from('student_preferences')
                .select('selected_colleges')
                .eq('user_id', user.id)
                .maybeSingle();

            if (preferencesError) throw preferencesError;

            const saved = Array.isArray(preferences?.selected_colleges)
                ? preferences.selected_colleges
                : [];

            const restored = saved.map((item, index) => ({
                ...item,
                id: item.id || `saved-${index}`,
            }));

            setSavedRecommendations(restored);
            setDraftRecommendations(restored);
            setHasSavedList(restored.length > 0);
            setIsDraft(false);
            setEditing(false);
            setNotice('Your saved preference list has been restored.');
        } catch (err) {
            setError(err.message || 'Unable to restore your saved list.');
        } finally {
            setLoading(false);
        }
    }

    async function handleRegenerate() {
        const confirmed = window.confirm(
            'Generate new recommendations? Your saved preference list will remain unchanged until you save the new results.'
        );

        if (!confirmed) return;

        setEditing(false);
        await loadRecommendations(true);
    }

    return (
        <DashboardLayout activePage="home">
            <main className="recommendations-page">
                <header className="recommendations-heading">
                    <span className="recommendations-eyebrow">COLLEGE COMPASS</span>
                    <h1>My Recommendations</h1>
                    <p>
                        Explore your JoSAA recommendations, understand their
                        historical cutoff evidence, and arrange your preferences.
                    </p>
                </header>

                <section className="recommendations-toolbar">
                    <div>
                        <h2>Your JoSAA Preference List</h2>
                        <p>
                            {draftRecommendations.length} choices ·{' '}
                            {isDraft ? 'Unsaved changes' : 'Saved list'}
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
                                className="recommendation-edit-btn primary"
                                onClick={() => setEditing(true)}
                                disabled={loading || !draftRecommendations.length}
                            >
                                Edit List
                            </button>
                        ) : (
                            <>
                                <button onClick={discardChanges} disabled={saving}>
                                    Discard
                                </button>
                                <button onClick={saveChanges} disabled={saving}>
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
                    <div className="recommendation-notice">{notice}</div>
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
                            Check your JEE ranks, category, gender, state eligibility
                            and selected branches, then regenerate.
                        </p>
                    </div>
                ) : (
                    <div className="recommendation-list">
                        {draftRecommendations.map((item, index) => (
                            <RecommendationCard
                                key={item.id}
                                item={item}
                                index={index}
                                editing={editing}
                                total={draftRecommendations.length}
                                onMove={moveItem}
                                onRemove={removeItem}
                            />
                        ))}
                    </div>
                )}

                <p className="recommendation-note">
                    Historical cutoff comparisons are indicators, not admission
                    guarantees. Arrange your final preferences according to your
                    actual interests.
                </p>
            </main>
        </DashboardLayout>
    );
}

export default MyRecommendations;

