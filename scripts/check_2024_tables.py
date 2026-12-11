from bs4 import BeautifulSoup
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

FILE = BASE_DIR / "cutof_data" / "raw" / "JoSAA 2024.html"

if not FILE.exists():
    print("File not found:", FILE)
    exit()

html = FILE.read_text(
    encoding="utf-8",
    errors="ignore"
)

soup = BeautifulSoup(html, "html.parser")

tables = soup.find_all("table")

print("\nTOTAL TABLES:", len(tables))

print("\n" + "=" * 70)

for index, table in enumerate(tables):

    rows = table.find_all("tr")

    print(f"\nTABLE NUMBER: {index}")
    print("Total rows:", len(rows))

    for row in rows[:5]:

        values = [
            cell.get_text(" ", strip=True)
            for cell in row.find_all(["td", "th"])
        ]

        print(values)

    print("-" * 70)
  