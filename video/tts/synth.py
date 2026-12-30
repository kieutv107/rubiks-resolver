"""Đọc từ stdin một mảng JSON [{"text", "out"}], ghi mỗi câu thành một tệp WAV 48 kHz mono 16 bit."""
import argparse
import json
import os
import sys

import numpy as np
import soundfile as sf
from vieneu import Vieneu

RATE = 48000


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", required=True)
    args = parser.parse_args()
    jobs = json.load(sys.stdin)
    engine = Vieneu()
    for n, job in enumerate(jobs, 1):
        audio = np.asarray(engine.infer(job["text"], voice=args.voice), dtype=np.float32).reshape(-1)
        tmp = job["out"] + ".part"
        sf.write(tmp, audio, RATE, subtype="PCM_16", format="WAV")
        os.replace(tmp, job["out"])
        print(f"{n}/{len(jobs)} {len(audio) / RATE:.2f}s {job['text'][:60]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
