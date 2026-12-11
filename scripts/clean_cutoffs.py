import pandas as pd
from pathlib import Path

# =====================================================
# COLLEGECOMPASS DATA CLEANING
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

INPUT_DIR = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
)

OUTPUT_DIR = INPUT_DIR / "cleaned"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

YEARS = [2023, 2024, 2025]

all_cleaned = []
all_excluded = []
summary = []


def clean_year(year):

    print("\n" + "=" * 65)
    print(f"CLEANING JOSAA {year}")
    print("=" * 65)

    file_path = INPUT_DIR / f"standardized_cutoffs_{year}.csv"

    df = pd.read_csv(file_path)

    original_count = len(df)

    # Remove completely empty rows
    df = df.dropna(how="all")

    # Remove exact duplicates
    df = df.drop_duplicates()

    # Remove records missing essential identifiers
    required_columns = [
        "Institute",
        "Academic Program Name",
        "Quota",
        "Seat Type",
        "Gender",
        "Year"
    ]

    missing_required = df[
        df[required_columns].isna().any(axis=1)
    ].copy()

    df = df.drop(missing_required.index)

    # Convert ranks to numeric
    df["Opening Rank"] = pd.to_numeric(
        df["Opening Rank"], errors="coerce"
    )

    df["Closing Rank"] = pd.to_numeric(
        df["Closing Rank"], errors="coerce"
    )

    # Identify invalid ranks
    invalid_ranks = df[
        (
            df["Opening Rank"].notna()
            & (df["Opening Rank"] <= 0)
        )
        |
        (
            df["Closing Rank"].notna()
            & (df["Closing Rank"] <= 0)
        )
        |
        (
            df["Opening Rank"].notna()
            & df["Closing Rank"].notna()
            & (df["Opening Rank"] > df["Closing Rank"])
        )
    ].copy()

    # Identify records with missing ranks
    missing_ranks = df[
        df["Opening Rank"].isna()
        | df["Closing Rank"].isna()
    ].copy()

    # Prediction dataset: only valid rank records
    excluded_indices = set(
        missing_required.index
    ) | set(
        invalid_ranks.index
    ) | set(
        missing_ranks.index
    )

    excluded = df.loc[
        df.index.intersection(excluded_indices)
    ].copy()

    excluded["Exclusion Reason"] = "Missing or invalid rank"

    if len(missing_required) > 0:
        missing_required["Exclusion Reason"] = (
            "Missing required information"
        )
        excluded = pd.concat(
            [excluded, missing_required]
        )

    # Keep only records with both valid ranks
    cleaned = df.drop(
        index=invalid_ranks.index.union(
            missing_ranks.index
        )
    ).copy()

    # Sort records
    cleaned = cleaned.sort_values(
        [
            "Institute",
            "Academic Program Name",
            "Seat Type",
            "Gender"
        ]
    )

    # Save year-wise cleaned data
    cleaned.to_csv(
        OUTPUT_DIR / f"cleaned_cutoffs_{year}.csv",
        index=False
    )

    all_cleaned.append(cleaned)
    all_excluded.append(excluded)

    summary.append({
        "Year": year,
        "Original Records": original_count,
        "Cleaned Records": len(cleaned),
        "Missing Rank Records": len(missing_ranks),
        "Invalid Rank Records": len(invalid_ranks),
        "Missing Required Fields": len(missing_required)
    })

    print("Original records:", original_count)
    print("Cleaned records:", len(cleaned))
    print("Missing rank records:", len(missing_ranks))
    print("Invalid rank records:", len(invalid_ranks))
    print("Missing required fields:", len(missing_required))


# =====================================================
# PROCESS ALL YEARS
# =====================================================

for year in YEARS:
    clean_year(year)


# =====================================================
# COMBINE DATA
# =====================================================

combined_cleaned = pd.concat(
    all_cleaned,
    ignore_index=True
)

combined_excluded = pd.concat(
    all_excluded,
    ignore_index=True
)

summary_df = pd.DataFrame(summary)

combined_cleaned.to_csv(
    OUTPUT_DIR / "all_cleaned_cutoffs.csv",
    index=False
)

combined_excluded.to_csv(
    OUTPUT_DIR / "excluded_records.csv",
    index=False
)

summary_df.to_csv(
    OUTPUT_DIR / "cleaning_summary.csv",
    index=False
)


# =====================================================
# FINAL REPORT
# =====================================================

print("\n" + "=" * 65)
print("COLLEGECOMPASS CLEANING SUMMARY")
print("=" * 65)

print(summary_df.to_string(index=False))

print("\nTOTAL ORIGINAL RECORDS:", sum(
    item["Original Records"] for item in summary
))

print("TOTAL CLEANED RECORDS:", len(combined_cleaned))

print("TOTAL EXCLUDED RECORDS:", len(combined_excluded))

print("\nUNIQUE COLLEGES:", combined_cleaned["Institute"].nunique())

print(
    "UNIQUE BRANCHES:",
    combined_cleaned["Academic Program Name"].nunique()
)

print("\nOUTPUT DIRECTORY:")
print(OUTPUT_DIR)

print("\nCLEANING COMPLETED SUCCESSFULLY!")