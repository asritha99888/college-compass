

import { useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import { getJosaaCutoffs } from '../../services/josaaApi';
import './JosaaCutoffs.css';

function JosaaCutoffs() {
    const [form, setForm] = useState({
        jeeMainRank: '',
        jeeAdvancedRank: '',
        category: 'OPEN',
        gender: 'Gender-Neutral',
        quota: 'AI',
        year: '2025',
    });

    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searched, setSearched] = useState(false);

    const [showFavourable, setShowFavourable] = useState(true);
    const [showBeyond, setShowBeyond] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setLoading(true);
        setError('');
        setSearched(false);
        setResults([]);

        try {
            const data = await getJosaaCutoffs({
                jeeMainRank: form.jeeMainRank,
                jeeAdvancedRank: form.jeeAdvancedRank,
                category: form.category,
                gender: form.gender,
                quota: form.quota,
                year: form.year,
            });

            setResults(data.results || []);
            setSearched(true);
        } catch (err) {
            setError(err.message || 'Unable to load cutoff results.');
        } finally {
            setLoading(false);
        }
    }

    const matchingResults = results.filter(
        (item) => item.rankStatus === 'within_historical_range'
    );

    const favourableResults = results.filter(
        (item) => item.rankStatus === 'better_than_historical_opening'
    );

    const beyondResults = results.filter(
        (item) => item.rankStatus === 'beyond_historical_closing'
    );

    function renderResultsTable(items) {
        if (items.length === 0) {
            return (
                <p className="josaa-empty">
                    No records in this category.
                </p>
            );
        }

        return (
            <div className="josaa-table-wrapper">
                <table className="josaa-table">
                    <thead>
                        <tr>
                            <th>Institute</th>
                            <th>Branch</th>
                            <th>Exam</th>
                            <th>Opening Rank</th>
                            <th>Closing Rank</th>
                            <th>Your Rank</th>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item, index) => (
                            <tr
                                key={`${item.institute}-${item.branch}-${item.exam}-${index}`}
                            >
                                <td>{item.institute}</td>
                                <td>{item.branch}</td>
                                <td>{item.exam?.replace('_', ' ')}</td>
                                <td>{item.openingRank}</td>
                                <td>{item.closingRank}</td>
                                <td>{item.studentRank}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <DashboardLayout activePage="home">
            <main className="josaa-page">
                <header className="josaa-heading">
                    <div>
                        <p className="josaa-eyebrow">
                            COLLEGE COMPASS / EXPLORE
                        </p>
                        <h1>JoSAA Cutoff Explorer</h1>
                        <p>
                            Explore previous-year opening and closing ranks
                            to understand your college options.
                        </p>
                    </div>
                </header>

                <section className="josaa-form-card">
                    <h2>Enter your details</h2>
                    <p className="josaa-form-description">
                        Enter at least one JEE rank to find matching cutoff records.
                    </p>

                    <form onSubmit={handleSubmit}>
                        <div className="josaa-form-grid">
                            <div className="josaa-field">
                                <label htmlFor="jeeMainRank">
                                    JEE Main rank
                                </label>
                                <input
                                    id="jeeMainRank"
                                    name="jeeMainRank"
                                    type="number"
                                    min="1"
                                    placeholder="Enter JEE Main rank"
                                    value={form.jeeMainRank}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="josaa-field">
                                <label htmlFor="jeeAdvancedRank">
                                    JEE Advanced rank
                                </label>
                                <input
                                    id="jeeAdvancedRank"
                                    name="jeeAdvancedRank"
                                    type="number"
                                    min="1"
                                    placeholder="Enter JEE Advanced rank"
                                    value={form.jeeAdvancedRank}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="josaa-field">
                                <label htmlFor="category">Category</label>
                                <select
                                    id="category"
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                >
                                    <option value="OPEN">OPEN</option>
                                    <option value="OPEN (PwD)">OPEN (PwD)</option>
                                    <option value="EWS">EWS</option>
                                    <option value="EWS (PwD)">EWS (PwD)</option>
                                    <option value="OBC-NCL">OBC-NCL</option>
                                    <option value="OBC-NCL (PwD)">OBC-NCL (PwD)</option>
                                    <option value="SC">SC</option>
                                    <option value="SC (PwD)">SC (PwD)</option>
                                    <option value="ST">ST</option>
                                    <option value="ST (PwD)">ST (PwD)</option>
                                </select>
                            </div>

                            <div className="josaa-field">
                                <label htmlFor="gender">Gender</label>
                                <select
                                    id="gender"
                                    name="gender"
                                    value={form.gender}
                                    onChange={handleChange}
                                >
                                    <option value="Gender-Neutral">
                                        Gender-Neutral
                                    </option>
                                    <option value="Female-only (including Supernumerary)">
                                        Female-only (including Supernumerary)
                                    </option>
                                </select>
                            </div>

                            <div className="josaa-field">
                                <label htmlFor="quota">Quota</label>
                                <select
                                    id="quota"
                                    name="quota"
                                    value={form.quota}
                                    onChange={handleChange}
                                >
                                    <option value="AI">All India (AI)</option>
                                    <option value="HS">Home State (HS)</option>
                                    <option value="OS">Other State (OS)</option>
                                </select>
                            </div>

                            <div className="josaa-field">
                                <label htmlFor="year">JoSAA year</label>
                                <select
                                    id="year"
                                    name="year"
                                    value={form.year}
                                    onChange={handleChange}
                                >
                                    <option value="2025">2025</option>
                                    <option value="2024">2024</option>
                                    <option value="2023">2023</option>
                                </select>
                            </div>
                        </div>

                        <button
                            className="josaa-search-button"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? 'Searching...' : 'Find Cutoff Results'}
                        </button>
                    </form>
                </section>

                {error && (
                    <div className="josaa-error">
                        {error}
                    </div>
                )}

                {searched && (
                    <section className="josaa-results">
                        <div className="josaa-results-heading">
                            <div>
                                <h2>Cutoff Results</h2>
                                <p>
                                    Historical records for {form.year}
                                </p>
                            </div>

                            <span className="josaa-result-count">
                                {matchingResults.length} exact range matches
                            </span>
                        </div>

                        <p className="josaa-analysis-note">
                            These results compare your rank with historical
                            opening and closing ranks. They do not guarantee admission.
                        </p>

                        <h3>Within historical cutoff range</h3>
                        <p className="josaa-form-description">
                            Your rank falls between the recorded opening and closing ranks.
                        </p>

                        {renderResultsTable(matchingResults)}

                        <div className="josaa-results-heading">
                            <h3>
                                Better than historical opening ({favourableResults.length})
                            </h3>

                            <button
                                type="button"
                                className="josaa-search-button"
                                onClick={() => setShowFavourable((value) => !value)}
                            >
                                {showFavourable ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {showFavourable && renderResultsTable(favourableResults)}

                        <div className="josaa-results-heading">
                            <h3>
                                Beyond historical closing ({beyondResults.length})
                            </h3>

                            <button
                                type="button"
                                className="josaa-search-button"
                                onClick={() => setShowBeyond((value) => !value)}
                            >
                                {showBeyond ? 'Hide' : 'Show'}
                            </button>
                        </div>

                        {showBeyond && renderResultsTable(beyondResults)}

                        {results.length === 0 && (
                            <p className="josaa-empty">
                                No cutoff records were found for these filters.
                            </p>
                        )}
                    </section>
                )}
            </main>
        </DashboardLayout>
    );
}

export default JosaaCutoffs;
