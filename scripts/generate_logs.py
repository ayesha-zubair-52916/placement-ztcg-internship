
import argparse
import json
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path


BASE_TIME = datetime(2026, 1, 1, tzinfo=timezone.utc)

USERS = ["user_101", "user_102", "user_103", "admin_01"]

ENDPOINTS = [
    "/api/login",
    "/api/profile",
    "/api/products",
    "/api/orders",
    "/api/users"
]

TEST_IPS = [
    "192.0.2.10",
    "192.0.2.25",
    "198.51.100.15",
    "198.51.100.30",
    "203.0.113.20"
]


def generate_event(rng, index):
    event_type = rng.choices(
        ["auth_success", "auth_failure", "api_access", "idor_probe"],
        weights=[25, 20, 40, 15]
    )[0]

    timestamp = BASE_TIME + timedelta(seconds=index * 15)
    source_ip = rng.choice(TEST_IPS)
    user = rng.choice(USERS)

    event = {
        "event_id": f"EVT-{index + 1:05d}",
        "timestamp": timestamp.isoformat(),
        "source_ip": source_ip,
        "user_id": user,
        "event_type": event_type,
        "environment": "SYNTHETIC_LAB"
    }

    if event_type == "auth_success":
        event.update({
            "endpoint": "/api/login",
            "method": "POST",
            "status_code": 200,
            "result": "success",
            "message": "User authenticated successfully"
        })

    elif event_type == "auth_failure":
        event.update({
            "endpoint": "/api/login",
            "method": "POST",
            "status_code": 401,
            "result": "failure",
            "message": rng.choice([
                "Invalid password",
                "Unknown username",
                "Invalid credentials"
            ])
        })

    elif event_type == "api_access":
        event.update({
            "endpoint": rng.choice(ENDPOINTS[1:]),
            "method": rng.choice(["GET", "POST"]),
            "status_code": rng.choice([200, 200, 200, 201]),
            "result": "success",
            "message": "Normal API request"
        })

    elif event_type == "idor_probe":
        target_user = rng.choice(
            [u for u in USERS if u != user]
        )

        event.update({
            "endpoint": f"/api/users/{target_user}/records",
            "method": "GET",
            "status_code": rng.choice([403, 404]),
            "result": "blocked",
            "message": "Synthetic IDOR access attempt",
            "security_flag": "POTENTIAL_IDOR",
            "actor_user": user,
            "target_user": target_user
        })

    return event


def main():
    parser = argparse.ArgumentParser(
        description="Generate deterministic synthetic SIEM logs"
    )

    parser.add_argument("--count", type=int, default=200)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--output",
        default="logs/synthetic_security.jsonl"
    )

    args = parser.parse_args()

    if args.count < 1:
        parser.error("--count must be at least 1")

    rng = random.Random(args.seed)

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as file:
        for index in range(args.count):
            event = generate_event(rng, index)
            file.write(json.dumps(event) + "\n")

    print(f"Generated {args.count} synthetic events.")
    print(f"Seed: {args.seed}")
    print(f"Output: {output_path}")


if __name__ == "__main__":
    main()
