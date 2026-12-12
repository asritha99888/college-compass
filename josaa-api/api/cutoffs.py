

import json
import sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

# Make the josaa-api directory importable.
BASE_DIR = Path(__file__).resolve().parent.parent

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from cutoff_analysis import analyse_cutoffs


DATA_FILE = BASE_DIR / "data" / "cutoffs.json"

VALID_YEARS = {"2023", "2024", "2025"}


def load_cutoffs():
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            f"JoSAA cutoff JSON file was not found: {DATA_FILE}"
        )

    with DATA_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def get_metadata(records):
    institutes = sorted({
        record["institute"].strip()
        for record in records
        if record.get("institute")
    }, key=str.casefold)

    branches = sorted({
        record["branch"].strip()
        for record in records
        if record.get("branch")
    }, key=str.casefold)

    return {
        "success": True,
        "totalRecords": len(records),
        "totalInstitutes": len(institutes),
        "totalBranches": len(branches),
        "institutes": institutes,
        "branches": branches
    }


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


def parse_optional_rank(query, parameter_name):
    value = query.get(parameter_name, [""])[0].strip()

    if not value:
        return None

    try:
        rank = int(value)

        if rank <= 0:
            raise ValueError()

        return rank

    except ValueError:
        raise ValueError(
            f"{parameter_name} must be a positive whole number."
        )


def get_rank_status(student_rank, opening_rank, closing_rank):
    if student_rank < opening_rank:
        return "better_than_historical_opening"

    if student_rank <= closing_rank:
        return "within_historical_range"

    return "beyond_historical_closing"


class handler(BaseHTTPRequestHandler):

    def send_json(self, status_code, data):
        response = json.dumps(
            data,
            ensure_ascii=False
        ).encode("utf-8")

        self.send_response(status_code)
        self.send_header(
            "Content-Type",
            "application/json; charset=utf-8"
        )
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header(
            "Access-Control-Allow-Methods",
            "GET, OPTIONS"
        )
        self.send_header(
            "Access-Control-Allow-Headers",
            "Content-Type"
        )
        self.end_headers()
        self.wfile.write(response)

    def do_OPTIONS(self):
        self.send_json(200, {"success": True})

    def do_GET(self):
        try:
            parsed_url = urlparse(self.path)
            path = parsed_url.path.rstrip("/")

            # METADATA ENDPOINT
            if path == "/api/metadata":
                records = load_cutoffs()
                metadata = get_metadata(records)

                self.send_json(200, metadata)
                return

            # CUTOFF ENDPOINT
            if path != "/api/cutoffs":
                self.send_json(404, {
                    "success": False,
                    "error": "Endpoint not found."
                })
                return

            query = parse_qs(parsed_url.query)

            # Validate required parameters.
            required = ["category", "gender", "quota"]

            missing = [
                field
                for field in required
                if not query.get(field, [""])[0].strip()
            ]

            if missing:
                self.send_json(400, {
                    "success": False,
                    "error": "Missing required query parameters.",
                    "missing": missing
                })
                return

            # Read both exam ranks.
            try:
                jee_main_rank = parse_optional_rank(
                    query,
                    "jee_main_rank"
                )

                jee_advanced_rank = parse_optional_rank(
                    query,
                    "jee_advanced_rank"
                )

            except ValueError as error:
                self.send_json(400, {
                    "success": False,
                    "error": str(error)
                })
                return

            if (
                jee_main_rank is None
                and jee_advanced_rank is None
            ):
                self.send_json(400, {
                    "success": False,
                    "error": (
                        "Provide at least one rank: "
                        "jee_main_rank or jee_advanced_rank."
                    )
                })
                return

            # Load dataset.
            records = load_cutoffs()

            # Validate category, gender and quota.
            category = query["category"][0].strip()
            gender = query["gender"][0].strip()
            quota = query["quota"][0].strip()

            valid_values = get_valid_filter_values(records)

            try:
                category = validate_filter_value(
                    category,
                    valid_values["categories"],
                    "category"
                )

                gender = validate_filter_value(
                    gender,
                    valid_values["genders"],
                    "gender"
                )

                quota = validate_filter_value(
                    quota,
                    valid_values["quotas"],
                    "quota"
                )

            except ValueError as error:
                self.send_json(400, {
                    "success": False,
                    "error": str(error)
                })
                return

            # Validate optional year.
            year = query.get("year", [""])[0].strip()

            if year and year not in VALID_YEARS:
                self.send_json(400, {
                    "success": False,
                    "error": "Year must be 2023, 2024 or 2025."
                })
                return

            # Apply common filters.
            filtered_records = []

            for record in records:
                if record["category"].casefold() != category.casefold():
                    continue

                if record["gender"].casefold() != gender.casefold():
                    continue

                if record["quota"].casefold() != quota.casefold():
                    continue

                if year and str(record["year"]) != year:
                    continue

                filtered_records.append(record)

            # Build individual cutoff results.
            individual_results = []
            skipped_missing_rank = 0
            skipped_unknown_exam = 0

            for record in filtered_records:
                exam = record.get("exam")

                if exam == "JEE_MAIN":
                    student_rank = jee_main_rank

                elif exam == "JEE_ADVANCED":
                    student_rank = jee_advanced_rank

                else:
                    skipped_unknown_exam += 1
                    continue

                if student_rank is None:
                    skipped_missing_rank += 1
                    continue

                result = record.copy()
                result["studentRank"] = student_rank
                result["rankStatus"] = get_rank_status(
                    student_rank,
                    record["openingRank"],
                    record["closingRank"]
                )

                individual_results.append(result)

            # Run existing analysis engine.
            analysis = analyse_cutoffs(
                jee_main_rank=jee_main_rank,
                jee_advanced_rank=jee_advanced_rank,
                category=category,
                gender=gender,
                quota=quota,
                data=filtered_records
            )

            # Send response.
            self.send_json(200, {
                "success": True,
                "jeeMainRank": jee_main_rank,
                "jeeAdvancedRank": jee_advanced_rank,
                "category": category,
                "gender": gender,
                "quota": quota,
                "year": year if year else "all",

                "count": len(individual_results),
                "skippedMissingRankRecords": skipped_missing_rank,
                "skippedUnknownExamRecords": skipped_unknown_exam,

                "results": individual_results,

                "totalOptions": analysis["totalOptions"],
                "skippedMissingRankOptions": analysis["skippedMissingRank"],
                "weighting": analysis["weighting"],
                "scoreDescription": analysis["scoreDescription"],
                "safetyRanking": analysis["safetyRanking"],
                "admissionFitRanking": analysis["admissionFitRanking"]
            })

        except FileNotFoundError as error:
            self.send_json(500, {
                "success": False,
                "error": str(error)
            })

        except Exception as error:
            self.send_json(500, {
                "success": False,
                "error": "An unexpected server error occurred.",
                "details": str(error)
            })
