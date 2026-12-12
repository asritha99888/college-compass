
import csv
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

CSV_FILE = (
    BASE_DIR
    / "cutof_data"
    / "extracted"
    / "standardized"
    / "cleaned"
    / "all_cleaned_cutoffs.csv"
)

OUTPUT_DIR = Path(__file__).resolve().parent / "data"
JSON_FILE = OUTPUT_DIR / "cutoffs.json"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def get_exam(institute):
    """
    Assign the rank type used for the institute in JoSAA counselling.
    IIT institutes use JEE Advanced; the remaining institutes in this
    dataset use JEE Main.
    """
    normalized_name = institute.strip().casefold()

    if normalized_name.startswith("indian institute of technology"):
        return "JEE_ADVANCED"

    return "JEE_MAIN"


def main():
    if not CSV_FILE.exists():
        raise FileNotFoundError(f"CSV file not found: {CSV_FILE}")

    records = []

    with CSV_FILE.open(
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        reader = csv.DictReader(file)

        required_columns = {
            "Standardized Institute",
            "Original Institute",
            "Academic Program Name",
            "Quota",
            "Seat Type",
            "Gender",
            "Opening Rank",
            "Closing Rank",
            "Year",
        }

        missing_columns = required_columns - set(reader.fieldnames or [])

        if missing_columns:
            raise ValueError(
                f"Missing CSV columns: {sorted(missing_columns)}"
            )

        for row in reader:
            institute = row["Standardized Institute"].strip()

            records.append({
                "institute": institute,
                "originalInstitute": row["Original Institute"].strip(),
                "exam": get_exam(institute),
                "branch": row["Academic Program Name"].strip(),
                "quota": row["Quota"].strip(),
                "category": row["Seat Type"].strip(),
                "gender": row["Gender"].strip(),
                "openingRank": int(float(row["Opening Rank"])),
                "closingRank": int(float(row["Closing Rank"])),
                "year": int(row["Year"]),
            })

    with JSON_FILE.open("w", encoding="utf-8") as file:
        json.dump(records, file, ensure_ascii=False, indent=2)

    institutes = {}

    for record in records:
        institutes.setdefault(record["institute"], record["exam"])

    advanced_count = sum(
        1 for exam in institutes.values()
        if exam == "JEE_ADVANCED"
    )

    main_count = sum(
        1 for exam in institutes.values()
        if exam == "JEE_MAIN"
    )

    print("JSON conversion completed!")
    print(f"Total records: {len(records)}")
    print(f"Unique institutes: {len(institutes)}")
    print(f"JEE Advanced institutes: {advanced_count}")
    print(f"JEE Main institutes: {main_count}")
    print(f"Output file: {JSON_FILE}")


if __name__ == "__main__":
    main()

