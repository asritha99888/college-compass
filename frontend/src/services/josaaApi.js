
const API_BASE_URL =
    import.meta.env.VITE_JOSAA_API_URL || 'http://127.0.0.1:8000';

/**
 * Fetch JoSAA cutoff results for a student's rank and preferences.
 *
 * Required:
 * - category
 * - gender
 * - quota
 * - At least one of jeeMainRank or jeeAdvancedRank
 *
 * Optional:
 * - year
 */
export async function getJosaaCutoffs({
    jeeMainRank,
    jeeAdvancedRank,
    category,
    gender,
    quota,
    year,
}) {
    if (!category || !gender || !quota) {
        throw new Error('Category, gender, and quota are required.');
    }

    if (
        (jeeMainRank === undefined || jeeMainRank === null || jeeMainRank === '') &&
        (jeeAdvancedRank === undefined || jeeAdvancedRank === null || jeeAdvancedRank === '')
    ) {
        throw new Error('Enter at least one JEE Main or JEE Advanced rank.');
    }

    const params = new URLSearchParams({
        category,
        gender,
        quota,
    });

    if (jeeMainRank !== undefined && jeeMainRank !== null && jeeMainRank !== '') {
        params.set('jee_main_rank', jeeMainRank);
    }

    if (jeeAdvancedRank !== undefined && jeeAdvancedRank !== null && jeeAdvancedRank !== '') {
        params.set('jee_advanced_rank', jeeAdvancedRank);
    }

    if (year) {
        params.set('year', year);
    }

    const response = await fetch(
        `${API_BASE_URL}/api/cutoffs?${params.toString()}`
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to fetch JoSAA cutoffs.');
    }

    return data;
}
