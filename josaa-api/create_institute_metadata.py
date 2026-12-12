
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "data" / "cutoffs.json"
OUTPUT_FILE = BASE_DIR / "data" / "institute_metadata.json"

# NIT and IIEST home states.
# These values are used to determine HS versus OS quota.
NIT_STATES = {
    "Sardar Vallabhbhai National Institute of Technology, Surat": "Gujarat",
    "Visvesvaraya National Institute of Technology, Nagpur": "Maharashtra",
    "Dr. B R Ambedkar National Institute of Technology, Jalandhar": "Punjab",
    "Malaviya National Institute of Technology Jaipur": "Rajasthan",
    "Maulana Azad National Institute of Technology Bhopal": "Madhya Pradesh",
    "Motilal Nehru National Institute of Technology Allahabad": "Uttar Pradesh",
    "National Institute of Technology Agartala": "Tripura",
    "National Institute of Technology Arunachal Pradesh": "Arunachal Pradesh",
    "National Institute of Technology Calicut": "Kerala",
    "National Institute of Technology Delhi": "Delhi",
    "National Institute of Technology Durgapur": "West Bengal",
    "National Institute of Technology Goa": "Goa",
    "National Institute of Technology Hamirpur": "Himachal Pradesh",
    "National Institute of Technology Karnataka, Surathkal": "Karnataka",
    "National Institute of Technology Meghalaya": "Meghalaya",
    "National Institute of Technology Nagaland": "Nagaland",
    "National Institute of Technology Patna": "Bihar",
    "National Institute of Technology Puducherry": "Puducherry",
    "National Institute of Technology Raipur": "Chhattisgarh",
    "National Institute of Technology Sikkim": "Sikkim",
    "National Institute of Technology, Andhra Pradesh": "Andhra Pradesh",
    "National Institute of Technology, Jamshedpur": "Jharkhand",
    "National Institute of Technology, Kurukshetra": "Haryana",
    "National Institute of Technology, Manipur": "Manipur",
    "National Institute of Technology, Mizoram": "Mizoram",
    "National Institute of Technology, Rourkela": "Odisha",
    "National Institute of Technology, Silchar": "Assam",
    "National Institute of Technology, Srinagar": "Jammu and Kashmir",
    "National Institute of Technology, Tiruchirappalli": "Tamil Nadu",
    "National Institute of Technology, Uttarakhand": "Uttarakhand",
    "National Institute of Technology, Warangal": "Telangana",
    "Indian Institute of Engineering Science and Technology, Shibpur": "West Bengal",
}

# Explicit IIIT group names from the supplied JoSAA institute list.
IIIT_NAMES = {
    "Atal Bihari Vajpayee Indian Institute of Information Technology & Management Gwalior",
    "INDIAN INSTITUTE OF INFORMATION TECHNOLOGY SENAPATI MANIPUR",
    "Indian Institute of Information Technology (IIIT) Nagpur",
    "Indian Institute of Information Technology (IIIT) Pune",
    "Indian Institute of Information Technology (IIIT) Ranchi",
    "Indian Institute of Information Technology (IIIT), Sri City, Chittoor",
    "Indian Institute of Information Technology (IIIT)Kota, Rajasthan",
    "Indian Institute of Information Technology Bhagalpur",
    "Indian Institute of Information Technology Bhopal",
    "Indian Institute of Information Technology Design & Manufacturing Kurnool, Andhra Pradesh",
    "Indian Institute of Information Technology Guwahati",
    "Indian Institute of Information Technology Lucknow",
    "Indian Institute of Information Technology Manipur",
    "Indian Institute of Information Technology Surat",
    "Indian Institute of Information Technology Tiruchirappalli",
    "Indian Institute of Information Technology(IIIT) Dharwad",
    "Indian Institute of Information Technology(IIIT) Kalyani, West Bengal",
    "Indian Institute of Information Technology(IIIT) Kilohrad, Sonepat, Haryana",
    "Indian Institute of Information Technology(IIIT) Kottayam",
    "Indian Institute of Information Technology(IIIT) Una, Himachal Pradesh",
    "Indian Institute of Information Technology(IIIT), Vadodara, Gujrat",
    "Indian Institute of Information Technology, Agartala",
    "Indian Institute of Information Technology, Allahabad",
    "Indian Institute of Information Technology, Design & Manufacturing, Kancheepuram",
    "Indian Institute of Information Technology, Vadodara International Campus Diu (IIITVICD)",
    "Indian institute of information technology, Raichur, Karnataka",
    "Pt. Dwarka Prasad Mishra Indian Institute of Information Technology, Design & Manufacture Jabalpur",
}

def classify_institute(name):
    normalized = name.strip()
    lower_name = normalized.casefold()

    if lower_name.startswith("indian institute of technology"):
        return {
            "type": "IIT",
            "selectionGroup": "IIT",
            "state": None,
        }

    if normalized in NIT_STATES:
        actual_type = (
            "IIEST" if "IIEST" in normalized.upper() or
            "Indian Institute of Engineering Science and Technology" in normalized
            else "NIT"
        )
        return {
            "type": actual_type,
            "selectionGroup": "NIT",
            "state": NIT_STATES[normalized],
        }

    if normalized in IIIT_NAMES:
        return {
            "type": "IIIT",
            "selectionGroup": "IIIT",
            "state": None,
        }

    # Remaining JoSAA institutes are placed in the GFTI selection group.
    return {
        "type": "GFTI",
        "selectionGroup": "GFTI",
        "state": None,
    }


def main():
    if not DATA_FILE.exists():
        raise FileNotFoundError(f"Cutoff data not found: {DATA_FILE}")

    with DATA_FILE.open("r", encoding="utf-8") as file:
        records = json.load(file)

    institute_names = sorted({
        record["institute"].strip()
        for record in records
        if record.get("institute")
    }, key=str.casefold)

    metadata = {}

    for name in institute_names:
        metadata[name] = {
            "name": name,
            **classify_institute(name),
        }

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

    with OUTPUT_FILE.open("w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=2, ensure_ascii=False)

    counts = {}

    for item in metadata.values():
        group = item["selectionGroup"]
        counts[group] = counts.get(group, 0) + 1

    print("Institute metadata created successfully.")
    print(f"Institutes processed: {len(metadata)}")
    print(f"Output: {OUTPUT_FILE}")
    print("\nSelection group counts:")

    for group, count in sorted(counts.items()):
        print(f"{group}: {count}")

    missing_nit_states = [
        name for name, item in metadata.items()
        if item["selectionGroup"] == "NIT" and not item["state"]
    ]

    if missing_nit_states:
        print("\nWARNING: NIT-group institutes missing state:")
        for name in missing_nit_states:
            print(f"- {name}")


if __name__ == "__main__":
    main()
