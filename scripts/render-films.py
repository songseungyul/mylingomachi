"""Offline film authoring for the two performers in src/films.json.

From the project root, run python scripts/render-films.py ACTOR [LINE_KEY]
with the original Ditto source and weights in e2e-out. Existing MP4s are
preserved. Use --output e2e-out/review to render a new take separately.
"""
from pathlib import Path
import argparse
import hashlib
import json
import random
import subprocess
import sys

import cv2
import numpy as np
import onnxruntime as ort

ROOT = Path("e2e-out/neural")
CAST = json.loads(Path("src/films.json").read_text(encoding="utf8"))
CONFIG = ROOT / "ditto_cfg/v0.4_hubert_cfg_trt.pkl"


def model(name):
    return str(ROOT / "ditto_onnx" / (name + ".onnx"))


def session(name):
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 4
    opts.add_session_config_entry("session.intra_op.allow_spinning", "0")
    return ort.InferenceSession(model(name), opts, providers=["CPUExecutionProvider"])


def features(key, hubert):
    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", f"public/voice/{key}.mp3",
        "-ar", "16000", "-ac", "1", "-f", "f32le", "-",
    ])
    audio = np.frombuffer(pcm, np.float32)
    n = (len(audio) + 639) // 640
    padded = np.pad(audio, (2000, 6480))
    frames = []
    for start in range(0, n * 640, 3200):
        inputs = {"input_values": padded[None, start:start + 6480]}
        z = hubert.run(None, inputs)[0].reshape(-1, 1024)
        frames.append(z[-14:-4].reshape(5, 2, 1024).mean(1))
    return np.concatenate(frames)[:n]


