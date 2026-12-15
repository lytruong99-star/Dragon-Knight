#!/usr/bin/env python3
"""
Xử lý model nhân vật 3D thô (từ TRELLIS.2 / Image-to-3D) bằng Blender headless:
  - Cô lập mesh nhân vật chính (tự động loại bản sao tách đôi nếu có), gộp thành 1 mesh chuẩn
  - Chuẩn hóa hướng (+Z up trong Blender = +Y up glTF, mặt trước hướng -Y Blender = +Z glTF),
    chân chạm Z=0, chiều cao chuẩn (mặc định 1.85m), tâm chân ở (0,0)
  - Làm sạch topology & decimate về ngân sách tam giác (mặc định ~16.000 tris)
  - Dựng khung xương tương thích KayKit Rig_Medium (gồm socket handslot.l/r) và skinning
    (Auto Weights kèm fallback capsule + bảo vệ áo choàng/khố không bị xương chân kéo rách)
  - Retarget & bake 11 animation clip của Chiến Sĩ từ anim_kaykit_rig_medium.glb vào NLA tracks
  - Xuất GLB kèm texture WebP <= 1024x1024

Chạy:
  blender --background --python scripts/blender_process_hero.py -- \
    --in raw.glb --out processed.glb --anim-lib assets/animations/anim_kaykit_rig_medium.glb
"""
import argparse
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
import bmesh
from mathutils import Matrix, Quaternion, Vector


WARRIOR_CLIPS = [
    "Idle",
    "Walking_A",
    "Running_A",
    "1H_Melee_Attack_Slice_Diagonal",
    "1H_Melee_Attack_Chop",
    "Hit_A",
    "Death_A",
    "Cheer",
    "Sit_Chair_Idle",
    "Block",
    "Interact",
]

# X -> X, Z (dọc xương KayKit Empty) -> +Y (dọc xương Blender), -Y -> +Z
P_KAYKIT_TO_BLENDER_BONE = Matrix((
    (1.0, 0.0, 0.0),
    (0.0, 0.0, -1.0),
    (0.0, 1.0, 0.0),
))

# Danh sách xương chính (không gồm IK controls)
BONE_PARENTS = {
    "root": None,
    "hips": "root",
    "spine": "hips",
    "chest": "spine",
    "head": "chest",
    "upperarm.l": "chest",
    "lowerarm.l": "upperarm.l",
    "wrist.l": "lowerarm.l",
    "hand.l": "wrist.l",
    "handslot.l": "hand.l",
    "upperarm.r": "chest",
    "lowerarm.r": "upperarm.r",
    "wrist.r": "lowerarm.r",
    "hand.r": "wrist.r",
    "handslot.r": "hand.r",
    "upperleg.l": "hips",
    "lowerleg.l": "upperleg.l",
    "foot.l": "lowerleg.l",
    "toes.l": "foot.l",
    "upperleg.r": "hips",
    "lowerleg.r": "upperleg.r",
    "foot.r": "lowerleg.r",
    "toes.r": "foot.r",
}

