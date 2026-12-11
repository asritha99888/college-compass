
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import DashboardLayout from '../../components/DashboardLayout';
import './BranchExplorer.css';

const categoryOrder = [
    'Computing and Mathematics',
    'Electronics and Electrical',
    'Mechanical and Aerospace',
    'Core and Infrastructure',
    'Science and Materials',
];

function BranchExplorer() {
    const navigate = useNavigate();
    const [branches, setBranches] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function fetchBranches() {
            setLoading(true);
            setError('');

            const { data, error } = await supabase
                .from('branches')
                .select('id, branch_code, branch_name, category')
                .order('branch_name', { ascending: true });

            if (error) {
                setError(error.message);
            } else {
                setBranches(data || []);
            }

            setLoading(false);
        }

        fetchBranches();
    }, []);

    const filteredBranches = branches.filter((branch) =>
        `${branch.branch_name} ${branch.branch_code} ${branch.category}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const groupedBranches = categoryOrder
        .map((category) => ({
            category,
            branches: filteredBranches.filter(
                (branch) => branch.category === category
            ),
        }))
        .filter((group) => group.branches.length > 0);

    return (
        <DashboardLayout activePage="home">
            <main className="branch-explorer">
                <div className="branch-explorer-heading">
                    <div>
                        <p className="branch-eyebrow">EXPLORE</p>
                        <h1>Branch Explorer</h1>
                        <p className="branch-subtitle">
                            Discover engineering branches and explore the fields that
                            interest you.
                        </p>
                    </div>

                    <div className="branch-count">
                        <span>{branches.length}</span>
                        <small>Branches available</small>
                    </div>
                    <button
                        className="selected-options-button"
                        onClick={() => navigate('/selected-options')}
                    >
                        View Selected Options →
                    </button>
                </div>

                <div className="branch-search">
                    <span>⌕</span>
                    <input
                        type="text"
                        placeholder="Search branches..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                {loading && (
                    <p className="branch-message">Loading branches...</p>
                )}

                {error && (
                    <p className="branch-error">
                        Could not load branches: {error}
                    </p>
                )}

                {!loading && !error && filteredBranches.length === 0 && (
                    <p className="branch-message">
                        No branches found. Try another search.
                    </p>
                )}

                {!loading &&
                    !error &&
                    groupedBranches.map((group) => (
                        <section
                            className="branch-category"
                            key={group.category}
                        >
                            <div className="branch-category-heading">
                                <h2>{group.category}</h2>
                                <span>{group.branches.length} branches</span>
                            </div>

                            <div className="branch-grid">
                                {group.branches.map((branch) => (
                                    <article className="branch-card" key={branch.id}>
                                        <div className="branch-card-top">
                                            <span className="branch-code">
                                                {branch.branch_code.toUpperCase()}
                                            </span>
                                        </div>

                                        <h3>{branch.branch_name}</h3>
                                        <p>{branch.category}</p>
                                    </article>
                                ))}
                            </div>
                        </section>
                    ))}
            </main>
        </DashboardLayout>
    );
}

export default BranchExplorer;