def prepare(actor, keys):
    if hashlib.sha256(CONFIG.read_bytes()).hexdigest() != "be6729ca19e25269c4447d8ff4062e18de053b0f6dd38fdb6ef8166de6e8f3e3":
        raise ValueError("Unexpected Ditto config. Check the checkpoint version.")
    sys.path.insert(0, str(Path("e2e-out/ditto").resolve()))
    from core.atomic_components.audio2motion import Audio2Motion
    from core.atomic_components.cfg import parse_cfg
    from core.atomic_components.condition_handler import ConditionHandler
    from core.atomic_components.motion_stitch import MotionStitch, bin66_to_degree, transform_keypoint
    from core.models.appearance_extractor import AppearanceExtractor
    from core.models.motion_extractor import MotionExtractor

    if np.__version__.startswith("1."):
        sys.modules.setdefault("numpy._core.multiarray", np.core.multiarray)
    cfg = parse_cfg(CONFIG, str(ROOT))
    preset = cfg[-1]
    stitch = MotionStitch(dict(model_path=model("stitch_network"), device="cpu"))
    cx, cy, size = CAST[actor]["crop"]
    original = cv2.imread(f"public/cast/{CAST[actor].get('portrait', actor)}.webp", cv2.IMREAD_UNCHANGED)
    a = original[:, :, 3:4] / 255.
    rgb = (original[:, :, 2::-1] * a + np.array([100, 78, 56]) * (1-a)).astype("uint8")
    matrix = np.array([[1., 0, -cx], [0, 1., -cy]]) * (512 / size)
    matrix[:, 2] += 256
    crop = cv2.warpAffine(rgb, matrix, (512, 512), flags=cv2.INTER_CUBIC, borderValue=(100, 78, 56))
    image = cv2.resize(crop, (256, 256), interpolation=cv2.INTER_AREA).astype("f") / 255.
    batch = image[None].transpose(0, 3, 1, 2)
    source = MotionExtractor(model("motion_extractor"), device="cpu")(batch)
    appearance = AppearanceExtractor(model("appearance_extractor"), device="cpu")(batch)
    motions = {}
    if "listen" in keys:
        start = transform_keypoint(source)
        poses = {}
        for i in [0, 7, 14, 18, 19, 20, 21, 22, 24, 26, 29, 34, 43, 53, 62, 71, 83, 91]:
            nod = np.exp(-((i-23.) / 8.)**2)
            turn = np.sin(i * np.pi / 50) * (1 if actor == "en9" else -1)
            m = source.copy()
            m["pitch"] = bin66_to_degree(source["pitch"]) + (2.1 if actor == "en9" else 1.35)*nod + .48*np.sin(i*np.pi/50)
            m["yaw"] = bin66_to_degree(source["yaw"]) + .96*turn
            m["roll"] = bin66_to_degree(source["roll"]) + .38*turn
            eye = i-14 if 14 <= i <= 28 else 0
            m["exp"] = source["exp"] + preset["delta_eye_arr"][eye].reshape(1, -1)*1.05
            pose = stitch.stitch_net(start, transform_keypoint(m))
            poses[i] = pose
        motions["listen"] = start, poses, 100
    if set(keys) == {"listen"}:
        return appearance, matrix, motions

    hubert = session("hubert")
    cond = ConditionHandler(**cfg[1])
    cond.setup({}, preset["emo"], ch_info=preset["ch_info"])
    sampler = Audio2Motion(dict(cfg[2], device="cpu", model_path=model("lmdm_v0.4_hubert")))
    for key in keys:
        if key == "listen":
            continue
        seed = int(key.split("-")[1], 16)
        np.random.seed(seed)
        random.seed(seed)
        audio = features(key, hubert)
        sampler.setup(cond.x_s_info_0, overlap_v2=10, fix_kp_cond=1, fix_kp_cond_dim=[0, 202],
                      sampling_timesteps=24, v_min_max_for_clip=preset["v_min_max_for_clip"])
        seq = cond(np.pad(audio, ((6, 6), (0, 0)), mode="edge"), 0)
        result = None
        for j in range(0, max(1, len(seq)-10), 70):
            block = seq[j:j+80]
            padded = np.pad(block, ((0, 80-len(block)), (0, 0)), mode="edge")
            result = sampler(padded[None].astype("f"), result)
        info = sampler.cvt_fmt(sampler._smo(result, 0, result.shape[1]))
        n = len(audio)
        stitch.setup(N_d=n, x_s_info=source, ch_info=preset["ch_info"],
                     delta_eye_arr=preset["delta_eye_arr"], delta_eye_open_n=-1,
                     use_d_keys=(dict(exp=.87, pitch=.23, yaw=.18, roll=.19, t=.12) if actor == "ja5"
                                 else dict(exp=1.04, pitch=.45, yaw=.37, roll=.4, t=.31)), d0=info[1])
        poses = {}
        for i, state in enumerate(info[6:6+n]):
            start, pose = stitch(source, state)
            if i in (0, n-1) or i % 2:
                poses[i] = pose
        if actor == "ja5":
            # With the closed-mouth source, return to neutral for consonants
            # formed with both lips. Keep cheek and chin motion continuous.
            marks = json.loads(Path("public/voice/ja.json").read_text(encoding="utf8"))[key][1]
            for j, (ms, ph) in enumerate(marks[:-1]):
                if ph in ("m", "p", "b"):
                    i = min(n-1, 2*int(((ms+marks[j+1][0])/80+1)/2)+1)
                    v = poses[i][0]
                    v[[19, 20]] = start[0, [19, 20]] + (v[12] - start[0, 12])
        motions[key] = start, poses, n
    return appearance, matrix, motions


