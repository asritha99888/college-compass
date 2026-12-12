

import json
from pathlib import Path
from collections import defaultdict


BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "cutoffs.json"


YEAR_WEIGHTS = {
    2023: 0.20,
    2024: 0.30,
    2025: 0.50,
}


def load_cutoff_data():
    if not DATA_FILE.exists():
        raise FileNotFoundError(f"Cutoff data not found: {DATA_FILE}")

    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def validate_student_rank(rank, field_name):
    if rank is None:
        return

    if (
        not isinstance(rank, int)
        or isinstance(rank, bool)
        or rank <= 0
    ):
        raise ValueError(
            f"{field_name} must be a positive integer or None."
        )


def calculate_rank_margin(student_rank, closing_rank):
    if closing_rank <= 0:
        return None

    return (closing_rank - student_rank) / closing_rank


def classify_competitiveness(margin):
    if margin is None:
        return "insufficient_data"

    if margin >= 0.2:
        return "strong_historical_fit"

    if margin >= 0:
        return "within_historical_closing_rank"

    if margin >= -0.2:
        return "near_historical_closing_rank"

    return "beyond_historical_closing_rank"


def calculate_cutoff_trend(yearly_records):
    years = sorted(yearly_records.keys())

    if len(years) < 2:
        return "insufficient_years"

    first_rank = yearly_records[years[0]]["closingRank"]
    latest_rank = yearly_records[years[-1]]["closingRank"]

    if latest_rank > first_rank:
        return "closing_rank_increased"

    if latest_rank < first_rank:
        return "closing_rank_decreased"

    return "stable"


def get_normalized_weights(available_years):
    raw_weights = {
        year: YEAR_WEIGHTS.get(year, 0)
        for year in available_years
    }

    total = sum(raw_weights.values())

    if total == 0:
        return {}

    return {
        year: weight / total
        for year, weight in raw_weights.items()
    }


def analyse_option(student_rank, yearly_records):
    available_years = sorted(yearly_records.keys())
    normalized_weights = get_normalized_weights(available_years)

    weighted_margin = 0
    weighted_closing_rank = 0
    total_weight = 0
    year_analysis = []

    for year in available_years:
        record = yearly_records[year]

        opening_rank = record["openingRank"]
        closing_rank = record["closingRank"]

        margin = calculate_rank_margin(
            student_rank,
            closing_rank
        )

        weight = normalized_weights.get(year, 0)

        if margin is not None and weight > 0:
            weighted_margin += margin * weight
            weighted_closing_rank += closing_rank * weight
            total_weight += weight

        if student_rank < opening_rank:
            rank_status = "better_than_historical_opening"
        elif student_rank <= closing_rank:
            rank_status = "within_historical_range"
        else:
            rank_status = "beyond_historical_closing"

        year_analysis.append({
            "year": year,
            "openingRank": opening_rank,
            "closingRank": closing_rank,
            "rankMargin": (
                round(margin, 4)
                if margin is not None
                else None
            ),
            "rankStatus": rank_status,
            "weightUsed": round(weight, 4),
        })

    if total_weight == 0:
        average_margin = None
        average_closing_rank = None
        competitiveness_score = None
        classification = "insufficient_data"
    else:
        average_margin = weighted_margin / total_weight
        average_closing_rank = (
            weighted_closing_rank / total_weight
        )

        competitiveness_score = round(
            100 * average_closing_rank
            / (average_closing_rank + student_rank),
            2
        )

        classification = classify_competitiveness(
            average_margin
        )

    safety_score = (
        round(average_margin * 100, 2)
        if average_margin is not None
        else None
    )

    return {
        "studentRank": student_rank,
        "yearsAvailable": available_years,
        "yearsCount": len(available_years),
        "dataCoverage": (
            "high" if len(available_years) == 3
            else "medium" if len(available_years) == 2
            else "limited"
        ),
        "yearlyAnalysis": year_analysis,
        "weightedRankMargin": (
            round(average_margin, 4)
            if average_margin is not None
            else None
        ),
        "safetyScore": safety_score,
        "competitivenessScore": competitiveness_score,
        "competitiveness": classification,
        "cutoffTrend": calculate_cutoff_trend(yearly_records),
    }


