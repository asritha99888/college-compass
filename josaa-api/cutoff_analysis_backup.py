
import json
import sys
from pathlib import Path
from collections import defaultdict
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

BASE_DIR = Path(__file__).resolve().parent.parent

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))




DATA_FILE = BASE_DIR / "data" / "cutoffs.json"
INSTITUTE_METADATA_FILE = BASE_DIR / "data" / "institute_metadata.json"

VALID_YEARS = {"2023", "2024", "2025"}
VALID_INSTITUTE_TYPES = {"IIT", "NIT", "IIIT", "GFTI"}
VALID_CATEGORIES = {"OPEN", "EWS", "OBC-NCL", "SC", "ST"}

DATA_GENDER_MAP = {
    "Gender-Neutral": "Gender-Neutral",
    "Female": "Female-only (including Supernumerary)",
}


def load_json_file(file_path):
    if not file_path.exists():
        raise FileNotFoundError(
            f"Required data file was not found: {file_path}"
        )

    with file_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def load_cutoffs():
    return load_json_file(DATA_FILE)


def load_institute_metadata():
    return load_json_file(INSTITUTE_METADATA_FILE)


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


def parse_json_parameter(query, parameter_name):
    raw_value = query.get(parameter_name, [""])[0].strip()

    if not raw_value:
        return []

    try:
        value = json.loads(raw_value)
    except json.JSONDecodeError:
        raise ValueError(
            f"{parameter_name} must be a valid JSON array."
        )

    if not isinstance(value, list):
        raise ValueError(
            f"{parameter_name} must be a JSON array."
        )

    return value


def get_rank_status(student_rank, opening_rank, closing_rank):
    if student_rank < opening_rank:
        return "better_than_historical_opening"

    if student_rank <= closing_rank:
        return "within_historical_range"

    return "beyond_historical_closing"


def get_applicable_quotas(institute, metadata, home_state):
    """
    Determine the standard JoSAA quota used by this first version.

    IIT, IIIT and GFTI: AI
    NIT and IIEST: HS or OS according to institute state.

    Special quotas such as JK, GO and LA are not automatically included.
    """

    institute_info = metadata.get(institute)

    if not institute_info:
        return []

    selection_group = institute_info.get("selectionGroup")
    institute_state = institute_info.get("state")

    if selection_group == "IIT":
        return ["AI"]

    if selection_group in {"IIIT", "GFTI"}:
        return ["AI"]

    if selection_group == "NIT":
        if not institute_state:
            return []

        if (
            institute_state.strip().casefold()
            == home_state.strip().casefold()
        ):
            return ["HS"]

        return ["OS"]

    return []


def get_gender_pool(profile_gender):
    if profile_gender not in DATA_GENDER_MAP:
        raise ValueError(
            "gender must be Gender-Neutral or Female."
        )

    return DATA_GENDER_MAP[profile_gender]


