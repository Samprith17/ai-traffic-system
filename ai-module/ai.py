import requests
import random
import time

# 2x real-time speed simulation
# Real traffic updates ~every 10 seconds, so we run every 5s = 2x speed

CYCLE_INTERVAL = 5       # seconds per cycle (2x real speed)
MAX_VEHICLES   = 25      # realistic max vehicles per minute per lane
MIN_VEHICLES   = 0
MAX_DRIFT      = 3       # max change per cycle (slow, gradual movement)

lanes = ["lane1", "lane2", "lane3", "lane4"]

# Start each lane at a realistic, distinct baseline
counts = {
    "lane1": 8,
    "lane2": 5,
    "lane3": 12,
    "lane4": 3,
}

print("[AI] Traffic Simulator - 2x Real-Time Mode (5s cycles)")
print(f"   Speed: 2x | Cycle: {CYCLE_INTERVAL}s | Max vehicles: {MAX_VEHICLES} veh/min\n")

while True:
    for lane in lanes:
        # Drift count gradually — ±1 to ±MAX_DRIFT, biased toward staying in range
        drift = random.randint(-MAX_DRIFT, MAX_DRIFT)
        counts[lane] = max(MIN_VEHICLES, min(MAX_VEHICLES, counts[lane] + drift))

        data = {
            "lane": lane,
            "count": counts[lane]
        }

        print(f"  {lane} -> {counts[lane]:>2} veh/min")

        try:
            requests.post("http://localhost:5000/traffic", json=data, timeout=2)
        except Exception:
            print("  [!] Server not connected")

    print(f"  — next update in {CYCLE_INTERVAL}s —\n")
    time.sleep(CYCLE_INTERVAL)