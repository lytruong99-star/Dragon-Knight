#!/usr/bin/env python3
"""
Tạo file GLB từ ảnh concept qua Hugging Face Space (mặc định microsoft/TRELLIS.2).
Hỗ trợ tự phát hiện workflow Gradio cho:
  - microsoft/TRELLIS.2 (/generate_glb)
  - cpuai/TRELLIS-2 (/image_to_3d + /extract_glb với decimation_target)
  - suvadityamuk/trellis2-cuda (/cuda_only chạy microsoft/TRELLIS.2-4B trong CUDA C++)
  - trellis-community/TRELLIS (/generate_and_extract_glb)
  - gokaygokay/Flux-TRELLIS (/image_to_3d + /extract_glb với mesh_simplify)
  - yonnel/text-to-3d_flux_trellis (/image_to_3d trả thẳng GLB)
Hỗ trợ chế độ --anonymous (không token) hoặc biến môi trường HF_TOKEN.
Không ghi log token, không thử lại liên tục khi hết quota ZeroGPU.
"""
import argparse
import hashlib
import json
import os
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen


KNOWN_SPACE_META = {
    "microsoft/TRELLIS.2": {"model": "microsoft/TRELLIS.2-4B", "license": "MIT"},
    "cpuai/TRELLIS-2": {"model": "microsoft/TRELLIS.2-4B", "license": "MIT"},
    "suvadityamuk/trellis2-cuda": {
        "model": "microsoft/TRELLIS.2-4B",
        "license": "MIT",
        "codeLicense": "Apache-2.0",
        "codeUrl": "https://github.com/suvadityamuk/trellis2-cuda",
    },
    "trellis-community/TRELLIS": {"model": "JeffreyXiang/TRELLIS-image-large", "license": "MIT"},
    "gokaygokay/Flux-TRELLIS": {"model": "JeffreyXiang/TRELLIS-image-large", "license": "MIT"},
    "yonnel/text-to-3d_flux_trellis": {"model": "microsoft/TRELLIS-image-large", "license": "MIT"},
}


def parse_args():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input", required=True, help="Đường dẫn ảnh PNG/WebP đầu vào (ưu tiên RGBA tách nền)")
    p.add_argument("--multi-input", nargs="*", default=[], help="Danh sách ảnh phụ (tùy chọn cho TRELLIS multi-image)")
    p.add_argument("--out", required=True, help="Đường dẫn file .glb đầu ra")
    p.add_argument("--space", default="microsoft/TRELLIS.2", help="ID Space Hugging Face")
    p.add_argument("--anonymous", action="store_true", help="Kết nối ẩn danh không dùng HF_TOKEN")
    p.add_argument("--resolution", choices=["512", "1024", "1536"], default="1024")
    p.add_argument("--decimation-target", type=int, default=100000)
    p.add_argument("--mesh-simplify", type=float, default=0.95)
    p.add_argument("--texture-size", type=int, default=1024)
    p.add_argument("--seed", type=int, default=42)
    return p.parse_args()


def collect_paths(obj, out=None):
    if out is None:
        out = []
    if isinstance(obj, str):
        out.append(obj)
    elif isinstance(obj, dict):
        for k in ("path", "url"):
            v = obj.get(k)
            if isinstance(v, str):
                out.append(v)
        for k, v in obj.items():
            if k not in ("path", "url"):
                collect_paths(v, out)
    elif isinstance(obj, (list, tuple)):
        for item in obj:
            collect_paths(item, out)
    return out


def extract_file_path(res, suffixes=None, allow_fallback=True):
    paths = [p for p in collect_paths(res) if p]
    if suffixes:
        matched = [p for p in paths if any(p.lower().endswith(s) for s in suffixes) and Path(p).exists()]
        if matched:
            return matched[-1]
        matched_any = [p for p in paths if any(p.lower().endswith(s) for s in suffixes)]
        if matched_any:
            return matched_any[-1]
        if not allow_fallback:
            return None
    existing = [p for p in paths if Path(p).exists()]
    if existing:
        return existing[-1]
    return paths[0] if paths else None