def build_recommendations(
    records,
    institute_metadata,
    institute_types,
    branches,
    category,
    gender,
    home_state,
    jee_main_rank,
    jee_advanced_rank
):
    selected_institutes = {
        name
        for name, info in institute_metadata.items()
        if info.get("selectionGroup") in institute_types
    }

    selected_branches = set(branches)
    gender_pool = get_gender_pool(gender)

    # Build the list of available institute-program pairs.
    pair_records = defaultdict(list)
    skipped_unknown_institutes = set()
    skipped_unmapped_nit_states = set()

    for record in records:
        institute = record.get("institute")
        branch = record.get("branch")

        if institute not in selected_institutes:
            continue

        if branch not in selected_branches:
            continue

        institute_info = institute_metadata.get(institute, {})

        if not institute_info:
            skipped_unknown_institutes.add(institute)
            continue

        quotas = get_applicable_quotas(
            institute,
            institute_metadata,
            home_state
        )

        if not quotas:
            if institute_info.get("selectionGroup") == "NIT":
                skipped_unmapped_nit_states.add(institute)
            continue

        if record.get("quota") not in quotas:
            continue

        if record.get("category", "").casefold() != category.casefold():
            continue

        if record.get("gender", "").casefold() != gender_pool.casefold():
            continue

        key = (institute, branch, record["quota"])
        pair_records[key].append(record)

    # Build historical analysis for each institute-program pair.
    recommendations = []

    for (institute, branch, quota), matching_records in pair_records.items():
        exam_types = sorted({
            record.get("exam")
            for record in matching_records
            if record.get("exam")
        })

        for exam in exam_types:
            exam_records = [
                record
                for record in matching_records
                if record.get("exam") == exam
            ]

            if exam == "JEE_MAIN":
                student_rank = jee_main_rank
            elif exam == "JEE_ADVANCED":
                student_rank = jee_advanced_rank
            else:
                student_rank = None

            yearly_records = {}

            for record in exam_records:
                yearly_records[record["year"]] = record

            if student_rank is not None:
                analysis = analyse_cutoffs(
                    jee_main_rank=jee_main_rank,
                    jee_advanced_rank=jee_advanced_rank,
                    category=category,
                    gender=gender_pool,
                    quota=quota,
                    data=exam_records
                )

                matching_analysis = next(
                    (
                        item
                        for item in analysis["admissionFitRanking"]
                        if item["institute"] == institute
                        and item["branch"] == branch
                        and item["exam"] == exam
                    ),
                    None
                )
            else:
                matching_analysis = None

            yearly_cutoffs = []

            for year in sorted(yearly_records):
                record = yearly_records[year]

                yearly_cutoffs.append({
                    "year": year,
                    "openingRank": record["openingRank"],
                    "closingRank": record["closingRank"]
                })

            recommendations.append({
                "institute": institute,
                "instituteType": institute_metadata[institute].get("type"),
                "branch": branch,
                "quota": quota,
                "exam": exam,
                "category": category,
                "genderPool": gender_pool,
                "branchPreferenceOrder": branches.index(branch) + 1,
                "historicalCutoffs": yearly_cutoffs,
                "historicalAnalysis": matching_analysis,
                "historicalFitAvailable": matching_analysis is not None
            })

    # Respect the student's selected branch order.
    recommendations.sort(
        key=lambda item: (
            item["branchPreferenceOrder"],
            item["institute"].casefold(),
            item["exam"]
        )
    )

    return {
        "recommendations": recommendations,
        "skippedUnknownInstitutes": sorted(skipped_unknown_institutes),
        "skippedUnmappedNITStates": sorted(skipped_unmapped_nit_states)
    }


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
            query = parse_qs(parsed_url.query)

            # -----------------------------------------
            # METADATA ENDPOINT
            # GET /api/metadata
            # -----------------------------------------
            if path == "/api/metadata":
                records = load_cutoffs()
                self.send_json(200, get_metadata(records))
                return

            # -----------------------------------------
            # RECOMMENDATIONS ENDPOINT
            # GET /api/recommendations
            # -----------------------------------------
            if path == "/api/recommendations":
                institute_types = parse_json_parameter(
                    query,
                    "institute_types"
                )

                branches = parse_json_parameter(
                    query,
                    "branches"
                )

                category = query.get("category", [""])[0].strip()
                gender = query.get("gender", [""])[0].strip()
                home_state = query.get("home_state", [""])[0].strip()

                jee_main_rank = parse_optional_rank(
                    query,
                    "jee_main_rank"
                )

                jee_advanced_rank = parse_optional_rank(
                    query,
                    "jee_advanced_rank"
                )

                if not institute_types:
                    raise ValueError(
                        "Select at least one institute category."
                    )

                if not branches:
                    raise ValueError(
                        "Select at least one academic program."
                    )

                if not category:
                    raise ValueError("category is required.")

                if category not in VALID_CATEGORIES:
                    raise ValueError("Invalid category.")

                if not gender:
                    raise ValueError("gender is required.")

                if gender not in DATA_GENDER_MAP:
                    raise ValueError(
                        "gender must be Gender-Neutral or Female."
                    )

                if not home_state:
                    raise ValueError("home_state is required.")

                invalid_types = [
                    item for item in institute_types
                    if item not in VALID_INSTITUTE_TYPES
                ]

                if invalid_types:
                    raise ValueError(
                        "Invalid institute types: "
                        + ", ".join(invalid_types)
                    )

                if not all(
                    isinstance(branch, str) and branch.strip()
                    for branch in branches
                ):
                    raise ValueError(
                        "branches must contain non-empty strings."
                    )

                records = load_cutoffs()
                institute_metadata = load_institute_metadata()

                result = build_recommendations(
                    records=records,
                    institute_metadata=institute_metadata,
                    institute_types=institute_types,
                    branches=branches,
                    category=category,
                    gender=gender,
                    home_state=home_state,
                    jee_main_rank=jee_main_rank,
                    jee_advanced_rank=jee_advanced_rank
                )

                self.send_json(200, {
                    "success": True,
                    "category": category,
                    "gender": gender,
                    "homeState": home_state,
                    "jeeMainRank": jee_main_rank,
                    "jeeAdvancedRank": jee_advanced_rank,
                    "selectedInstituteTypes": institute_types,
                    "selectedBranches": branches,
                    "count": len(result["recommendations"]),
                    "recommendations": result["recommendations"],
                    "skippedUnknownInstitutes": (
                        result["skippedUnknownInstitutes"]
                    ),
                    "skippedUnmappedNITStates": (
                        result["skippedUnmappedNITStates"]
                    ),
                    "scoreDescription": (
                        "Historical-fit scores compare student ranks "
                        "with past JoSAA closing ranks. They are not "
                        "admission probabilities or guarantees."
                    )
                })
                return

            # -----------------------------------------
            # CUTOFF ENDPOINT
            # GET /api/cutoffs
            # -----------------------------------------
            if path != "/api/cutoffs":
                self.send_json(404, {
                    "success": False,
                    "error": "Endpoint not found."
                })
                return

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

            jee_main_rank = parse_optional_rank(
                query,
                "jee_main_rank"
            )

            jee_advanced_rank = parse_optional_rank(
                query,
                "jee_advanced_rank"
            )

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

            category = query["category"][0].strip()
            gender = query["gender"][0].strip()
            quota = query["quota"][0].strip()
            year = query.get("year", [""])[0].strip()

            if year and year not in VALID_YEARS:
                raise ValueError(
                    "Year must be 2023, 2024 or 2025."
                )

            records = load_cutoffs()

            # Common filters, deliberately without year filtering.
            # Historical analysis must retain all available years.
            all_matching_records = [
                record
                for record in records
                if record["category"].casefold() == category.casefold()
                and record["gender"].casefold() == gender.casefold()
                and record["quota"].casefold() == quota.casefold()
            ]

            # Apply year filter only to the individual display results.
            display_records = [
                record
                for record in all_matching_records
                if not year or str(record["year"]) == year
            ]

            individual_results = []
            skipped_missing_rank = 0
            skipped_unknown_exam = 0

            for record in display_records:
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

            analysis = analyse_cutoffs(
                jee_main_rank=jee_main_rank,
                jee_advanced_rank=jee_advanced_rank,
                category=category,
                gender=gender,
                quota=quota,
                data=all_matching_records
            )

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

        except ValueError as error:
            self.send_json(400, {
                "success": False,
                "error": str(error)
            })

        except Exception as error:
            self.send_json(500, {
                "success": False,
                "error": "An unexpected server error occurred.",
                "details": str(error)
            })