def analyse_cutoffs(
    jee_main_rank,
    jee_advanced_rank,
    category,
    gender,
    quota,
    data=None
):
    validate_student_rank(jee_main_rank, "JEE Main rank")
    validate_student_rank(jee_advanced_rank, "JEE Advanced rank")

    if jee_main_rank is None and jee_advanced_rank is None:
        raise ValueError("At least one JEE rank must be provided.")

    if data is None:
        data = load_cutoff_data()

    grouped = defaultdict(dict)
    skipped_missing_rank = 0

    for record in data:
        if record["category"].casefold() != category.casefold():
            continue

        if record["gender"].casefold() != gender.casefold():
            continue

        if record["quota"].casefold() != quota.casefold():
            continue

        exam = record.get("exam")

        if exam == "JEE_ADVANCED":
            student_rank = jee_advanced_rank
        elif exam == "JEE_MAIN":
            student_rank = jee_main_rank
        else:
            continue

        if student_rank is None:
            skipped_missing_rank += 1
            continue

        key = (
            record["institute"],
            record["branch"],
            record["quota"],
            record["category"],
            record["gender"],
            exam,
        )

        grouped[key][record["year"]] = record

    results = []

    for key, yearly_records in grouped.items():
        (
            institute,
            branch,
            record_quota,
            record_category,
            record_gender,
            exam,
        ) = key

        student_rank = (
            jee_advanced_rank
            if exam == "JEE_ADVANCED"
            else jee_main_rank
        )

        analysis = analyse_option(
            student_rank,
            yearly_records
        )

        results.append({
            "institute": institute,
            "branch": branch,
            "exam": exam,
            "quota": record_quota,
            "category": record_category,
            "gender": record_gender,
            **analysis,
        })

    admission_fit_results = sorted(
        results,
        key=lambda item: (
            item["competitivenessScore"] is not None,
            item["competitivenessScore"]
            if item["competitivenessScore"] is not None
            else -1,
        ),
        reverse=True,
    )

    safety_results = sorted(
        results,
        key=lambda item: (
            item["safetyScore"] is not None,
            item["safetyScore"]
            if item["safetyScore"] is not None
            else float("-inf"),
        ),
        reverse=True,
    )

    return {
        "success": True,
        "jeeMainRank": jee_main_rank,
        "jeeAdvancedRank": jee_advanced_rank,
        "category": category,
        "gender": gender,
        "quota": quota,
        "totalOptions": len(results),
        "skippedMissingRank": skipped_missing_rank,
        "weighting": YEAR_WEIGHTS,
        "scoreDescription": (
            "Historical-fit index based on weighted closing ranks. "
            "It is not an admission probability or guarantee."
        ),
        "safetyRanking": safety_results,
        "admissionFitRanking": admission_fit_results,
    }


def print_ranking(title, options, limit=10):
    print(f"\n{title}")
    print("=" * len(title))

    for index, item in enumerate(options[:limit], start=1):
        print(f"\n{index}. {item['institute']}")
        print("   Branch:", item["branch"])
        print("   Exam:", item["exam"])
        print("   Student rank used:", item["studentRank"])
        print("   Safety score:", item["safetyScore"])
        print("   Admission-fit score:", item["competitivenessScore"])
        print("   Classification:", item["competitiveness"])
        print("   Data coverage:", item["dataCoverage"])
        print("   Years:", item["yearsAvailable"])
        print("   Trend:", item["cutoffTrend"])

        for year_data in item["yearlyAnalysis"]:
            print(
                f"   {year_data['year']}: "
                f"Opening = {year_data['openingRank']}, "
                f"Closing = {year_data['closingRank']}"
            )


if __name__ == "__main__":
    sample = analyse_cutoffs(
        jee_main_rank=5000,
        jee_advanced_rank=3000,
        category="OPEN",
        gender="Gender-Neutral",
        quota="AI",
    )

    print("Total college-branch options:", sample["totalOptions"])
    print("JEE Main rank:", sample["jeeMainRank"])
    print("JEE Advanced rank:", sample["jeeAdvancedRank"])
    print("Category:", sample["category"])
    print("Gender:", sample["gender"])
    print("Quota:", sample["quota"])
    print("Skipped due to missing rank:", sample["skippedMissingRank"])

    print_ranking(
        "TOP 10 HISTORICAL-FIT OPTIONS",
        sample["admissionFitRanking"],
    )

    print_ranking(
        "TOP 10 SAFETY-RANKED OPTIONS",
        sample["safetyRanking"],
    )
def get_valid_filter_values(records):
    return {
        "categories": sorted({
            str(record["category"]).strip()
            for record in records
            if record.get("category")
        }, key=str.casefold),

        "genders": sorted({
            str(record["gender"]).strip()
            for record in records
            if record.get("gender")
        }, key=str.casefold),

        "quotas": sorted({
            str(record["quota"]).strip()
            for record in records
            if record.get("quota")
        }, key=str.casefold)
    }


def validate_filter_value(value, valid_values, field_name):
    matched = next(
        (
            valid_value
            for valid_value in valid_values
            if valid_value.casefold() == value.casefold()
        ),
        None
    )

    if matched is None:
        raise ValueError(
            f"Invalid {field_name}. Supported values: "
            + ", ".join(valid_values)
        )

    return matched