TOPO_ORDER = [
    "root", "hips", "spine", "chest", "head",
    "upperarm.l", "lowerarm.l", "wrist.l", "hand.l", "handslot.l",
    "upperarm.r", "lowerarm.r", "wrist.r", "hand.r", "handslot.r",
    "upperleg.l", "lowerleg.l", "foot.l", "toes.l",
    "upperleg.r", "lowerleg.r", "foot.r", "toes.r",
]


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--in", dest="inp", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--anim-lib", default="assets/animations/anim_kaykit_rig_medium.glb")
    p.add_argument("--target-tris", type=int, default=16000)
    p.add_argument("--target-height", type=float, default=1.85)
    p.add_argument("--tex-size", type=int, default=1024)
    p.add_argument("--rot-z-deg", type=float, default=0.0)
    p.add_argument("--keep-half", choices=["auto", "all", "negY", "posY"], default="auto")
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def maybe_decompress_glb(src_path: Path):
    data = src_path.read_bytes()
    if b"EXT_meshopt_compression" not in data:
        return src_path, None
    tmp = tempfile.NamedTemporaryFile(suffix=".glb", delete=False)
    tmp.close()
    tmp_path = Path(tmp.name)
    js = f"""
import {{ NodeIO }} from '@gltf-transform/core';
import {{ ALL_EXTENSIONS }} from '@gltf-transform/extensions';
import {{ MeshoptDecoder }} from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({{ 'meshopt.decoder': MeshoptDecoder }});
const doc = await io.read({repr(str(src_path))});
for (const ext of doc.getRoot().listExtensionsUsed()) {{
  if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
}}
await io.write({repr(str(tmp_path))}, doc);
"""
    repo_root = Path(__file__).resolve().parent.parent
    subprocess.run(["node", "--input-type=module", "-e", js], cwd=str(repo_root), check=True)
    return tmp_path, tmp_path


def count_tris(mesh_obj) -> int:
    return sum(max(0, len(p.vertices) - 2) for p in mesh_obj.data.polygons)


def isolate_primary_cluster(obj, mode: str):
    if mode == "all":
        return
    vs = [v.co for v in obj.data.vertices]
    if not vs:
        return
    ys = sorted(v.y for v in vs)
    y_min, y_max = ys[0], ys[-1]
    span = y_max - y_min
    if span <= 0:
        return

    keep_pred = None
    if mode == "negY":
        keep_pred = lambda co: co.y < 0.0
    elif mode == "posY":
        keep_pred = lambda co: co.y > 0.0
    else:
        # Phát hiện 2 cụm tách rời có khoảng trống ở giữa (artifact wrap của TRELLIS.2 CUDA)
        # Tìm khoảng trống lớn nhất giữa hai đỉnh liên tiếp theo Y
        max_gap = 0.0
        gap_mid = 0.0
        for i in range(len(ys) - 1):
            g = ys[i + 1] - ys[i]
            if g > max_gap:
                max_gap = g
                gap_mid = 0.5 * (ys[i] + ys[i + 1])
        if max_gap > span * 0.25:
            low_vs = [v for v in vs if v.y < gap_mid]
            high_vs = [v for v in vs if v.y >= gap_mid]
            # Chọn cụm có sải tay rộng hơn (hoặc nhiều đỉnh hơn ở vùng tay)
            def arm_span(arr):
                if not arr:
                    return 0.0
                z0 = min(v.z for v in arr)
                z1 = max(v.z for v in arr)
                mid = [abs(v.x) for v in arr if z0 + 0.45 * (z1 - z0) <= v.z <= z0 + 0.8 * (z1 - z0)]
                return max(mid) if mid else 0.0
            span_low = arm_span(low_vs)
            span_high = arm_span(high_vs)
            # Ở negY của warrior, tay dài ra hơn hẳn bản cụt tay; phòng khi bản cụt có áo choàng rộng hơn ở dưới, chỉ xét vùng z >= 0.45H
            print(f"Detected bimodal Y split: gap={max_gap:.3f} at Y={gap_mid:.3f} | low={len(low_vs)} arm_x={span_low:.3f} | high={len(high_vs)} arm_x={span_high:.3f}")
            if span_low >= span_high or len(low_vs) >= len(high_vs):
                keep_pred = lambda co, gm=gap_mid: co.y < gm
            else:
                keep_pred = lambda co, gm=gap_mid: co.y >= gm

    if keep_pred is None:
        return

    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    to_del = [v for v in bm.verts if not keep_pred(v.co)]
    if to_del and len(to_del) < len(bm.verts):
        print(f"Isolating primary character cluster: removing {len(to_del)}/{len(bm.verts)} duplicate vertices")
        bmesh.ops.delete(bm, geom=to_del, context="VERTS")
        bm.to_mesh(obj.data)
        obj.data.update()
    bm.free()


