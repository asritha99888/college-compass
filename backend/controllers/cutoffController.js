const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const CSV_PATH = path.resolve(
    __dirname,
    "../../cutof_data/extracted/standardized/all_years_cutoffs.csv"
);

let cutoffData = [];

function loadData() {
    return new Promise((resolve, reject) => {
        const results = [];

        fs.createReadStream(CSV_PATH)
            .pipe(csv())
            .on("data", (row) => {
                const parseRank = (value) => {
                    if (!value || value.trim() === "") {
                        return null;
                    }

                    const number = Number(value);

                    return Number.isFinite(number) ? number : null;
                };

                results.push({
                    institute: row["Institute"],
                    branch: row["Academic Program Name"],
                    quota: row["Quota"],
                    category: row["Seat Type"],
                    gender: row["Gender"],
                    openingRank: parseRank(row["Opening Rank"]),
                    closingRank: parseRank(row["Closing Rank"]),
                    year: Number(row["Year"])
                });
            })
            .on("end", () => {
                cutoffData = results;

                console.log(
                    `Successfully loaded ${cutoffData.length} records`
                );

                resolve();
            })
            .on("error", reject);
    });
}

// Get colleges
exports.getColleges = (req, res) => {
    const colleges = [
        ...new Set(cutoffData.map(item => item.institute))
    ].sort();

    res.json({
        success: true,
        count: colleges.length,
        colleges
    });
};

// Get branches
exports.getBranches = (req, res) => {
    const branches = [
        ...new Set(cutoffData.map(item => item.branch))
    ].sort();

    res.json({
        success: true,
        count: branches.length,
        branches
    });
};

// Get categories
exports.getCategories = (req, res) => {
    const categories = [
        ...new Set(cutoffData.map(item => item.category))
    ].sort();

    res.json({
        success: true,
        categories
    });
};

// Get years
exports.getYears = (req, res) => {
    const years = [
        ...new Set(cutoffData.map(item => item.year))
    ].sort((a, b) => b - a);

    res.json({
        success: true,
        years
    });
};

// Get cutoff records
exports.getCutoffs = (req, res) => {
    let results = [...cutoffData];

    const { year, college, branch, category, gender, quota } = req.query;

    if (year) {
        results = results.filter(item =>
            item.year === Number(year)
        );
    }

    if (college) {
        results = results.filter(item =>
            item.institute.toLowerCase().includes(college.toLowerCase())
        );
    }

    if (branch) {
        results = results.filter(item =>
            item.branch.toLowerCase().includes(branch.toLowerCase())
        );
    }

    if (category) {
        results = results.filter(item =>
            item.category === category
        );
    }

    if (gender) {
        results = results.filter(item =>
            item.gender === gender
        );
    }

    if (quota) {
        results = results.filter(item =>
            item.quota === quota
        );
    }

    res.json({
        success: true,
        count: results.length,
        results
    });
};

// Predict colleges
exports.predictColleges = (req, res) => {
    const { rank, category, gender, year, branch, quota } = req.body;

    const studentRank = Number(rank);
    const selectedYear = Number(year);

    if (
        !Number.isInteger(studentRank) ||
        studentRank <= 0 ||
        !category ||
        !gender ||
        !Number.isInteger(selectedYear)
    ) {
        return res.status(400).json({
            success: false,
            message: "Valid rank, category, gender and year are required"
        });
    }

    let results = cutoffData.filter(item => {
        return (
            item.year === selectedYear &&
            item.category === category &&
            item.gender === gender &&
            item.openingRank !== null &&
            item.closingRank !== null &&
            studentRank >= item.openingRank &&
            studentRank <= item.closingRank
        );
    });

    if (branch) {
        results = results.filter(item =>
            item.branch.toLowerCase().includes(branch.toLowerCase())
        );
    }

    if (quota) {
        results = results.filter(item =>
            item.quota === quota
        );
    }

    res.json({
        success: true,
        studentRank,
        category,
        gender,
        year: selectedYear,
        count: results.length,
        eligibleColleges: results
    });
};

exports.loadData = loadData;