def interpolate(frames):
    """Bidirectional optical flow between neural video frames at 25 fps."""
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setFinestScale(1)
    flow.setVariationalRefinementIterations(2)
    y, x = np.mgrid[:512, :512].astype("f")
    grid = np.stack([x, y], axis=2)
    times = sorted(frames)
    for start, end in zip(times, times[1:]):
        if start + 1 == end:
            continue
        a, b = frames[start], frames[end]
        grey = [cv2.cvtColor(c, cv2.COLOR_BGR2GRAY) for c in (a, b)]
        ab = flow.calc(grey[0], grey[1], None)
        ba = flow.calc(grey[1], grey[0], None)
        for i in range(start+1, end):
            q = (i-start)/(end-start)
            l = cv2.remap(a, grid+q*ba, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            r = cv2.remap(b, grid+(1-q)*ab, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            frames[i] = cv2.addWeighted(l, 1-q, r, q, 0)


def encode(actor, key, frames, n, matrix, path):
    if key == "listen":
        frames[n] = frames[0]
    interpolate(frames)
    inv = cv2.invertAffineTransform(matrix)
    src = cv2.imread(f"public/cast/{CAST[actor].get('portrait', actor)}.webp", cv2.IMREAD_UNCHANGED)
    h, w = src.shape[:2]
    width, height = CAST[actor]["size"]
    bg = cv2.resize(cv2.imread(f"scripts/film-plates/{actor}.jpg"), (width, height))
    alpha = src[:, :, 3:4].astype("f")/255
    base = src[:, :, :3].astype("f")
    y, x = np.mgrid[:512, :512].astype("f")
    rx, ry, cy = (94, 135, 293) if actor == "en9" else (105, 157, 296)
    radius = ((abs(x-256)/rx)**2.8+(abs(y-cy)/ry)**2.8)**(1/2.8)
    mask = np.clip((1.09-radius)/.35, 0, 1)
    mask = cv2.warpAffine(mask*mask*(3-2*mask), inv, (w, h))[:, :, None]
    temp = path.with_suffix(".partial.mp4")
    args = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
            "-s", f"{width}x{height}", "-r", "25", "-i", "-"]
    if key != "listen":
        args += ["-i", f"public/voice/{key}.mp3", "-c:a", "aac", "-b:a", "96k"]
    args += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-threads", "2", "-crf", "15",
             "-preset", "veryfast", "-movflags", "+faststart", str(temp)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as proc:
        for i in range(n):
            frame = frames[min(i+1, n-1) if key.startswith("ja") else i]
            sharp = cv2.addWeighted(frame, 1.45, cv2.GaussianBlur(frame, (0, 0), 1.25), -.45, 0)
            face = cv2.warpAffine(sharp, inv, (w, h), flags=cv2.INTER_CUBIC)
            shot = bg.copy()
            rgb = base+(face-base)*mask
            shot[height-h:, :w] = np.clip(rgb*alpha+bg[height-h:, :w]*(1-alpha), 0, 255).astype("uint8")
            proc.stdin.write(shot.tobytes())
    if proc.returncode:
        raise subprocess.CalledProcessError(proc.returncode, args)
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("actor", choices=CAST)
    parser.add_argument("key", nargs="?")
    parser.add_argument("--output", type=Path, default=Path("public/films"))
    args = parser.parse_args()
    actor = args.actor
    keys = CAST[actor]["lines"] + ["listen"]
    if args.key and args.key not in keys:
        parser.error("Unknown line key for this actor")
    dest = args.output / actor
    dest.mkdir(parents=True, exist_ok=True)
    keys = [k for k in keys if (not args.key or args.key == k) and not (dest / (k+".mp4")).exists()]
    if not keys:
        return
    cv2.setNumThreads(2)
    appearance, matrix, motions = prepare(actor, keys)
    # The full ONNX grid sampler is supported on CPU, even on machines
    # without CUDA. No inference code or checkpoints ship in the web bundle.
    warp, decoder = session("warp_network_ori"), session("decoder")
    for key, (src, poses, n) in motions.items():
        frames = {}
        for i, dst in poses.items():
            feature = warp.run(None, dict(feature_3d=appearance, kp_source=src, kp_driving=dst))[0]
            out = decoder.run(None, dict(feature=feature))[0]
            if not np.isfinite(out).all():
                raise ValueError(f"Invalid frame {i} of {key}")
            frames[i] = np.clip(out[0].transpose(1, 2, 0)*255, 0, 255).astype("uint8")[:, :, ::-1].copy()
        path = dest / (key + ".mp4")
        encode(actor, key, frames, n, matrix, path)
        print(path, flush=True)


if __name__ == "__main__":
    main()