def normalize_and_clean(obj, target_height: float, target_tris: int, rot_z_deg: float, tex_size: int):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    if abs(rot_z_deg) > 1e-4:
        rot_m = Matrix.Rotation(math.radians(rot_z_deg), 4, "Z")
        for v in obj.data.vertices:
            v.co = rot_m @ v.co
        obj.data.update()

    vs = [v.co for v in obj.data.vertices]
    min_z = min(v.z for v in vs)
    max_z = max(v.z for v in vs)
    h = max(1e-4, max_z - min_z)
    scale = target_height / h
    cx = 0.5 * (min(v.x for v in vs) + max(v.x for v in vs))
    foot_vs = [v for v in vs if v.z <= min_z + h * 0.04]
    fy = sum(v.y for v in foot_vs) / max(1, len(foot_vs))

    for v in obj.data.vertices:
        v.co.x = (v.co.x - cx) * scale
        v.co.y = (v.co.y - fy) * scale
        v.co.z = (v.co.z - min_z) * scale
    obj.data.update()

    # Làm sạch đỉnh trùng và pháp tuyến sau khi chuẩn hóa kích thước 1.85m
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.00025)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

    # Smooth shading
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()

    # Decimate nếu vượt ngưỡng
    cur_tris = count_tris(obj)
    print(f"Normalized mesh before decimate: verts={len(obj.data.vertices)} tris={cur_tris}")
    if cur_tris > target_tris * 1.08:
        dec = obj.modifiers.new(name="Decimate", type="DECIMATE")
        dec.decimate_type = "COLLAPSE"
        dec.ratio = max(0.05, min(1.0, target_tris / cur_tris))
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)

    # Triangulate toàn bộ để đếm tris 1:1 với glTF
    tri = obj.modifiers.new(name="Triangulate", type="TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=tri.name)

    # Sửa pháp tuyến lần cuối & kiểm tra tính hợp lệ topology cho glTF exporter
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.validate(verbose=False)
    obj.data.update()

    for img in bpy.data.images:
        w, ih = img.size
        if w > tex_size or ih > tex_size:
            img.scale(min(w, tex_size), min(ih, tex_size))
        if not img.packed_file:
            try:
                img.pack()
            except Exception:
                pass

    print(f"Mesh after optimize: verts={len(obj.data.vertices)} tris={count_tris(obj)} uvs={len(obj.data.uv_layers)}")


def detect_landmarks(obj, height: float):
    vs = [v.co for v in obj.data.vertices]
    H = height

    def avg_point(pred, fallback):
        pts = [v for v in vs if pred(v)]
        if len(pts) < 5:
            return Vector(fallback)
        return Vector((
            sum(p.x for p in pts) / len(pts),
            sum(p.y for p in pts) / len(pts),
            sum(p.z for p in pts) / len(pts),
        ))

    # Chân trái (+X trong Blender)
    ankle_l = avg_point(lambda v: 0.05 * H <= v.z <= 0.09 * H and v.x > 0.03 * H and v.y < 0.08 * H, (0.11 * H, 0.015 * H, 0.065 * H))
    knee_l = avg_point(lambda v: 0.25 * H <= v.z <= 0.29 * H and v.x > 0.03 * H and v.y < 0.06 * H, (0.095 * H, -0.005 * H, 0.27 * H))
    thigh_l = avg_point(lambda v: 0.37 * H <= v.z <= 0.43 * H and 0.04 * H <= v.x <= 0.14 * H and v.y < 0.05 * H, (0.08 * H, -0.01 * H, 0.475 * H))
    toe_front = min([v.y for v in vs if v.z <= 0.04 * H and v.x > 0.03 * H] or [-0.075 * H])

    # Dọc trục thân (loại áo choàng phía sau và hai tay)
    waist = avg_point(lambda v: 0.52 * H <= v.z <= 0.58 * H and abs(v.x) < 0.08 * H and v.y < 0.07 * H, (0.0, -0.005 * H, 0.55 * H))
    chest = avg_point(lambda v: 0.67 * H <= v.z <= 0.74 * H and abs(v.x) < 0.10 * H and v.y < 0.07 * H, (0.0, -0.005 * H, 0.70 * H))
    head = avg_point(lambda v: 0.85 * H <= v.z <= 0.96 * H and abs(v.x) < 0.09 * H, (0.0, -0.01 * H, 0.90 * H))

    # Cánh tay +X (từ nách ra đầu ngón tay)
    max_arm_x = max([v.x for v in vs if v.z >= 0.48 * H and v.y < 0.06 * H] or [0.29 * H])
    sh_x = 0.112 * H
    elb_x = sh_x + (max_arm_x - sh_x) * 0.46
    wri_x = sh_x + (max_arm_x - sh_x) * 0.77
    hnd_x = sh_x + (max_arm_x - sh_x) * 0.87

    def arm_pt(xc, half_w, fb):
        return avg_point(lambda v: abs(v.x - xc) <= half_w and 0.42 * H <= v.z <= 0.82 * H and v.y < 0.06 * H, fb)

    sh_l = arm_pt(sh_x, 0.025 * H, (sh_x, -0.005 * H, 0.76 * H))
    sh_l.z = min(max(sh_l.z, 0.73 * H), 0.79 * H)
    sh_l.x = sh_x

    elb_l = arm_pt(elb_x, 0.025 * H, (elb_x, -0.015 * H, 0.65 * H))
    elb_l.z = min(max(elb_l.z, 0.60 * H), sh_l.z - 0.05 * H)
    elb_l.x = elb_x

    wri_l = arm_pt(wri_x, 0.022 * H, (wri_x, -0.045 * H, 0.56 * H))
    wri_l.z = min(max(wri_l.z, 0.50 * H), elb_l.z - 0.04 * H)
    wri_l.x = wri_x

    hnd_l = arm_pt(hnd_x, 0.02 * H, (hnd_x, -0.05 * H, 0.53 * H))
    hnd_l.z = min(hnd_l.z, wri_l.z - 0.015 * H)
    hnd_l.x = hnd_x

    def mir(p: Vector) -> Vector:
        return Vector((-p.x, p.y, p.z))

    hips_p = Vector((0.0, waist.y, 0.495 * H))
    spine_p = Vector((0.0, waist.y, 0.575 * H))
    chest_p = Vector((0.0, chest.y, 0.67 * H))
    neck_p = Vector((0.0, head.y, 0.82 * H))
    head_top = Vector((0.0, head.y, 0.985 * H))

    up_leg_l = Vector((thigh_l.x, thigh_l.y, 0.475 * H))
    kn_l = Vector((knee_l.x, knee_l.y, 0.27 * H))
    ank_l = Vector((ankle_l.x, ankle_l.y, 0.065 * H))
    ball_l = Vector((ankle_l.x, -0.035 * H, 0.02 * H))
    toe_tip_l = Vector((ankle_l.x, min(toe_front * 0.9, -0.065 * H), 0.015 * H))

    slot_l = hnd_l + (hnd_l - wri_l).normalized() * (0.045 * H)

    # (head, tail) cho từng xương
    bones = {
        "root": (Vector((0.0, 0.0, 0.0)), Vector((0.0, 0.0, 0.14 * H))),
        "hips": (hips_p, spine_p),
        "spine": (spine_p, chest_p),
        "chest": (chest_p, neck_p),
        "head": (neck_p, head_top),
        "upperarm.l": (sh_l, elb_l),
        "lowerarm.l": (elb_l, wri_l),
        "wrist.l": (wri_l, hnd_l),
        "hand.l": (hnd_l, slot_l),
        "handslot.l": (slot_l, slot_l + Vector((0.0, -0.05 * H, 0.0))),
        "upperarm.r": (mir(sh_l), mir(elb_l)),
        "lowerarm.r": (mir(elb_l), mir(wri_l)),
        "wrist.r": (mir(wri_l), mir(hnd_l)),
        "hand.r": (mir(hnd_l), mir(slot_l)),
        "handslot.r": (mir(slot_l), mir(slot_l) + Vector((0.0, -0.05 * H, 0.0))),
        "upperleg.l": (up_leg_l, kn_l),
        "lowerleg.l": (kn_l, ank_l),
        "foot.l": (ank_l, ball_l),
        "toes.l": (ball_l, toe_tip_l),
        "upperleg.r": (mir(up_leg_l), mir(kn_l)),
        "lowerleg.r": (mir(kn_l), mir(ank_l)),
        "foot.r": (mir(ank_l), mir(ball_l)),
        "toes.r": (mir(ball_l), mir(toe_tip_l)),
    }
    return bones


def sample_kaykit_animations(anim_glb: Path):
    existing_objs = set(bpy.data.objects)
    existing_acts = set(bpy.data.actions)

    bpy.ops.import_scene.gltf(filepath=str(anim_glb))
    imported_objs = [o for o in bpy.data.objects if o not in existing_objs]

    by_name = {o.name: o for o in imported_objs}

    def mute_except(track_name):
        for o in imported_objs:
            if o.animation_data:
                o.animation_data.action = None
                for tr in o.animation_data.nla_tracks:
                    tr.mute = (tr.name != track_name)

    # Lấy T-Pose tham chiếu
    mute_except("T-Pose")
    bpy.context.scene.frame_set(0)
    bpy.context.view_layer.update()

    tpose = {}
    for bname in TOPO_ORDER:
        o = by_name.get(bname)
        if o:
            tpose[bname] = {
                "pos": o.matrix_world.translation.copy(),
                "rot": (o.matrix_world.to_3x3().normalized() @ P_KAYKIT_TO_BLENDER_BONE),
            }

    clips = {}
    for clip_name in WARRIOR_CLIPS:
        mute_except(clip_name)
        fend = 0.0
        for o in imported_objs:
            if o.animation_data:
                for tr in o.animation_data.nla_tracks:
                    if not tr.mute and tr.strips:
                        fend = max(fend, tr.strips[0].frame_end)
        last_frame = max(1, int(math.ceil(fend)))
        frames = []
        for f in range(0, last_frame + 1):
            bpy.context.scene.frame_set(f)
            bpy.context.view_layer.update()
            pose = {}
            for bname in TOPO_ORDER:
                o = by_name.get(bname)
                if o:
                    pose[bname] = {
                        "pos": o.matrix_world.translation.copy(),
                        "rot": (o.matrix_world.to_3x3().normalized() @ P_KAYKIT_TO_BLENDER_BONE),
                    }
            frames.append((f, pose))
        clips[clip_name] = frames

    # Dọn sạch toàn bộ object và action tạm từ anim_lib
    for o in imported_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    for act in list(bpy.data.actions):
        if act not in existing_acts:
            bpy.data.actions.remove(act, do_unlink=True)
    bpy.context.scene.frame_set(0)
    return tpose, clips


def build_armature(bones_geom: dict, tpose: dict):
    arm_data = bpy.data.armatures.new("Rig")
    arm = bpy.data.objects.new("Rig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")

    ebones = {}
    for bname in TOPO_ORDER:
        h, t = bones_geom[bname]
        eb = arm_data.edit_bones.new(bname)
        eb.head = h
        eb.tail = t
        if (eb.tail - eb.head).length < 1e-4:
            eb.tail = eb.head + Vector((0.0, -0.05, 0.0))
        eb.use_connect = False
        if bname in tpose:
            m_ref = tpose[bname]["rot"]
            ref_y = (m_ref @ Vector((0.0, 1.0, 0.0))).normalized()
            ref_z = (m_ref @ Vector((0.0, 0.0, 1.0))).normalized()
            dst_y = (eb.tail - eb.head).normalized()
            q_align = ref_y.rotation_difference(dst_y)
            eb.align_roll(q_align @ ref_z)
        ebones[bname] = eb

    for bname, parent in BONE_PARENTS.items():
        if parent and parent in ebones:
            ebones[bname].parent = ebones[parent]

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm


def dist_point_to_segment(p: Vector, a: Vector, b: Vector) -> float:
    ab = b - a
    len_sq = ab.length_squared
    if len_sq < 1e-8:
        return (p - a).length
    t = max(0.0, min(1.0, (p - a).dot(ab) / len_sq))
    return (p - (a + ab * t)).length


def apply_capsule_weights(obj, arm, bones_geom: dict):
    deform_bones = [b for b in TOPO_ORDER if b not in ("root", "handslot.l", "handslot.r")]
    vgroups = {b: obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b) for b in TOPO_ORDER}
    for vg in vgroups.values():
        vg.remove(list(range(len(obj.data.vertices))))

    for v in obj.data.vertices:
        p = v.co
        scored = []
        for b in deform_bones:
            h, t = bones_geom[b]
            d = dist_point_to_segment(p, h, t)
            # Ưu tiên cùng nửa trái/phải
            if b.endswith(".l") and p.x < -0.03:
                d += 0.6
            elif b.endswith(".r") and p.x > 0.03:
                d += 0.6
            # Cách ly thân với tay
            if "arm" in b or "wrist" in b or "hand" in b:
                if abs(p.x) < abs(bones_geom[b][0].x) * 0.72:
                    d += 0.5
            w = 1.0 / ((d + 0.015) ** 3.2)
            scored.append((w, b))
        scored.sort(reverse=True)
        top = scored[:4]
        s = sum(w for w, _ in top) or 1.0
        for w, b in top:
            vgroups[b].add([v.index], w / s, "REPLACE")


