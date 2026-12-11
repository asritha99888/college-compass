from bs4 import BeautifulSoup
from pathlib import Path
import pandas as pd

# =====================================================
# 1. PROJECT CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

RAW_DIR = BASE_DIR / "cutof_data" / "raw"
OUTPUT_DIR = BASE_DIR / "cutof_data" / "extracted"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

FILES = {
    2023: RAW_DIR / "JoSAA 2023.html",
    2024: RAW_DIR / "JoSAA 2024.html",
    2025: RAW_DIR / "JoSAA.html"
}

COLUMNS = [
    "Institute",
    "Academic Program Name",
    "Quota",
    "Seat Type",
    "Gender",
    "Opening Rank",
    "Closing Rank"
]


# =====================================================
# 2. EXTRACT DATA FROM HTML
# =====================================================

def extract_year_data(year, file_path):

    print("\n" + "=" * 65)
    print(f"JOSAA {year} DATA INSPECTION")
    print("=" * 65)

    if not file_path.exists():
        print("ERROR: File not found:", file_path)
        return None

    html = file_path.read_text(
        encoding="utf-8",
        errors="ignore"
    )

    soup = BeautifulSoup(html, "html.parser")

    tables = soup.find_all("table")

    print("\nTotal tables:", len(tables))

    if not tables:
        print("ERROR: No tables found.")
        return None

    # Select table containing the most rows
    table = max(
        tables,
        key=lambda t: len(t.find_all("tr"))
    )

    rows = table.find_all("tr")

    print("Total table rows:", len(rows))

    data = []
    invalid_rows = []

    for index, row in enumerate(rows[1:], start=2):

        cells = row.find_all(["td", "th"])

        values = [
            cell.get_text(" ", strip=True)
            for cell in cells
        ]

        if len(values) == 7:
            data.append(values)

        else:
            invalid_rows.append({
                "Row": index,
                "Column Count": len(values),
                "Values": str(values)
            })

    df = pd.DataFrame(data, columns=COLUMNS)

    # Normalize text
    for column in ["Institute", "Academic Program Name"]:

        df[column] = (
            df[column]
            .fillna("")
            .str.replace(r"\s+", " ", regex=True)
            .str.strip()
        )

    # Remove empty college and branch records
    valid_df = df[
        (df["Institute"] != "")
        & (df["Academic Program Name"] != "")
    ].copy()

    # Convert ranks into numeric values
    for column in ["Opening Rank", "Closing Rank"]:

        valid_df[column] = pd.to_numeric(
            valid_df[column],
            errors="coerce"
        )

    # =================================================
    # 3. BASIC STATISTICS
    # =================================================

    colleges = set(valid_df["Institute"].unique())

    branches = set(
        valid_df["Academic Program Name"].unique()
    )

    print("\n========== BASIC STATISTICS ==========")

    print("Cutoff records:", len(df))
    print("Valid records:", len(valid_df))
    print("Invalid rows:", len(invalid_rows))

    print(
        "Empty institute records:",
        (df["Institute"] == "").sum()
    )

    print("Unique colleges:", len(colleges))
    print("Unique branches:", len(branches))

    # =================================================
    # 4. RECORDS PER COLLEGE
    # =================================================

    college_counts = (
        valid_df.groupby("Institute")
        .size()
        .sort_values(ascending=False)
    )

    print("\n========== RECORDS PER COLLEGE ==========")
    print(college_counts.to_string())

    college_counts.to_csv(
        OUTPUT_DIR / f"college_counts_{year}.csv",
        header=["Cutoff Records"]
    )

    # =================================================
    # 5. BRANCHES PER COLLEGE
    # =================================================

    branch_counts = (
        valid_df.groupby("Institute")[
            "Academic Program Name"
        ].nunique()
        .sort_values(ascending=False)
    )

    print("\n========== BRANCHES PER COLLEGE ==========")
    print(branch_counts.to_string())

    branch_counts.to_csv(
        OUTPUT_DIR / f"branch_counts_{year}.csv",
        header=["Unique Branches"]
    )

    # =================================================
    # 6. DUPLICATE RECORDS
    # =================================================

    duplicates = valid_df.duplicated(
        subset=COLUMNS
    ).sum()

    print("\nDuplicate records:", duplicates)

    # =================================================
    # 7. INVALID ROW REPORT
    # =================================================

    pd.DataFrame(invalid_rows).to_csv(
        OUTPUT_DIR / f"invalid_rows_{year}.csv",
        index=False
    )

        # =================================================
    # 8. RANK VALIDATION
    # =================================================

    # Records where both ranks are missing
    missing_both_ranks = valid_df[
        valid_df["Opening Rank"].isna()
        & valid_df["Closing Rank"].isna()
    ]

    # Records where only one rank is missing
    missing_one_rank = valid_df[
        valid_df["Opening Rank"].isna()
        ^ valid_df["Closing Rank"].isna()
    ]

    # Negative rank values
    negative_ranks = valid_df[
        (valid_df["Opening Rank"] < 0)
        | (valid_df["Closing Rank"] < 0)
    ]

    # Opening rank greater than closing rank
    reversed_ranks = valid_df[
        valid_df["Opening Rank"].notna()
        & valid_df["Closing Rank"].notna()
        & (
            valid_df["Opening Rank"]
            > valid_df["Closing Rank"]
        )
    ]

    print("\n========== RANK VALIDATION ==========")

    print(
        "Records with both ranks missing:",
        len(missing_both_ranks)
    )

    print(
        "Records with one rank missing:",
        len(missing_one_rank)
    )

    print(
        "Records with negative ranks:",
        len(negative_ranks)
    )

    print(
        "Records with opening rank > closing rank:",
        len(reversed_ranks)
    )

    # Save separate reports

    missing_both_ranks.to_csv(
        OUTPUT_DIR / f"missing_both_ranks_{year}.csv",
        index=False
    )

    missing_one_rank.to_csv(
        OUTPUT_DIR / f"missing_one_rank_{year}.csv",
        index=False
    )

    negative_ranks.to_csv(
        OUTPUT_DIR / f"negative_ranks_{year}.csv",
        index=False
    )

    reversed_ranks.to_csv(
        OUTPUT_DIR / f"reversed_ranks_{year}.csv",
        index=False
    )

    # Only genuine rank inconsistencies are flagged here
    invalid_ranks = pd.concat([
        negative_ranks,
        reversed_ranks
    ]).drop_duplicates()

    print(
        "\nGenuinely suspicious rank records:",
        len(invalid_ranks)
    )
    # =================================================
    # 9. SAVE EXTRACTED CUTOFF DATA
    # =================================================

    valid_df.to_csv(
        OUTPUT_DIR / f"josaa_cutoffs_{year}.csv",
        index=False
    )

    print("\nExtracted cutoff data saved.")

    # =================================================
    # 10. RETURN RESULTS
    # =================================================

    return {
        "data": valid_df,
        "colleges": colleges,
        "branches": branches,
        "records": len(df),
        "valid_records": len(valid_df),
        "duplicates": int(duplicates),
        "invalid_rows": len(invalid_rows),
        "invalid_ranks": len(invalid_ranks)
    }


