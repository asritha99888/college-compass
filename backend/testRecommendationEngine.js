
const cutoffController = require("./controllers/cutoffController");
const engine = require("./services/recommendationEngine");

async function test() {
    try {
        console.log("\nLoading existing cutoff data...");

        await cutoffController.loadData();

        console.log("\nGenerating sample recommendations...");

        const profile = {
            jee_main_rank: 5000,
            jee_advanced_rank: 3000,

            jee_main_ews_rank: null,
            jee_main_obc_ncl_rank: null,
            jee_main_sc_rank: null,
            jee_main_st_rank: null,

            jee_advanced_ews_rank: null,
            jee_advanced_obc_ncl_rank: null,
            jee_advanced_sc_rank: null,
            jee_advanced_st_rank: null,

            category: "OPEN",
            gender: "Male",
            state_code_of_eligibility: "Andhra Pradesh"
        };

        const recommendations =
            await engine.generateRecommendations(profile, {
                instituteTypes: ["IIT", "NIT", "IIIT", "GFTI"],
                branches: [
                    "Computer Science and Engineering (4 Years, Bachelor of Technology)"
                ]
            });

        console.log("\n====================================");
        console.log("RECOMMENDATION TEST RESULTS");
        console.log("====================================");

        console.log("Total recommendations:", recommendations.length);

        console.log("\nFirst 10 recommendations:");

        console.table(
            recommendations.slice(0, 10).map(item => ({
                institute: item.institute,
                branch: item.branch,
                type: item.instituteType,
                quota: item.quota,
                category: item.category,
                rank: item.studentRank,
                hfr: item.hfr,
                fitYears: item.fitYears.join(", "),
                trend: item.trend.label,
                reputation: item.reputation?.reputationScore ?? "Unavailable"
            }))
        );

        console.log("\n====================================");
    } catch (error) {
        console.error("TEST FAILED:", error);
        process.exitCode = 1;
    }
}

test();