def refine_anatomical_weights(obj, height: float):
    """Làm sạch trọng số áo choàng, khố trước và phân tách trái/phải để không kéo rách khi chạy/đánh."""
    H = height
    vgroups = {g.name: g for g in obj.vertex_groups}
    vg_by_idx = {g.index: g.name for g in obj.vertex_groups}

    def set_weights(v_idx: int, pairs):
        for g in obj.vertex_groups:
            try:
                g.remove([v_idx])
            except RuntimeError:
                pass
        total = sum(w for _, w in pairs)
        if total <= 0:
            vgroups["hips"].add([v_idx], 1.0, "REPLACE")
            return
        for bname, w in pairs:
            if w > 0.001 and bname in vgroups:
                vgroups[bname].add([v_idx], w / total, "REPLACE")

    for v in obj.data.vertices:
        p = v.co
        # 1. Áo choàng phía sau: chỉ tính từ Z >= 0.145*H (~0.27m) trở lên để không bao giờ dính gót/bắp chân
        in_leg_band = abs(p.x) < 0.155 * H
        is_cape = (p.z >= 0.145 * H) and (
            (in_leg_band and p.y > 0.068 * H and p.z < 0.76 * H)
            or (not in_leg_band and p.y > 0.035 * H and p.z < 0.58 * H)
            or (p.y > 0.055 * H and 0.52 * H <= p.z < 0.78 * H)
        )
        if is_cape:
            tz = (p.z - 0.35 * H) / (0.40 * H)
            tz = max(0.0, min(1.0, tz))
            w_chest = tz * tz
            w_spine = 2.0 * tz * (1.0 - tz) * 0.9
            w_hips = (1.0 - tz) ** 2 + 0.15
            set_weights(v.index, [("chest", w_chest), ("spine", w_spine), ("hips", w_hips)])
            continue

        # 2. Vạt khố trước giữa hai đùi
        if abs(p.x) < 0.04 * H and p.y < 0.025 * H and 0.27 * H <= p.z <= 0.50 * H:
            set_weights(v.index, [("hips", 0.85), ("spine", 0.15)])
            continue

        # 3. Lọc trộn chéo trái/phải, thân/chân và giới hạn tối đa 4 xương/đỉnh
        cur = []
        for ge in v.groups:
            bname = vg_by_idx.get(ge.group)
            if not bname or bname == "root":
                continue
            w = ge.weight
            if p.x > 0.022 * H and bname.endswith(".r"):
                continue
            if p.x < -0.022 * H and bname.endswith(".l"):
                continue
            # Chân dưới / giày không dính xương thân hoặc tay
            if p.z < 0.34 * H and bname in ("hips", "spine", "chest", "head"):
                continue
            if p.z < 0.45 * H and ("arm" in bname or "wrist" in bname or "hand" in bname):
                continue
            # Chân dưới không giữ trọng số đỉnh ở thân trên
            if p.z > 0.54 * H and ("leg" in bname or "foot" in bname or "toes" in bname):
                continue
            # Tay ngoài không dính vào xương chân
            if abs(p.x) > 0.18 * H and p.z > 0.45 * H and p.y < 0.04 * H and ("leg" in bname or "foot" in bname or "toes" in bname):
                continue
            cur.append((bname, w))

        cur.sort(key=lambda x: -x[1])
        cur = cur[:4]
        if not cur:
            if p.z < 0.14 * H:
                cur = [("foot.l" if p.x >= 0 else "foot.r", 1.0)]
            elif p.z < 0.34 * H:
                cur = [("lowerleg.l" if p.x >= 0 else "lowerleg.r", 1.0)]
            else:
                cur = [("hips", 1.0)]
        set_weights(v.index, cur)