# =====================================================
# 11. MAIN FUNCTION
# =====================================================

def main():

    results = {}

    for year, file_path in FILES.items():

        result = extract_year_data(year, file_path)

        if result is not None:
            results[year] = result

    if not results:
        print("\nNo data extracted.")
        return

    # =================================================
    # 12. YEAR-WISE COMPARISON
    # =================================================

    print("\n")
    print("=" * 65)
    print("YEAR-WISE COMPARISON")
    print("=" * 65)

    for year in sorted(results):

        result = results[year]

        print(f"\nYEAR: {year}")

        print("Cutoff records:", result["records"])
        print("Valid records:", result["valid_records"])
        print("Unique colleges:", len(result["colleges"]))
        print("Unique branches:", len(result["branches"]))
        print("Duplicates:", result["duplicates"])
        print("Invalid rows:", result["invalid_rows"])
        print("Suspicious ranks:", result["invalid_ranks"])

    # =================================================
    # 13. COLLEGE COMPARISON
    # =================================================

    comparison_pairs = [
        (2023, 2024),
        (2024, 2025),
        (2023, 2025)
    ]

    for year1, year2 in comparison_pairs:

        if year1 not in results or year2 not in results:
            continue

        colleges1 = results[year1]["colleges"]
        colleges2 = results[year2]["colleges"]

        common = colleges1 & colleges2
        missing = colleges1 - colleges2
        new = colleges2 - colleges1

        print("\n")
        print("=" * 65)
        print(f"COLLEGE COMPARISON: {year1} vs {year2}")
        print("=" * 65)

        print("\nCommon colleges:", len(common))

        print(f"\nPresent in {year1} but missing in {year2}:")

        for college in sorted(missing):
            print("-", college)

        print(f"\nNew colleges in {year2}:")

        for college in sorted(new):
            print("+", college)

        comparison_data = []

        for college in sorted(missing):

            comparison_data.append({
                "Institute": college,
                "Status": f"Missing in {year2}"
            })

        for college in sorted(new):

            comparison_data.append({
                "Institute": college,
                "Status": f"New in {year2}"
            })

        pd.DataFrame(
            comparison_data,
            columns=["Institute", "Status"]
        ).to_csv(
            OUTPUT_DIR /
            f"college_comparison_{year1}_{year2}.csv",
            index=False
        )

    # =================================================
    # 14. BRANCH COMPARISON
    # =================================================

    for year1, year2 in comparison_pairs:

        if year1 not in results or year2 not in results:
            continue

        branches1 = results[year1]["branches"]
        branches2 = results[year2]["branches"]

        print("\n")
        print("=" * 65)
        print(f"BRANCH COMPARISON: {year1} vs {year2}")
        print("=" * 65)

        print("Common branches:", len(branches1 & branches2))

        print(f"\nBranches missing in {year2}:")

        for branch in sorted(branches1 - branches2):
            print("-", branch)

        print(f"\nNew branches in {year2}:")

        for branch in sorted(branches2 - branches1):
            print("+", branch)

        branch_comparison = []

        for branch in sorted(branches1 | branches2):

            branch_comparison.append({
                "Branch": branch,
                str(year1): branch in branches1,
                str(year2): branch in branches2
            })

        pd.DataFrame(branch_comparison).to_csv(
            OUTPUT_DIR /
            f"branch_comparison_{year1}_{year2}.csv",
            index=False
        )

    # =================================================
    # 15. FINAL SUMMARY CSV
    # =================================================

    summary = []

    for year, result in sorted(results.items()):

        summary.append({
            "Year": year,
            "Cutoff Records": result["records"],
            "Valid Records": result["valid_records"],
            "Unique Colleges": len(result["colleges"]),
            "Unique Branches": len(result["branches"]),
            "Duplicate Records": result["duplicates"],
            "Invalid Rows": result["invalid_rows"],
            "Suspicious Ranks": result["invalid_ranks"]
        })

    summary_df = pd.DataFrame(summary)

    summary_path = OUTPUT_DIR / "year_comparison.csv"

    summary_df.to_csv(
        summary_path,
        index=False
    )

    print("\n========== FINAL SUMMARY ==========")
    print(summary_df.to_string(index=False))

    print("\nSummary saved:", summary_path)

    # =================================================
    # 16. COMPLETION
    # =================================================

    print("\n")
    print("=" * 65)
    print("JOSAA INSPECTION COMPLETED")
    print("=" * 65)

    print("\nReports saved inside:")
    print(OUTPUT_DIR)

    print("\nAll original HTML files remain unchanged.")


# =====================================================
# 17. RUN SCRIPT
# =====================================================

if __name__ == "__main__":
    main()