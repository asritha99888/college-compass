import pandas as pd
from pathlib import Path


# Project paths
BASE_DIR = Path(__file__).resolve().parent.parent

RAW_DIR = BASE_DIR / "cutof_data" / "raw"

OUTPUT_DIR = BASE_DIR / "cutof_data" / "extracted"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def extract_cutoffs(year):

    input_file = RAW_DIR / f"JoSAA {year}.html"

    print(f"\nProcessing JoSAA {year}...")

    if not input_file.exists():
        print("File not found:", input_file)
        return

    # Read HTML table
    tables = pd.read_html(input_file)

    if not tables:
        print("No tables found!")
        return

    # Combine tables
    df = pd.concat(tables, ignore_index=True)
    # Convert all columns to strings
    df = df.astype("string")

    # Clean column names
    df.columns = df.columns.str.strip()

    # Clean text values
    for column in df.columns:
        df[column] = df[column].str.strip()

    # Remove completely empty rows
    df = df.dropna(how="all")

    # Add year
    df.insert(0, "year", year)

    # Save JSON
    json_file = OUTPUT_DIR / f"josaa_{year}.json"

    df.to_json(
        json_file,
        orient="records",
        indent=4,
        force_ascii=False
    )

    # Save CSV as backup
    csv_file = OUTPUT_DIR / f"josaa_{year}.csv"

    df.to_csv(csv_file, index=False)

    print("\nExtraction successful!")

    print("Total records:", len(df))

    print("Unique institutes:",
          df["Institute"].nunique())

    print("Unique programs:",
          df["Academic Program Name"].nunique())

    print("JSON saved:", json_file)

    print("CSV saved:", csv_file)


if __name__ == "__main__":

    extract_cutoffs(2024)