def skin_mesh(obj, arm, bones_geom: dict, height: float):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm

    auto_ok = False
    try:
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        unweighted = sum(1 for v in obj.data.vertices if sum(g.weight for g in v.groups) < 0.01)
        print(f"ARMATURE_AUTO finished: unweighted={unweighted}/{len(obj.data.vertices)}")
        if unweighted <= len(obj.data.vertices) * 0.02:
            auto_ok = True
    except RuntimeError as e:
        print(f"ARMATURE_AUTO failed ({e}), falling back to capsule skinning")

    if not auto_ok:
        bpy.ops.object.parent_set(type="ARMATURE_NAME")
        apply_capsule_weights(obj, arm, bones_geom)

    refine_anatomical_weights(obj, height)

    # Bảo đảm mọi vertex group tồn tại cho TOPO_ORDER
    for b in TOPO_ORDER:
        if b not in obj.vertex_groups:
            obj.vertex_groups.new(name=b)

    unweighted_after = sum(1 for v in obj.data.vertices if sum(g.weight for g in v.groups) < 0.01)
    print(f"Skinning complete: unweighted_after={unweighted_after}")


def retarget_clips(arm, tpose: dict, clips: dict):
    arm.animation_data_create()
    src_hips_rest = tpose["hips"]["pos"]
    src_leg_z = max(0.05, tpose["upperleg.l"]["pos"].z)
    dst_leg_z = max(0.05, arm.data.bones["upperleg.l"].head_local.z)
    pos_scale = dst_leg_z / src_leg_z
    print(f"Retarget scale (dst_leg/src_leg): {pos_scale:.3f}")

    rest_local_mats = {}
    for bname in TOPO_ORDER:
        b = arm.data.bones[bname]
        parent = b.parent
        p_rest = parent.matrix_local if parent else Matrix.Identity(4)
        rest_local_mats[bname] = p_rest.inverted() @ b.matrix_local

    for bname in TOPO_ORDER:
        arm.pose.bones[bname].rotation_mode = "QUATERNION"

    for clip_name in WARRIOR_CLIPS:
        frames = clips.get(clip_name)
        if not frames:
            print(f"WARNING: clip {clip_name} missing from anim library")
            continue

        act = bpy.data.actions.new(name=clip_name)
        act.use_fake_user = True
        arm.animation_data.action = act

        for f, pose in frames:
            pose_arm_mats = {}
            for bname in TOPO_ORDER:
                pb = arm.pose.bones[bname]
                parent = pb.parent
                p_pose = pose_arm_mats[parent.name] if parent else Matrix.Identity(4)
                m_base = p_pose @ rest_local_mats[bname]

                src_entry = pose.get(bname)
                if src_entry:
                    r_target = src_entry["rot"]
                else:
                    r_target = m_base.to_3x3()

                r_basis = m_base.to_3x3().inverted() @ r_target
                q = r_basis.to_quaternion()
                pb.rotation_quaternion = q

                if bname == "hips" and "hips" in pose:
                    delta = (pose["hips"]["pos"] - src_hips_rest) * pos_scale
                    # Giữ hips không quá thấp làm gập chân khi đi/chạy bình thường
                    desired_pos = arm.data.bones["hips"].head_local + delta
                    loc_basis = m_base.inverted() @ desired_pos
                    pb.location = loc_basis
                    pb.keyframe_insert(data_path="location", frame=f)
                else:
                    pb.location = Vector((0.0, 0.0, 0.0))

                pb.keyframe_insert(data_path="rotation_quaternion", frame=f)

                mat_basis = Matrix.Translation(pb.location) @ q.to_matrix().to_4x4()
                pose_arm_mats[bname] = m_base @ mat_basis

        # Đưa vào NLA track mang đúng tên clip
        tr = arm.animation_data.nla_tracks.new()
        tr.name = clip_name
        strip = tr.strips.new(clip_name, 0, act)
        strip.action_frame_start = frames[0][0]
        strip.action_frame_end = frames[-1][0]
        arm.animation_data.action = None
        print(f"  Baked NLA track '{clip_name}' ({len(frames)} frames)")


