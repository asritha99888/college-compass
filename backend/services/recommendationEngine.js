
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const cutoffController = require("../controllers/cutoffController");

const QUOTA_RULES_PATH = path.resolve(
    __dirname,
    "../../cutof_data/extracted/institute_quota_rules.csv"
);

const YEARS = [2021, 2022, 2023, 2024, 2025];

const CATEGORY_RANK_FIELDS = {
    EWS: ["jee_main_ews_rank", "jee_advanced_ews_rank"],
    "OBC-NCL": [
        "jee_main_obc_ncl_rank",
        "jee_advanced_obc_ncl_rank"
    ],
    SC: ["jee_main_sc_rank", "jee_advanced_sc_rank"],
    ST: ["jee_main_st_rank", "jee_advanced_st_rank"]
};

const ALLOWED_QUOTAS = {
    IIT: ["AI"],
    IIIT: ["AI"],
    NIT: ["HS", "OS"],
    IIEST: ["HS", "OS"],
    GFTI: ["AI"]
};

let finalRoundData = null;
let quotaRules = null;
let quotaRulesPromise = null;
let finalRounds = null;

function normalize(value) {
    return String(value || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function parsePositiveRank(value) {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const number = Number(value);

    return Number.isSafeInteger(number) && number > 0
        ? number
        : null;
}


function parseQuotaRules() {
    if (quotaRules) {
        return Promise.resolve(quotaRules);
    }

    if (quotaRulesPromise) {
        return quotaRulesPromise;
    }

    if (!fs.existsSync(QUOTA_RULES_PATH)) {
        throw new Error(`Quota rules file not found: ${QUOTA_RULES_PATH}`);
    }

    quotaRulesPromise = new Promise((resolve, reject) => {
        const rules = new Map();

        const required = [
            "Year",
            "Standardized Institute",
            "Institute Type",
            "State",
            "Quota"
        ];

        let headersValidated = false;

        fs.createReadStream(QUOTA_RULES_PATH)
            .pipe(csv())
            .on("headers", (headers) => {
                for (const field of required) {
                    if (!headers.includes(field)) {
                        reject(
                            new Error(`Missing quota rules column: ${field}`)
                        );
                        return;
                    }
                }

                headersValidated = true;
            })
            .on("data", (row) => {
                const year = Number(row["Year"]);
                const institute = String(
                    row["Standardized Institute"] || ""
                ).trim();

                const instituteType = String(
                    row["Institute Type"] || ""
                ).trim();

                const state = String(
                    row["State"] || ""
                ).trim();

                const quota = String(
                    row["Quota"] || ""
                ).trim();

                if (!year || !institute || !instituteType || !quota) {
                    return;
                }

                const key = `${year}|${normalize(institute)}|${quota}`;

                if (rules.has(key)) {
                    reject(new Error(`Duplicate quota rule found: ${key}`));
                    return;
                }

                rules.set(key, {
                    year,
                    institute,
                    instituteType,
                    state,
                    quota
                });
            })
            .on("end", () => {
                if (!headersValidated) {
                    reject(new Error("Quota rules CSV headers are missing."));
                    return;
                }

                if (rules.size === 0) {
                    reject(new Error("No valid quota rules were loaded."));
                    return;
                }

                quotaRules = rules;

                console.log(`Loaded ${rules.size} quota rules successfully.`);

                resolve(quotaRules);
            })
            .on("error", (error) => {
                reject(error);
            });
    });

    quotaRulesPromise = quotaRulesPromise.catch((error) => {
        quotaRulesPromise = null;
        throw error;
    });

    return quotaRulesPromise;
}


function buildFinalRoundIndex() {
    if (finalRoundData) return finalRoundData;

    const records = cutoffController.getCutoffData();

    if (!Array.isArray(records) || records.length === 0) {
        throw new Error("Cutoff data has not been loaded.");
    }

    const roundsByYear = new Map();

    for (const record of records) {
        if (!YEARS.includes(record.year)) continue;

        const current = roundsByYear.get(record.year) || 0;

        if (record.round > current) {
            roundsByYear.set(record.year, record.round);
        }
    }

    finalRounds = roundsByYear;

    const index = [];

    for (const record of records) {
        if (!YEARS.includes(record.year)) continue;
        if (record.round !== finalRounds.get(record.year)) continue;

        if (record.eligibleForRegularRankMatching !== true) continue;
        if (record.rankListType !== "Regular") continue;
        if (record.closingRankType !== "Regular") continue;

        if (!Number.isFinite(record.closingRank)) continue;

        index.push(record);
    }

    finalRoundData = index;

    return finalRoundData;
}

function getStudentRank(profile, instituteType, seatCategory) {
    const exam = instituteType === "IIT"
        ? "advanced"
        : "main";

    if (seatCategory === "OPEN") {
        const field = exam === "advanced"
            ? "jee_advanced_rank"
            : "jee_main_rank";

        return {
            exam,
            rankType: "CRL",
            rank: parsePositiveRank(profile[field])
        };
    }

    const fields = CATEGORY_RANK_FIELDS[seatCategory];

    if (!fields) return null;

    const field = fields[exam === "advanced" ? 1 : 0];

    return {
        exam,
        rankType: seatCategory,
        rank: parsePositiveRank(profile[field])
    };
}

function isGenderEligible(studentGender, seatGender) {
    const gender = String(studentGender || "").toLowerCase();

    if (gender === "female") {
        return (
            seatGender === "Gender-Neutral" ||
            seatGender === "Female-only (including Supernumerary)"
        );
    }

    return seatGender === "Gender-Neutral";
}

function isQuotaEligible(record, studentState, rules) {
    const instituteType = record.instituteType;
    const allowed = ALLOWED_QUOTAS[instituteType] || [];

    if (!allowed.includes(record.quota)) return false;

    const key = [
        record.year,
        normalize(record.standardizedInstitute),
        record.quota
    ].join("|");

    const rule = rules.get(key);

    if (!rule) return false;

    if (rule.instituteType !== instituteType) return false;

    if (
        (instituteType === "NIT" || instituteType === "IIEST") &&
        record.quota === "HS"
    ) {
        return (
            Boolean(studentState) &&
            normalize(studentState) === normalize(rule.state)
        );
    }

    return true;
}
function getCompetitiveness(hfr, validYears) {
    if (
        validYears === 0 ||
        hfr === null ||
        hfr === undefined ||
        !Number.isFinite(hfr)
    ) {
        return "insufficient_data";
    }

    if (hfr >= 70) return "strong_historical_fit";
    if (hfr >= 30) return "near_historical_closing_rank";

    return "beyond_historical_closing_rank";
}

function getTrend(annualCutoffs) {
    if (annualCutoffs.length < 3) {
        return {
            label: "Insufficient Data",
            comparableYears: annualCutoffs.length,
            percentageChange: null
        };
    }

    const sorted = [...annualCutoffs].sort(
        (a, b) => a.year - b.year
    );

    const first = sorted[0].closingRank;
    const last = sorted[sorted.length - 1].closingRank;

    if (!first || !last) {
        return {
            label: "Insufficient Data",
            comparableYears: sorted.length,
            percentageChange: null
        };
    }

    const percentageChange = ((last - first) / first) * 100;

    let label = "Stable";

    if (percentageChange > 5) {
        label = "Improving";
    } else if (percentageChange < -5) {
        label = "Worsening";
    }

    return {
        label,
        comparableYears: sorted.length,
        percentageChange: Number(percentageChange.toFixed(2))
    };
}

function getReputation(instituteName) {
    try {
        return cutoffController.getReputationDetails(instituteName);
    } catch {
        return {
            available: false,
            reputationScore: null,
            scoreStatus: "unavailable",
            rankings: {}
        };
    }
}

async function generateRecommendations(profile, filters = {}) {
    const records = buildFinalRoundIndex();
    const rules = await parseQuotaRules();

    const selectedTypes = new Set(
        (filters.instituteTypes || []).map(value => String(value).trim())
    );

    const selectedBranches = new Set(
        (filters.branches || []).map(normalize)
    );

    const studentState = String(
        profile.state_code_of_eligibility || ""
    ).trim();

    if (!selectedTypes.size || !selectedBranches.size) {
        throw new Error("Institute types and branches must be selected.");
    }

    const candidates = new Map();

    for (const record of records) {
        if (!selectedBranches.has(normalize(record.branch))) continue;

        const quotaKey = [
            record.year,
            normalize(record.standardizedInstitute),
            record.quota
        ].join("|");

        const quotaRule = rules.get(quotaKey);

        if (!quotaRule) continue;

        const instituteType = quotaRule.instituteType;

        if (!selectedTypes.has(instituteType)) continue;

        if (!isGenderEligible(profile.gender, record.gender)) continue;

        // A candidate can compete for OPEN seats and their own
        // reserved category seats, but not other reserved categories.
        const studentCategory = String(profile.category || "").trim();
        const seatCategory = String(record.category || "").trim();

        if (
            seatCategory !== "OPEN" &&
            seatCategory !== studentCategory
        ) {
            continue;
        }

        const rankInfo = getStudentRank(
            profile,
            instituteType,
            record.category
        );

        if (!rankInfo || rankInfo.rank === null) continue;

        if (!isQuotaEligible(
            { ...record, instituteType },
            studentState,
            rules
        )) {
            continue;
        }

        const key = [
            normalize(record.standardizedInstitute),
            normalize(record.branch),
            record.quota,
            record.category,
            record.gender,
            rankInfo.exam
        ].join("|");

        if (!candidates.has(key)) {
            candidates.set(key, {
                institute: record.institute,
                standardizedInstitute: record.standardizedInstitute,
                branch: record.branch,
                instituteType: instituteType,
                quota: record.quota,
                category: record.category,
                gender: record.gender,
                rankExam: rankInfo.exam,
                rankType: rankInfo.rankType,
                studentRank: rankInfo.rank,
                annualCutoffs: []
            });
        }

        candidates.get(key).annualCutoffs.push({
            year: record.year,
            closingRank: record.closingRank,
            openingRank: record.openingRank
        });
    }

    const evaluated = [];

    for (const candidate of candidates.values()) {
        const annualCutoffs = candidate.annualCutoffs
            .sort((a, b) => a.year - b.year);

        const fitYears = annualCutoffs.filter(
            item => candidate.studentRank <= item.closingRank
        ).map(item => item.year);

        const validYears = annualCutoffs.map(item => item.year);

        const hfr = validYears.length
            ? Number(
                ((fitYears.length / validYears.length) * 100).toFixed(2)
            )
            : null;

        const reputation = getReputation(candidate.institute);

        evaluated.push({
            ...candidate,
            annualCutoffs,
            validYears,
            fitYears,
            validYearCount: validYears.length,
            fitYearCount: fitYears.length,
            hfr,
            competitiveness: getCompetitiveness(
                hfr,
                validYears.length
            ),
            trend: getTrend(annualCutoffs),
            reputation
        });
    }
    // Group all eligible seat comparisons under one institute + branch.
    const groupedByBranch = new Map();

    for (const item of evaluated) {
        const key = [
            normalize(item.standardizedInstitute),
            normalize(item.branch)
        ].join("|");

        if (!groupedByBranch.has(key)) {
            groupedByBranch.set(key, []);
        }

        groupedByBranch.get(key).push(item);
    }

    // JoSAA-style display priority:
    // OPEN before the candidate's own reserved category.
    // Female-only before Gender-Neutral within each category.
    function getSeatPriority(item) {
        const categoryPriority = item.category === "OPEN" ? 0 : 1;

        const genderPriority =
            item.gender === "Female-only (including Supernumerary)"
                ? 0
                : 1;

        return [categoryPriority, genderPriority];
    }

    function compareSeatPriority(a, b) {
        const priorityA = getSeatPriority(a);
        const priorityB = getSeatPriority(b);

        return (
            priorityA[0] - priorityB[0] ||
            priorityA[1] - priorityB[1] ||
            a.quota.localeCompare(b.quota)
        );
    }

    // Choose the best comparison for the main card.
    // Preserve all other comparisons in seatComparisons.
    const recommendations = [];

    for (const comparisons of groupedByBranch.values()) {
        comparisons.sort((a, b) => {
            // Prefer higher HFR.
            const hfrA = a.hfr ?? -1;
            const hfrB = b.hfr ?? -1;

            if (hfrA !== hfrB) {
                return hfrB - hfrA;
            }

            // Then prefer more available historical years.
            if (a.validYearCount !== b.validYearCount) {
                return b.validYearCount - a.validYearCount;
            }

            // Then prefer JoSAA seat priority.
            return compareSeatPriority(a, b);
        });

        const best = comparisons[0];

        const seatComparisons = [...comparisons].sort(
            compareSeatPriority
        );

        const recommendationGroup =
            best.validYearCount === 0 || best.hfr === null
                ? "ambitious"
                : best.hfr >= 70
                    ? "historically_attainable"
                    : "ambitious";

        recommendations.push({
            ...best,

            recommendationGroup,

            // Preserve every eligible seat comparison.
            seatComparisons,

            seatComparisonCount: seatComparisons.length,

            combinedReputation: null,
            combinedReputationStatus: "unavailable_branch_data"
        });
    }

    recommendations.sort((a, b) => {
        // Ambitious recommendations first.
        if (a.recommendationGroup !== b.recommendationGroup) {
            return a.recommendationGroup === "ambitious" ? -1 : 1;
        }

        // Within each group, sort by available institute reputation.
        const aScore = a.reputation?.reputationScore;
        const bScore = b.reputation?.reputationScore;

        const aAvailable =
            aScore !== null &&
            aScore !== undefined &&
            aScore !== "" &&
            Number.isFinite(Number(aScore));

        const bAvailable =
            bScore !== null &&
            bScore !== undefined &&
            bScore !== "" &&
            Number.isFinite(Number(bScore));
        if (aAvailable && bAvailable) {
            return Number(bScore) - Number(aScore);
        }

        if (aAvailable) return -1;
        if (bAvailable) return 1;

        return a.institute.localeCompare(b.institute);
    });

    return recommendations;

}

module.exports = {
    generateRecommendations
};