def detect_workflow(endpoints: dict) -> str:
    if "/generate_glb" in endpoints:
        return "trellis2_official"
    if "/cuda_only" in endpoints:
        return "trellis2_cuda"
    if "/generate_and_extract_glb" in endpoints:
        return "trellis_community"
    if "/image_to_3d" in endpoints and "/extract_glb" in endpoints:
        ex_params = {p.get("parameter_name") for p in endpoints["/extract_glb"].get("parameters", [])}
        if "decimation_target" in ex_params:
            return "trellis2_cpuai"
        if "mesh_simplify" in ex_params:
            return "trellis_flux"
    if "/image_to_3d" in endpoints:
        return "trellis_yonnel"
    raise RuntimeError(f"Không nhận diện được workflow API cho các endpoint: {sorted(endpoints.keys())}")


def fetch_space_card_license(space_id: str):
    try:
        with urlopen(f"https://huggingface.co/api/spaces/{space_id}", timeout=8) as r:
            data = json.load(r)
        lic = data.get("cardData", {}).get("license")
        if isinstance(lic, str) and lic.strip():
            return lic.strip().upper() if lic.strip().lower() == "mit" else lic.strip()
    except Exception:
        pass
    return None


def write_provenance(out_path: Path, space_id: str, workflow: str, mode_label: str, seed: int, params: dict):
    raw_bytes = out_path.read_bytes()
    sha = hashlib.sha256(raw_bytes).hexdigest()
    meta_info = KNOWN_SPACE_META.get(space_id, {})
    card_lic = fetch_space_card_license(space_id)
    lic = meta_info.get("license") or card_lic or "UNKNOWN"
    meta = {
        "space": space_id,
        "spaceUrl": f"https://huggingface.co/spaces/{space_id}",
        "workflow": workflow,
        "model": meta_info.get("model", "unknown"),
        "license": lic,
        **({"spaceCardLicense": card_lic} if card_lic and card_lic != lic else {}),
        **({"codeLicense": meta_info["codeLicense"]} if "codeLicense" in meta_info else {}),
        **({"codeUrl": meta_info["codeUrl"]} if "codeUrl" in meta_info else {}),
        "mode": mode_label,
        "seed": seed,
        "params": params,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "rawFile": out_path.name,
        "rawBytes": len(raw_bytes),
        "rawSha256": sha,
    }
    meta_path = Path(str(out_path) + ".meta.json")
    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Provenance saved: {meta_path}")