def main():
    args = parse_args()
    in_path = Path(args.inp).resolve()
    out_path = Path(args.out).resolve()
    anim_path = Path(args.anim_lib).resolve()

    tmp_anim = None
    try:
        anim_ready, tmp_anim = maybe_decompress_glb(anim_path)

        clear_scene()
        bpy.ops.import_scene.gltf(filepath=str(in_path))

        meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
        if not meshes:
            raise RuntimeError(f"Không có mesh nào trong {in_path}")

        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        if len(meshes) > 1:
            bpy.ops.object.join()

        hero_mesh = bpy.context.view_layer.objects.active
        hero_mesh.name = "Hero_Warrior_Body"
        hero_mesh.data.name = "Hero_Warrior_Body_Mesh"

        # Xóa object không phải mesh (Empty gốc từ glTF import)
        for o in list(bpy.context.scene.objects):
            if o != hero_mesh:
                bpy.data.objects.remove(o, do_unlink=True)

        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        isolate_primary_cluster(hero_mesh, args.keep_half)
        normalize_and_clean(hero_mesh, args.target_height, args.target_tris, args.rot_z_deg, args.tex_size)

        bones_geom = detect_landmarks(hero_mesh, args.target_height)
        tpose, clips = sample_kaykit_animations(anim_ready)
        arm = build_armature(bones_geom, tpose)
        skin_mesh(hero_mesh, arm, bones_geom, args.target_height)
        retarget_clips(arm, tpose, clips)

        out_path.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.object.select_all(action="DESELECT")
        arm.select_set(True)
        hero_mesh.select_set(True)
        bpy.context.view_layer.objects.active = arm

        bpy.ops.export_scene.gltf(
            filepath=str(out_path),
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=False,
            export_skins=True,
            export_all_influences=False,
            export_animations=True,
            export_animation_mode="NLA_TRACKS",
            export_nla_strips=True,
            export_bake_animation=True,
            export_image_format="WEBP",
            export_image_quality=90,
            export_materials="EXPORT",
            export_normals=True,
            export_texcoords=True,
        )
        print(f"SUCCESS exported {out_path} ({out_path.stat().st_size} bytes)")
    finally:
        if tmp_anim and tmp_anim.exists():
            tmp_anim.unlink()


if __name__ == "__main__":
    main()
