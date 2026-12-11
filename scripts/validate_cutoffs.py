import pandas as pd
from pathlib import Path

# =====================================================
# COLLEGECOMPASS CLEANED DATA VALIDATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_FILE = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
    / "cleaned"
    / "all_cleaned_cutoffs.csv"
)

# =====================================================
# CHECK FILE
# =====================================================

if not DATA_FILE.exists():
    raise FileNotFoundError(
        f"Dataset not found: {DATA_FILE}"
    )

df = pd.read_csv(DATA_FILE)

# Convert ranks to numeric
df["Opening Rank"] = pd.to_numeric(
    df["Opening Rank"], errors="coerce"
)

df["Closing Rank"] = pd.to_numeric(
    df["Closing Rank"], errors="coerce"
)

# =====================================================
# 1. DATASET INFORMATION
# =====================================================

print("=" * 70)
print("COLLEGECOMPASS CLEANED DATA VALIDATION")
print("=" * 70)

print("\n1. DATASET INFORMATION")
print("-" * 50)

print("Dataset:", DATA_FILE.name)
print("Total records:", len(df))
print("Total colleges:", df["Institute"].nunique())
print("Total branches:", df["Academic Program Name"].nunique())
print("Years:", sorted(df["Year"].unique()))

# =====================================================
# 2. MISSING RANK ANALYSIS
# =====================================================

print("\n2. MISSING RANK ANALYSIS")
print("-" * 50)

missing = df[
    df["Opening Rank"].isna()
    | df["Closing Rank"].isna()
]

print("Records with missing ranks:", len(missing))

if len(missing) > 0:
    print("\nMissing ranks year-wise:")

    print(
        missing.groupby("Year")[
            ["Opening Rank", "Closing Rank"]
        ].apply(lambda x: x.isna().sum())
    )
else:
    print("PASS: No missing rank records.")

# =====================================================
# 3. INVALID RANK ANALYSIS
# =====================================================

print("\n3. INVALID RANK ANALYSIS")
print("-" * 50)

invalid = df[
    (
        df["Opening Rank"].notna()
        & (df["Opening Rank"] <= 0)
    )
    |
    (
        df["Closing Rank"].notna()
        & (df["Closing Rank"] <= 0)
    )
]

print("Invalid rank records:", len(invalid))

# =====================================================
# 4. RANK CONSISTENCY
# =====================================================

print("\n4. RANK CONSISTENCY")
print("-" * 50)

rank_errors = df[
    df["Opening Rank"].notna()
    & df["Closing Rank"].notna()
    & (df["Opening Rank"] > df["Closing Rank"])
]

print(
    "Opening rank greater than closing rank:",
    len(rank_errors)
)

# =====================================================
# 5. YEAR-WISE RECORDS
# =====================================================

print("\n5. YEAR-WISE RECORDS")
print("-" * 50)

year_counts = df.groupby("Year").size()

print(year_counts)

expected_counts = {
    2023: 10236,
    2024: 10036,
    2025: 11821
}

print("\nEXPECTED VS ACTUAL RECORDS")
print("-" * 50)

for year, expected in expected_counts.items():

    actual = int(year_counts.get(year, 0))

    status = "PASS" if actual == expected else "CHECK"

    print(
        f"{year}: Expected = {expected}, "
        f"Actual = {actual} [{status}]"
    )

# =====================================================
# 6. COLLEGE INFORMATION
# =====================================================

print("\n6. COLLEGE INFORMATION")
print("-" * 50)

print("Unique colleges:", df["Institute"].nunique())

print(
    df.groupby("Institute")
    .size()
    .sort_values(ascending=False)
    .head(15)
)

# =====================================================
# 7. BRANCH INFORMATION
# =====================================================

print("\n7. BRANCH INFORMATION")
print("-" * 50)

print(
    "Unique branches:",
    df["Academic Program Name"].nunique()
)

# =====================================================
# 8. SEAT TYPES
# =====================================================

print("\n8. SEAT TYPES")
print("-" * 50)

print(df["Seat Type"].value_counts())

# =====================================================
# 9. QUOTAS
# =====================================================

print("\n9. QUOTAS")
print("-" * 50)

print(df["Quota"].value_counts())

# =====================================================
# 10. GENDER CATEGORIES
# =====================================================

print("\n10. GENDER CATEGORIES")
print("-" * 50)

print(df["Gender"].value_counts())

# =====================================================
# 11. DUPLICATE CHECK
# =====================================================

print("\n11. DUPLICATE CHECK")
print("-" * 50)

duplicates = df.duplicated().sum()

print("Duplicate rows:", duplicates)

# =====================================================
# 12. REQUIRED FIELD CHECK
# =====================================================

print("\n12. REQUIRED FIELD CHECK")
print("-" * 50)

required_columns = [
    "Institute",
    "Academic Program Name",
    "Quota",
    "Seat Type",
    "Gender",
    "Year",
    "Opening Rank",
    "Closing Rank"
]

for column in required_columns:

    missing_count = df[column].isna().sum()

    print(
        f"{column}: {missing_count} missing values"
    )

# =====================================================
# 13. FINAL VALIDATION SUMMARY
# =====================================================

print("\n" + "=" * 70)
print("FINAL VALIDATION SUMMARY")
print("=" * 70)

print("Total cleaned records:", len(df))
print("Missing rank records:", len(missing))
print("Invalid rank records:", len(invalid))
print("Rank consistency errors:", len(rank_errors))
print("Duplicate rows:", duplicates)

year_check = all(
    int(year_counts.get(year, 0)) == expected
    for year, expected in expected_counts.items()
)

required_check = all(
    df[column].notna().all()
    for column in required_columns
)

if (
    len(missing) == 0
    and len(invalid) == 0
    and len(rank_errors) == 0
    and duplicates == 0
    and year_check
    and required_check
):
    print("\nRESULT: ALL VALIDATION CHECKS PASSED!")
else:
    print("\nRESULT: SOME VALIDATION CHECKS NEED ATTENTION.")

print("\nVALIDATION COMPLETED")
print("=" * 70)