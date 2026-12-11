import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

FILE = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
    / "all_years_cutoffs.csv"
)

df = pd.read_csv(FILE)

KEY_COLUMNS = [
    "Institute",
    "Academic Program Name",
    "Year",
    "Quota",
    "Seat Type",
    "Gender"
]

duplicates = df[
    df.duplicated(subset=KEY_COLUMNS, keep=False)
]

print("=" * 65)
print("COLLEGECOMPASS DUPLICATE COMBINATION CHECK")
print("=" * 65)

print("\nTotal duplicate combination records:", len(duplicates))

if len(duplicates) > 0:

    print("\nDuplicate combinations:")

    print(
        duplicates.sort_values(KEY_COLUMNS).to_string(index=False)
    )

    duplicates.to_csv(
        BASE_DIR / "cutof_data" / "extracted" /
        "standardized" / "duplicate_combinations.csv",
        index=False
    )

    print("\nSaved duplicate records.")

else:

    print("\nNo duplicate cutoff combinations found.")

print("\n" + "=" * 65)
print("CHECK COMPLETED")
print("=" * 65)