def main():
    args = parse_args()
    in_path = Path(args.input).resolve()
    out_path = Path(args.out).resolve()
    if not in_path.exists():
        print(f"Không tìm thấy ảnh đầu vào: {in_path}", file=sys.stderr)
        return 2

    multi_paths = [Path(p).resolve() for p in args.multi_input]
    for mp in multi_paths:
        if not mp.exists():
            print(f"Không tìm thấy ảnh multi-input: {mp}", file=sys.stderr)
            return 2

    token = None if args.anonymous else (os.environ.get("HF_TOKEN") or None)
    mode_label = "anonymous" if not token else "authenticated"
    print(f"Connecting to {args.space} in {mode_label} mode...")

    from gradio_client import Client, handle_file

    try:
        client = Client(args.space, token=token)
    except TypeError:
        client = Client(args.space, hf_token=token) if token else Client(args.space)

    api_dict = client.view_api(print_info=False, return_format="dict")
    endpoints = api_dict.get("named_endpoints", {})
    workflow = detect_workflow(endpoints)
    print(f"Detected workflow: {workflow} ({len(endpoints)} named endpoints)")

    glb_res = None
    glb_src = None
    used_seed = args.seed
    params_record = {}

    if workflow == "trellis2_official":
        print("1/4 Calling /start_session...")
        client.predict(api_name="/start_session")

        print("2/4 Calling /preprocess_image...")
        preprocessed = client.predict(input=handle_file(str(in_path)), api_name="/preprocess_image")
        prep_path = extract_file_path(preprocessed, (".png", ".webp", ".jpg", ".jpeg"))
        if not prep_path:
            print(f"Không trích xuất được ảnh đã tiền xử lý từ: {preprocessed}", file=sys.stderr)
            return 3
        print("  Preprocessed image path:", prep_path)

        print("3/4 Calling /start_generation...")
        seed_res = client.predict(randomize_seed=False, seed=float(args.seed), api_name="/start_generation")
        used_seed = int(seed_res[0] if isinstance(seed_res, (list, tuple)) else args.seed)
        print("  Seed:", used_seed)

        params_record = {
            "resolution": args.resolution,
            "decimation_target": args.decimation_target,
            "texture_size": args.texture_size,
        }
        print("4/4 Calling /generate_glb (ZeroGPU inference)...")
        glb_res = client.predict(
            image=handle_file(prep_path),
            seed=float(used_seed),
            resolution=args.resolution,
            ss_guidance_strength=7.5,
            ss_guidance_rescale=0.7,
            ss_sampling_steps=12,
            ss_rescale_t=5.0,
            shape_slat_guidance_strength=7.5,
            shape_slat_guidance_rescale=0.5,
            shape_slat_sampling_steps=12,
            shape_slat_rescale_t=3.0,
            tex_slat_guidance_strength=1.0,
            tex_slat_guidance_rescale=0.0,
            tex_slat_sampling_steps=12,
            tex_slat_rescale_t=3.0,
            decimation_target=float(args.decimation_target),
            texture_size=float(args.texture_size),
            api_name="/generate_glb",
        )

    elif workflow == "trellis2_cuda":
        tex_choice = str(args.texture_size) if str(args.texture_size) in ("1024", "2048", "4096") else "1024"
        params_record = {
            "faces": args.decimation_target,
            "texture": tex_choice,
        }
        print(f"1/1 Calling /cuda_only (faces={args.decimation_target}, texture={tex_choice}, ZeroGPU 90s)...")
        job = client.submit(
            img=handle_file(str(in_path)),
            seed=int(args.seed),
            randomize=False,
            faces=float(args.decimation_target),
            texture=tex_choice,
            api_name="/cuda_only",
        )
        for upd in job:
            cand = extract_file_path(upd, (".glb", ".gltf"), allow_fallback=False)
            if cand and Path(cand).exists():
                glb_src = cand
                print("  Captured yielded GLB:", glb_src)
        glb_res = job.result()
        if isinstance(glb_res, (list, tuple)) and len(glb_res) >= 8 and isinstance(glb_res[7], (int, float)):
            used_seed = int(glb_res[7])

    elif workflow == "trellis2_cpuai":
        print("1/5 Calling /start_session...")
        client.predict(api_name="/start_session")

        print("2/5 Calling /preprocess_image...")
        preprocessed = client.predict(input=handle_file(str(in_path)), api_name="/preprocess_image")
        prep_path = extract_file_path(preprocessed, (".png", ".webp", ".jpg", ".jpeg"))
        if not prep_path:
            print(f"Không trích xuất được ảnh đã tiền xử lý từ: {preprocessed}", file=sys.stderr)
            return 3
        print("  Preprocessed image path:", prep_path)

        print("3/5 Calling /get_seed...")
        seed_res = client.predict(randomize_seed=False, seed=float(args.seed), api_name="/get_seed")
        used_seed = int(seed_res[0] if isinstance(seed_res, (list, tuple)) else seed_res or args.seed)
        print("  Seed:", used_seed)

        params_record = {
            "resolution": args.resolution,
            "decimation_target": args.decimation_target,
            "texture_size": args.texture_size,
        }
        print(f"4/5 Calling /image_to_3d (res={args.resolution}, ZeroGPU 120s)...")
        preview_res = client.predict(
            image=handle_file(prep_path),
            seed=float(used_seed),
            resolution=args.resolution,
            ss_guidance_strength=7.5,
            ss_guidance_rescale=0.7,
            ss_sampling_steps=12,
            ss_rescale_t=5.0,
            shape_slat_guidance_strength=7.5,
            shape_slat_guidance_rescale=0.5,
            shape_slat_sampling_steps=12,
            shape_slat_rescale_t=3.0,
            tex_slat_guidance_strength=1.0,
            tex_slat_guidance_rescale=0.0,
            tex_slat_sampling_steps=12,
            tex_slat_rescale_t=3.0,
            api_name="/image_to_3d",
        )
        print("  /image_to_3d preview HTML len:", len(str(preview_res)))

        print("5/5 Calling /extract_glb (ZeroGPU 120s)...")
        glb_res = client.predict(
            decimation_target=float(args.decimation_target),
            texture_size=float(args.texture_size),
            api_name="/extract_glb",
        )

    elif workflow == "trellis_community":
        print("1/4 Calling /start_session...")
        client.predict(api_name="/start_session")

        print("2/4 Preprocessing image(s)...")
        preprocessed = client.predict(image=handle_file(str(in_path)), api_name="/preprocess_image")
        prep_path = extract_file_path(preprocessed, (".png", ".webp", ".jpg", ".jpeg"))
        if not prep_path:
            print(f"Không trích xuất được ảnh đã tiền xử lý từ: {preprocessed}", file=sys.stderr)
            return 3
        print("  Preprocessed front image path:", prep_path)

        multi_items = []
        if multi_paths:
            if "/lambda_1" in endpoints:
                client.predict(api_name="/lambda_1")
            prep_multi = client.predict(
                images=[{"image": handle_file(str(p))} for p in multi_paths],
                api_name="/preprocess_images",
            )
            multi_extracted = collect_paths(prep_multi)
            multi_items = [{"image": handle_file(p)} for p in multi_extracted if Path(p).exists()]
            print(f"  Preprocessed multi images: {len(multi_items)}")
        elif "/lambda" in endpoints:
            client.predict(api_name="/lambda")

        print("3/4 Calling /get_seed...")
        seed_res = client.predict(randomize_seed=False, seed=float(args.seed), api_name="/get_seed")
        used_seed = int(seed_res[0] if isinstance(seed_res, (list, tuple)) else seed_res or args.seed)
        print("  Seed:", used_seed)

        params_record = {
            "mesh_simplify": args.mesh_simplify,
            "texture_size": args.texture_size,
            "multi_count": len(multi_items),
        }
        print("4/4 Calling /generate_and_extract_glb (ZeroGPU 120s)...")
        glb_res = client.predict(
            image=handle_file(prep_path),
            multiimages=multi_items,
            seed=float(used_seed),
            ss_guidance_strength=7.5,
            ss_sampling_steps=12,
            slat_guidance_strength=3.0,
            slat_sampling_steps=12,
            multiimage_algo="stochastic",
            mesh_simplify=float(args.mesh_simplify),
            texture_size=float(args.texture_size),
            api_name="/generate_and_extract_glb",
        )

    elif workflow == "trellis_flux":
        print("1/3 Calling /start_session...")
        client.predict(api_name="/start_session")

        params_record = {
            "mesh_simplify": args.mesh_simplify,
            "texture_size": args.texture_size,
        }
        print("2/3 Calling /image_to_3d (ZeroGPU)...")
        vid_res = client.predict(
            image=handle_file(str(in_path)),
            seed=float(args.seed),
            ss_guidance_strength=7.5,
            ss_sampling_steps=12,
            slat_guidance_strength=3.0,
            slat_sampling_steps=12,
            api_name="/image_to_3d",
        )
        print("  /image_to_3d preview result:", type(vid_res).__name__)

        print("3/3 Calling /extract_glb (ZeroGPU 90s)...")
        glb_res = client.predict(
            mesh_simplify=float(args.mesh_simplify),
            texture_size=float(args.texture_size),
            api_name="/extract_glb",
        )

    elif workflow == "trellis_yonnel":
        print("1/2 Calling /start_session...")
        if "/start_session" in endpoints:
            client.predict(api_name="/start_session")

        params_record = {
            "ss_guidance_strength": 7.5,
            "ss_sampling_steps": 12,
            "slat_guidance_strength": 3.0,
            "slat_sampling_steps": 12,
        }
        print("2/2 Calling /image_to_3d (ZeroGPU 60s -> direct GLB)...")
        glb_res = client.predict(
            image=handle_file(str(in_path)),
            seed=float(args.seed),
            ss_guidance_strength=7.5,
            ss_sampling_steps=12,
            slat_guidance_strength=3.0,
            slat_sampling_steps=12,
            api_name="/image_to_3d",
        )

    if not glb_src or not Path(glb_src).exists():
        glb_src = extract_file_path(glb_res, (".glb", ".gltf"))
    if not glb_src or not Path(glb_src).exists():
        print(f"Không nhận được file GLB hợp lệ: {glb_res}", file=sys.stderr)
        return 4

    out_path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(glb_src, out_path)
    print(f"SUCCESS: saved {out_path} ({out_path.stat().st_size} bytes)")
    write_provenance(out_path, args.space, workflow, mode_label, used_seed, params_record)
    return 0


if __name__ == "__main__":
    sys.exit(main())
