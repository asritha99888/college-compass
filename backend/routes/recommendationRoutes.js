
const express = require("express");
const router = express.Router();

const { generateRecommendations } = require("../services/recommendationEngine");

// Convert an optional rank query parameter into a positive integer.
function parseOptionalRank(value, fieldName) {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        throw new Error(`${fieldName} must be a positive integer.`);
    }

    return parsed;
}

function parseList(value, separator) {
    if (!value) return [];

    return String(value)
        .split(separator)
        .map(item => item.trim())
        .filter(Boolean);
}

router.get("/recommendations", async (req, res) => {
    try {
        const profile = {
            jee_main_rank: parseOptionalRank(
                req.query.jee_main_rank,
                "jee_main_rank"
            ),
            jee_advanced_rank: parseOptionalRank(
                req.query.jee_advanced_rank,
                "jee_advanced_rank"
            ),

            jee_main_ews_rank: parseOptionalRank(
                req.query.jee_main_ews_rank,
                "jee_main_ews_rank"
            ),
            jee_main_obc_ncl_rank: parseOptionalRank(
                req.query.jee_main_obc_ncl_rank,
                "jee_main_obc_ncl_rank"
            ),
            jee_main_sc_rank: parseOptionalRank(
                req.query.jee_main_sc_rank,
                "jee_main_sc_rank"
            ),
            jee_main_st_rank: parseOptionalRank(
                req.query.jee_main_st_rank,
                "jee_main_st_rank"
            ),

            jee_advanced_ews_rank: parseOptionalRank(
                req.query.jee_advanced_ews_rank,
                "jee_advanced_ews_rank"
            ),
            jee_advanced_obc_ncl_rank: parseOptionalRank(
                req.query.jee_advanced_obc_ncl_rank,
                "jee_advanced_obc_ncl_rank"
            ),
            jee_advanced_sc_rank: parseOptionalRank(
                req.query.jee_advanced_sc_rank,
                "jee_advanced_sc_rank"
            ),
            jee_advanced_st_rank: parseOptionalRank(
                req.query.jee_advanced_st_rank,
                "jee_advanced_st_rank"
            ),

            category: String(req.query.category || "").trim(),
            gender: String(req.query.gender || "").trim(),
            state_code_of_eligibility: String(
                req.query.state_code_of_eligibility || ""
            ).trim()
        };

        const instituteTypes = parseList(
            req.query.institute_types,
            ","
        );

        const branches = parseList(
            req.query.branches,
            "|"
        );

        if (
            !profile.jee_main_rank &&
            !profile.jee_advanced_rank
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one JEE Main or JEE Advanced CRL rank is required."
            });
        }

        if (!profile.category || !profile.gender) {
            return res.status(400).json({
                success: false,
                message: "Category and gender are required."
            });
        }

        if (!profile.state_code_of_eligibility) {
            return res.status(400).json({
                success: false,
                message: "State Code of Eligibility is required."
            });
        }

        if (!instituteTypes.length || !branches.length) {
            return res.status(400).json({
                success: false,
                message: "Please select institute types and branches."
            });
        }

        const recommendations = await generateRecommendations(
            profile,
            {
                instituteTypes,
                branches
            }
        );

        return res.json({
            success: true,
            count: recommendations.length,
            recommendations
        });

    } catch (error) {
        console.error(
            "Recommendation generation error:",
            error.message
        );

        const isValidationError =
            error.message.includes("must be a positive integer.");

        return res.status(isValidationError ? 400 : 500).json({
            success: false,
            message: isValidationError
                ? error.message
                : "Unable to generate recommendations."
        });
    }
});

module.exports = router;
