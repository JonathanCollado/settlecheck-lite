"""Find missing or unequal deposits in two UTF-8 CSV files."""
import argparse
import csv
import re
from collections import defaultdict
from decimal import Decimal
from pathlib import Path


def totals(path, field):
    amounts = defaultdict(int)
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        cols = reader.fieldnames or []
        if len(set(cols)) != len(cols) or not {"reference", "currency", field} <= set(cols):
            raise ValueError(f"{path} needs unique headers including reference,currency,{field}")
        for row in reader:
            ref = (row["reference"] or "").strip()
            code = (row["currency"] or "").strip().upper()
            number = (row[field] or "").strip()
            if (None in row or None in row.values() or not ref
                    or not re.fullmatch("[A-Z]{3}", code)
                    or not re.fullmatch(r"[+-]?[0-9]{1,14}(?:[.][0-9]{1,2})?", number)):
                raise ValueError(f"{path} line {reader.line_num}: check reference, currency and amount")
            amounts[code, ref] += int(Decimal(number) * 100)
    return amounts


def differences(expected, received):
    for key in sorted(expected.keys() | received.keys()):
        if expected.get(key) == received.get(key):
            continue
        reason = "amount mismatch"
        if key not in received:
            reason = "payout only"
        elif key not in expected:
            reason = "bank only"
        yield (*key, received.get(key, 0) - expected.get(key, 0), reason)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("payouts", type=Path)
    parser.add_argument("bank", type=Path)
    args = parser.parse_args()
    try:
        left = totals(args.payouts, "net")
        right = totals(args.bank, "amount")
        if not left and not right:
            parser.error("Both files are empty")
        errors = list(differences(left, right))
        for currency, reference, cents, status in errors:
            print(f"{currency} {reference!r} {Decimal(cents)/100:+.2f} ({status})")
        print(f"{len(errors)} differences across {len(left.keys() | right.keys())} groups")
    except (ValueError, OSError, csv.Error) as exc:
        parser.error(str(exc))
