from pathlib import Path
import pandas as pd
from difflib import SequenceMatcher

# =====================================================
# 1. PROJECT CONFIGURATION
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "cutof_data" / "extracted"

YEARS = [2023, 2024, 2025]

INPUT_FILES = {
    year: DATA_DIR / f"josaa_cutoffs_{year}.csv"
    for year in YEARS
}

MAPPING_FILE = DATA_DIR / "college_name_mapping.csv"

OUTPUT_DIR = DATA_DIR / "standardized"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


# =====================================================
# 2. COLLECT ALL COLLEGE NAMES
# =====================================================

def collect_college_names():

    all_colleges = set()

    for year, file_path in INPUT_FILES.items():

        if not file_path.exists():

            print(f"WARNING: Missing file for {year}")
            continue

        df = pd.read_csv(file_path)

        if "Institute" not in df.columns:

            print(f"ERROR: Institute column missing in {year}")
            continue

        colleges = (
            df["Institute"]
            .dropna()
            .astype(str)
            .str.replace(r"\s+", " ", regex=True)
            .str.strip()
        )

        all_colleges.update(colleges.unique())

    return sorted(all_colleges)


# =====================================================
# 3. FIND SIMILAR COLLEGE NAMES
# =====================================================

def similarity(name1, name2):

    return SequenceMatcher(
        None,
        name1.lower(),
        name2.lower()
    ).ratio()


def find_similar_names(colleges):

    suggestions = []

    for college in colleges:

        best_match = ""
        best_score = 0

        for other in colleges:

            if college == other:
                continue

            score = similarity(college, other)

            if score > best_score:

                best_score = score
                best_match = other

        suggestions.append({

            "Original Name": college,

            "Standardized Name": college,

            "Suggested Similar Name": (
                best_match if best_score >= 0.80 else ""
            ),

            "Similarity Score": round(best_score, 3)

        })

    return pd.DataFrame(suggestions)


# =====================================================
# 4. GENERATE MAPPING TEMPLATE
# =====================================================

def create_mapping_template():

    colleges = collect_college_names()

    print("\nTOTAL UNIQUE COLLEGE NAMES:", len(colleges))

    mapping_df = find_similar_names(colleges)

    mapping_df.to_csv(
        MAPPING_FILE,
        index=False
    )

    print("\nCollege mapping template created!")

    print("\nFile location:")
    print(MAPPING_FILE)

    print("\nReview the following columns:")

    print("Original Name")
    print("Standardized Name")
    print("Suggested Similar Name")
    print("Similarity Score")

    print("\nIMPORTANT:")
    print("Only change Standardized Name when you")
    print("have confirmed that two names represent")
    print("the same institution.")

    print("\nAfter reviewing, run this script again.")


# =====================================================
# 5. APPLY COLLEGE NAME MAPPING
# =====================================================

def apply_mapping():

    mapping_df = pd.read_csv(MAPPING_FILE)

    required_columns = [
        "Original Name",
        "Standardized Name"
    ]

    for column in required_columns:

        if column not in mapping_df.columns:

            raise ValueError(
                f"Missing mapping column: {column}"
            )

    mapping_df["Original Name"] = (
        mapping_df["Original Name"]
        .astype(str)
        .str.strip()
    )

    mapping_df["Standardized Name"] = (
        mapping_df["Standardized Name"]
        .fillna("")
        .astype(str)
        .str.strip()
    )

    if mapping_df["Original Name"].duplicated().any():

        raise ValueError(
            "Duplicate Original Name entries found."
        )

    if (mapping_df["Standardized Name"] == "").any():

        raise ValueError(
            "Some Standardized Name values are empty. "
            "Please complete the mapping CSV."
        )

    name_mapping = dict(
        zip(
            mapping_df["Original Name"],
            mapping_df["Standardized Name"]
        )
    )

    return name_mapping


