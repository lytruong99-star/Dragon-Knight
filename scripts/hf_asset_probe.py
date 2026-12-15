#!/usr/bin/env python3
"""Read-only connection probe. No generation, no paid API, no credential output."""
import argparse
import json
import os
import sys
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

SPACES = {
    "trellis2": "https://microsoft-trellis-2.hf.space",
    "trellis2_cpuai": "https://cpuai-trellis-2.hf.space",
    "trellis2_cuda": "https://suvadityamuk-trellis2-cuda.hf.space",
    "trellis_community": "https://trellis-community-trellis.hf.space",
    "trellis_flux": "https://gokaygokay-flux-trellis.hf.space",
    "trellis_yonnel": "https://yonnel-text-to-3d-flux-trellis.hf.space",
    "sf3d": "https://stabilityai-stable-fast-3d.hf.space",
    "triposr": "https://stabilityai-triposr.hf.space",
}

def get_json(url, token=None):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request(url, headers=headers), timeout=35) as response:
        return json.load(response)

def status(exc):
    if isinstance(exc, HTTPError):
        return "HTTP " + str(exc.code)
    return type(exc).__name__

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--provider", choices=SPACES, default="trellis2")
    parser.add_argument("--anonymous", action="store_true", help="Inspect public API without credentials")
    args = parser.parse_args()
    token = None if args.anonymous else os.environ.get("HF_TOKEN")
    if not token and not args.anonymous:
        print("HF_TOKEN missing; add a fresh token as a private environment secret.")
        return 2
    if token:
        try:
            get_json("https://huggingface.co/api/whoami-v2", token)
            print("Hugging Face authentication: OK")
        except Exception as exc:
            print("Authentication failed:", status(exc))
            return 3
    try:
        schema = get_json(SPACES[args.provider] + "/gradio_api/info", token)
    except Exception as exc:
        print("Space API unavailable:", status(exc))
        return 4
    endpoints = schema.get("named_endpoints", {})
    if not endpoints:
        print("No named endpoints returned; inspect Space manually.")
        return 5
    print("Space API reachable. Named endpoints:")
    for name, endpoint in endpoints.items():
        print(name)
        for param in endpoint.get("parameters", []):
            print("  ", param.get("parameter_name", param.get("label", "?")),
                  "type:", param.get("python_type", {}).get("type", "?"),
                  "default:", bool(param.get("parameter_has_default", False)))
    print("Probe complete; no GPU inference performed.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
