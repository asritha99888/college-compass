import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_FILE = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
    / "all_years_cutoffs.csv"
)

OUTPUT_DIR = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
    / "missing_rank_analysis"
)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_FILE)

# Identify records with missing ranks
missing = df[
    df["Opening Rank"].isna()
    | df["Closing Rank"].isna()
].copy()

# Separate missing rank types
both_missing = missing[
    missing["Opening Rank"].isna()
    & missing["Closing Rank"].isna()
]

opening_missing = missing[
    missing["Opening Rank"].isna()
    & missing["Closing Rank"].notna()
]

closing_missing = missing[
    missing["Opening Rank"].notna()
    & missing["Closing Rank"].isna()
]

print("=" * 65)
print("COLLEGECOMPASS MISSING RANK INVESTIGATION")
print("=" * 65)

print("\nTOTAL MISSING RECORDS:", len(missing))
print("Both ranks missing:", len(both_missing))
print("Only opening rank missing:", len(opening_missing))
print("Only closing rank missing:", len(closing_missing))

# Save detailed records
missing.to_csv(
    OUTPUT_DIR / "all_missing_rank_records.csv",
    index=False
)

both_missing.to_csv(
    OUTPUT_DIR / "both_ranks_missing.csv",
    index=False
)

opening_missing.to_csv(
    OUTPUT_DIR / "opening_rank_missing.csv",
    index=False
)

closing_missing.to_csv(
    OUTPUT_DIR / "closing_rank_missing.csv",
    index=False
)

# Year-wise analysis
year_summary = missing.groupby("Year").agg(
    Total_Missing=("Year", "size"),
    Opening_Missing=("Opening Rank", lambda x: x.isna().sum()),
    Closing_Missing=("Closing Rank", lambda x: x.isna().sum())
).reset_index()

print("\nYEAR-WISE ANALYSIS")
print(year_summary.to_string(index=False))

year_summary.to_csv(
    OUTPUT_DIR / "year_summary.csv",
    index=False
)

# College-wise analysis
college_summary = missing.groupby("Institute").agg(
    Missing_Records=("Institute", "size")
).sort_values(
    "Missing_Records",
    ascending=False
).reset_index()

print("\nTOP 15 COLLEGES WITH MISSING RANKS")
print(college_summary.head(15).to_string(index=False))

college_summary.to_csv(
    OUTPUT_DIR / "college_summary.csv",
    index=False
)

# Category-wise analysis
category_summary = missing.groupby("Seat Type").size().reset_index(
    name="Missing_Records"
)

print("\nCATEGORY-WISE ANALYSIS")
print(category_summary.to_string(index=False))

category_summary.to_csv(
    OUTPUT_DIR / "category_summary.csv",
    index=False
)

# Branch-wise analysis
branch_summary = missing.groupby("Academic Program Name").size().reset_index(
    name="Missing_Records"
).sort_values(
    "Missing_Records",
    ascending=False
)

print("\nTOP 15 BRANCHES WITH MISSING RANKS")
print(branch_summary.head(15).to_string(index=False))

branch_summary.to_csv(
    OUTPUT_DIR / "branch_summary.csv",
    index=False
)

print("\nREPORTS SAVED TO:")
print(OUTPUT_DIR)

print("\n" + "=" * 65)
print("INVESTIGATION COMPLETED")
print("=" * 65)