# =====================================================
# 6. STANDARDIZE ALL THREE YEARS
# =====================================================

def standardize_year(year, name_mapping):

    file_path = INPUT_FILES[year]

    if not file_path.exists():

        print(f"\nWARNING: Missing {year} data.")
        return None

    df = pd.read_csv(file_path)

    df["Institute"] = (
        df["Institute"]
        .fillna("")
        .astype(str)
        .str.replace(r"\s+", " ", regex=True)
        .str.strip()
    )

    # Preserve the original college name
    df["Original Institute"] = df["Institute"]

    # Apply standardized college name
    df["Standardized Institute"] = (
        df["Institute"].map(name_mapping)
    )

    missing_names = df[
        df["Standardized Institute"].isna()
    ]["Original Institute"].unique()

    if len(missing_names) > 0:

        print("\nERROR: Unmapped colleges in", year)

        for name in missing_names:
            print("-", name)

        raise ValueError(
            f"Complete college mapping for {year} first."
        )

    # Add year information
    df["Year"] = year

    output_file = (
        OUTPUT_DIR / f"standardized_cutoffs_{year}.csv"
    )

    df.to_csv(
        output_file,
        index=False
    )

    print(
        f"\n{year}: {len(df)} records standardized."
    )

    print("Saved:", output_file)

    return df


# =====================================================
# 7. COMBINE HISTORICAL DATA
# =====================================================

def combine_all_years(datasets):

    combined_df = pd.concat(
        datasets,
        ignore_index=True
    )

    output_file = (
        OUTPUT_DIR / "all_years_cutoffs.csv"
    )

    combined_df.to_csv(
        output_file,
        index=False
    )

    print("\n" + "=" * 60)
    print("COMBINED HISTORICAL DATASET")
    print("=" * 60)

    print("Total records:", len(combined_df))

    print(
        "Unique colleges:",
        combined_df["Standardized Institute"].nunique()
    )

    print(
        "Unique branches:",
        combined_df["Academic Program Name"].nunique()
    )

    print(
        "Years:",
        sorted(combined_df["Year"].unique())
    )

    print("\nSaved:", output_file)

    return combined_df


# =====================================================
# 8. COLLEGE-WISE YEAR SUMMARY
# =====================================================

def generate_college_summary(combined_df):

    summary = (
        combined_df.groupby(
            ["Standardized Institute", "Year"]
        )
        .agg(
            Cutoff_Records=("Institute", "size"),
            Unique_Branches=(
                "Academic Program Name",
                "nunique"
            )
        )
        .reset_index()
    )

    output_file = (
        OUTPUT_DIR / "college_year_summary.csv"
    )

    summary.to_csv(
        output_file,
        index=False
    )

    print("\nCollege summary saved:", output_file)


# =====================================================
# 9. MAIN FUNCTION
# =====================================================

def main():

    print("=" * 65)
    print("COLLEGECOMPASS COLLEGE NAME STANDARDIZATION")
    print("=" * 65)

    # First run: generate mapping template
    if not MAPPING_FILE.exists():

        create_mapping_template()

        print("\nFIRST STAGE COMPLETED.")
        print("Review the mapping CSV and run again.")

        return

    # Second run: apply reviewed mapping
    print("\nLoading college name mapping...")

    name_mapping = apply_mapping()

    print(
        "Total mapped college names:",
        len(name_mapping)
    )

    datasets = []

    for year in YEARS:

        df = standardize_year(
            year,
            name_mapping
        )

        if df is not None:
            datasets.append(df)

    if not datasets:

        print("\nNo datasets available.")
        return

    # Combine all years
    combined_df = combine_all_years(datasets)

    # Generate college summary
    generate_college_summary(combined_df)

    print("\n" + "=" * 65)
    print("STANDARDIZATION COMPLETED")
    print("=" * 65)

    print("\nOutput directory:")
    print(OUTPUT_DIR)


if __name__ == "__main__":
    main()