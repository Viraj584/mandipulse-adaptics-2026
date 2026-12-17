#!/usr/bin/env python3
"""Studio-quality 1920x1080 automated demo video generator for MandiPulse (Adaptics 2026 Finals).

Showcases:
- 8 Indian perishable crops (Tomato, Onion, Banana, Spinach, Mango, Grapes, Potato, Okra)
- 6 Pan-India agri hubs across 4 states (Maharashtra, Karnataka, Madhya Pradesh, Gujarat)
- Crop-specific transport temperature/humidity & open-truck spoilage biology
- 100% native Hindi & Marathi UI (zero English jargon)
- Transparent Rupee Breakdown, 1-Tap Profit Boosters, WhatsApp/SMS sharing
- FPO/Farmer-Group Shared Trucks (-62% freight + OTP) & Chilling-Safe Cold Storage + e-NWR Loan
- Farmer Sales Passbook + Completed Adaption Labs Grade C->A (+30% Adaptive Data / +52.9% AutoScientist)
- Multilingual ElevenLabs Kisan Helper & Night Mandi mode

Voiceover: ElevenLabs REST TTS (`Aman - Indian male`, `eleven_multilingual_v2`) when
ELEVENLABS_API_KEY is present in env or .env, with automatic edge-tts fallback.
"""

from __future__ import annotations

import argparse
import asyncio
import os
import shutil
import socket
import subprocess
import time
from pathlib import Path
from typing import Any

import edge_tts
import requests
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "app"
VIDEO_DIR = ROOT / "video"
WORK_DIR = VIDEO_DIR / "_build"
FINAL_MP4 = VIDEO_DIR / "MandiPulse_Grand_Finals_Demo_1080p.mp4"
ENV_FILE = ROOT / ".env"

ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1"
ELEVENLABS_MODEL_ID = "eleven_multilingual_v2"
ELEVENLABS_DEFAULT_VOICE_ID = "jOjeeDVKnAxGl1jZDUwy"  # Aman - Indian male
VOICE_NAME = "en-IN-PrabhatNeural"
VOICE_RATE = "+12%"
PAUSE_BETWEEN_SHOTS_SEC = 0.45

SHOTS: list[dict[str, str]] = [
    {
        "id": "shot1",
        "chapter": "01 · 8 Crops & 6 Pan-India Hubs — Real Rupees After Physics",
        "narration": (
            "India loses 1.52 lakh crore rupees every year to post-harvest wastage across tomatoes, onions, bananas, grapes, potatoes, and okra. "
            "Static mandi portals show headline prices while ignoring highway heat decay and transport costs. "
            "Meet MandiPulse — covering 8 major perishable crops across 6 Indian agricultural belts in Maharashtra, Karnataka, Madhya Pradesh, and Gujarat, "
            "showing farmers real net rupees in pocket in under 60 seconds."
        ),
    },
    {
        "id": "shot2",
        "chapter": "02 · Transparent Rupee Breakdown, 1-Tap Profit Boosters & WhatsApp Share",
        "narration": (
            "MandiPulse needs zero farm hardware on Day 1. "
            "Farmers can snap a crate photo for instant ripeness grading, see exactly where every rupee goes from gross value to heat loss and freight, "
            "tap one-click profit boosters to preview instant extra rupees from pre-cooling or shared trucks, "
            "and share their plan straight to WhatsApp or SMS with their truck driver or family."
        ),
    },
    {
        "id": "shot3",
        "chapter": "03 · Crop Transport Biology & Live Q10 Heat Clock (Kolar, Karnataka · हिंदी)",
        "narration": (
            "Switch to Kolar in Karnataka, pick Okra, and switch to Hindi — the entire app adapts instantly with zero English jargon. "
            "MandiPulse explains each crop's exact transport temperature, humidity needs, and how regular open trucks cause bruising and blackening. "
            "Its live Open-Meteo Q10 clock automatically adjusts pre-cooling from 12 degrees for tomatoes to 9 degrees for okra or 1 degree for grapes, "
            "ranking Kolar, Bengaluru, Hosur, and Chennai mandis by true net rupees."
        ),
    },
    {
        "id": "shot4",
        "chapter": "04 · 100% Native Hindi Shared Trucks (-62%) & Chilling-Safe Cold Storage",
        "narration": (
            "Every word in Shared Trucks and Cold Storage translates into plain farmer Hindi and Marathi — no confusing acronyms. "
            "Farmers join local group trucks to cut freight up to 62 percent with an instant Gate OTP. "
            "Below, MandiPulse automatically blocks 2 degree potato chillers that damage okra, tomatoes, bananas, and mangoes, "
            "while estimating 70 percent bank pledge credit at 7 percent interest on safe chambers."
        ),
    },
    {
        "id": "shot5",
        "chapter": "05 · Farmer Sales Passbook & Verified Adaption Labs (+52.9% AutoScientist Gain)",
        "narration": (
            "After selling, farmers record their real mandi patti in a simple earnings passbook. "
            "Under the hood, FPO managers can inspect our live completed Adaption Labs pipeline — "
            "with a 50,000-row physics corpus, Grade C to A Adaptive Data optimization delivering 30 percent quality gain, "
            "8-language vernacular expansion, and a completed AutoScientist LoRA run on Qwen 3.5 4B achieving 52.9 percent gain."
        ),
    },
    {
        "id": "shot6",
        "chapter": "06 · Multilingual ElevenLabs Kisan Helper & Night Mandi Dark Mode",
        "narration": (
            "And whenever a farmer needs live help, our floating ElevenLabs Kisan Helper switches instantly across English, Hindi, and Marathi "
            "to guide and navigate the app by voice — in Field Daylight or Night Mandi dark mode. "
            "MandiPulse: real rupees after physics, built for India's smallholders."
        ),
    },
]


def load_env_file() -> None:
    if not ENV_FILE.exists():
        return
    for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


def ffprobe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(path),
        ],
        capture_output=True, text=True, check=True,
    )
    return float(res.stdout.strip())


def generate_elevenlabs_clip(api_key: str, voice_id: str, text: str, dest: Path) -> None:
    res = requests.post(
        f"{ELEVENLABS_API_BASE}/text-to-speech/{voice_id}",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        json={
            "text": text,
            "model_id": ELEVENLABS_MODEL_ID,
            "voice_settings": {"stability": 0.52, "similarity_boost": 0.78, "style": 0.25},
        },
        timeout=60,
    )
    res.raise_for_status()
    dest.write_bytes(res.content)


async def generate_narration_clips(force_tts: bool = False) -> list[dict[str, Any]]:
    load_env_file()
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    voice_id = os.environ.get("ELEVENLABS_VOICE_ID", "").strip() or ELEVENLABS_DEFAULT_VOICE_ID

    if api_key:
        print(f"ElevenLabs TTS enabled (voice_id={voice_id}, model={ELEVENLABS_MODEL_ID})", flush=True)
    else:
        print(f"Using edge-tts fallback ({VOICE_NAME})", flush=True)

    metadata: list[dict[str, Any]] = []
    for shot in SHOTS:
        mp3_path = WORK_DIR / f"{shot['id']}.mp3"
        if force_tts or not mp3_path.exists():
            if api_key:
                generate_elevenlabs_clip(api_key, voice_id, shot["narration"], mp3_path)
            else:
                comm = edge_tts.Communicate(shot["narration"], VOICE_NAME, rate=VOICE_RATE)
                await comm.save(str(mp3_path))
            print(f"Generated {shot['id']}.mp3", flush=True)
        dur = ffprobe_duration(mp3_path)
        metadata.append({**shot, "audio": str(mp3_path), "duration": dur})
        print(f"Audio ready: {shot['id']}.mp3 ({dur:.2f}s)", flush=True)
    return metadata


def build_master_audio(shots_meta: list[dict[str, Any]]) -> tuple[Path, float]:
    lead_in = WORK_DIR / "lead_in.wav"
    pause = WORK_DIR / "pause.wav"
    for target, dur in ((lead_in, 0.60), (pause, PAUSE_BETWEEN_SHOTS_SEC)):
        subprocess.run(
            [
                "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                "-t", f"{dur:.2f}", "-c:a", "pcm_s16le", str(target),
            ],
            capture_output=True, check=True,
        )

    concat_lines = [f"file '{lead_in.resolve()}'\n"]
    for i, item in enumerate(shots_meta):
        wav_path = WORK_DIR / f"{item['id']}.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(Path(item["audio"]).resolve()),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_path),
            ],
            capture_output=True, check=True,
        )
        concat_lines.append(f"file '{wav_path.resolve()}'\n")
        if i < len(shots_meta) - 1:
            concat_lines.append(f"file '{pause.resolve()}'\n")
    concat_lines.append(f"file '{lead_in.resolve()}'\n")

    concat_list = WORK_DIR / "wav_concat.txt"
    concat_list.write_text("".join(concat_lines), encoding="utf-8")

    master_m4a = WORK_DIR / "master_narration.m4a"
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(master_m4a),
        ],
        capture_output=True, check=True,
    )
    total_dur = ffprobe_duration(master_m4a)
    print(f"Master narration ready: {master_m4a} ({total_dur:.2f}s)", flush=True)
    return master_m4a, total_dur


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def find_cached_chromium() -> str | None:
    cache = Path.home() / ".cache" / "ms-playwright"
    if not cache.exists():
        return None
    for pat in (
        "chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell",
        "chromium-*/chrome-linux/chrome",
        "chromium-*/chrome-linux64/chrome",
    ):
        matches = sorted(cache.glob(pat), reverse=True)
        for m in matches:
            if m.is_file() and os.access(m, os.X_OK):
                return str(m)
    return None


def inject_demo_hud(page: Page) -> None:
    page.evaluate(
        """() => {
          if (document.getElementById('mp-demo-cursor')) return;
          const style = document.createElement('style');
          style.textContent = `
            #mp-demo-cursor {
              position: fixed;
              width: 22px;
              height: 22px;
              border-radius: 9999px;
              border: 3px solid #1a7444;
              background: rgba(26, 116, 68, 0.22);
              box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
              pointer-events: none;
              z-index: 2147483647;
              transform: translate(-50%, -50%);
              transition: left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms ease;
            }
            #mp-demo-cursor.clicking {
              transform: translate(-50%, -50%) scale(1.45);
              background: rgba(188, 137, 43, 0.38);
              border-color: #bc892b;
            }
            #mp-demo-chapter {
              position: fixed;
              left: 28px;
              bottom: 24px;
              z-index: 2147483646;
              padding: 10px 18px;
              border-radius: 12px;
              background: rgba(24, 32, 25, 0.92);
              color: #f6f3eb;
              border: 1px solid rgba(52, 168, 103, 0.55);
              font-family: "Plus Jakarta Sans", "Noto Sans Devanagari", Inter, system-ui, sans-serif;
              font-size: 14px;
              font-weight: 700;
              box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
              pointer-events: none;
            }
          `;
          document.head.appendChild(style);
          const cur = document.createElement('div');
          cur.id = 'mp-demo-cursor';
          cur.style.left = '960px';
          cur.style.top = '540px';
          document.body.appendChild(cur);
          const ch = document.createElement('div');
          ch.id = 'mp-demo-chapter';
          ch.textContent = 'MandiPulse · Adaptics 2026 Grand Finals';
          document.body.appendChild(ch);
        }"""
    )


def set_chapter(page: Page, text: str) -> None:
    page.evaluate(
        "(t) => { const el = document.getElementById('mp-demo-chapter'); if (el) el.textContent = t; }",
        text,
    )


def move_cursor_to(page: Page, locator: Any, pause_after: float = 0.6) -> None:
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] / 2
        cy = box["y"] + box["height"] / 2
        page.evaluate(
            "([x,y]) => { const c = document.getElementById('mp-demo-cursor'); if(c){c.style.left=x+'px'; c.style.top=y+'px';} }",
            [cx, cy],
        )
        time.sleep(0.45)
    if pause_after > 0:
        time.sleep(pause_after)


def move_and_click(page: Page, locator: Any, pause_after: float = 0.5) -> None:
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] / 2
        cy = box["y"] + box["height"] / 2
        page.evaluate(
            "([x,y]) => { const c = document.getElementById('mp-demo-cursor'); if(c){c.style.left=x+'px'; c.style.top=y+'px';} }",
            [cx, cy],
        )
        time.sleep(0.42)
        page.evaluate("() => { const c = document.getElementById('mp-demo-cursor'); if(c) c.classList.add('clicking'); }")
        locator.click()
        time.sleep(0.16)
        page.evaluate("() => { const c = document.getElementById('mp-demo-cursor'); if(c) c.classList.remove('clicking'); }")
    else:
        locator.click()
    if pause_after > 0:
        time.sleep(pause_after)


def smooth_scroll(page: Page, y: int) -> None:
    page.evaluate(f"window.scrollTo({{ top: {y}, behavior: 'smooth' }})")


def wait_until(target_monotonic: float) -> None:
    rem = target_monotonic - time.monotonic()
    if rem > 0.02:
        time.sleep(rem)


def record_walkthrough(shots_meta: list[dict[str, Any]], url: str) -> Path:
    raw_video_dir = WORK_DIR / "pw_video"
    if raw_video_dir.exists():
        shutil.rmtree(raw_video_dir)
    raw_video_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        cached_exe = find_cached_chromium()
        launch_kwargs: dict[str, Any] = {"headless": True}
        if cached_exe:
            print(f"Using cached Chromium binary: {cached_exe}", flush=True)
            launch_kwargs["executable_path"] = cached_exe
        browser = p.chromium.launch(**launch_kwargs)
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            device_scale_factor=1,
            record_video_dir=str(raw_video_dir),
            record_video_size={"width": 1920, "height": 1080},
        )
        page = context.new_page()
        page.set_default_timeout(12000)
        page.goto(url, wait_until="networkidle")
        time.sleep(0.8)
        inject_demo_hud(page)

        t_cursor = time.monotonic() + 0.60
        wait_until(t_cursor)

        # --- SHOT 1: 8 Crops & 6 Pan-India Hubs Hook ---
        s1 = shots_meta[0]
        set_chapter(page, s1["chapter"])
        t_end = t_cursor + s1["duration"]
        time.sleep(1.4)
        move_and_click(page, page.locator("button:has-text('Grapes')").first, 1.3)
        move_and_click(page, page.locator("button:has-text('Potato')").first, 1.1)
        move_and_click(page, page.locator("button:has-text('Tomato')").first, 1.2)
        # Showcase Pan-India hubs: Indore -> Anand -> Nashik
        page.locator("#origin-hub-select").select_option("indore")
        time.sleep(1.5)
        page.locator("#origin-hub-select").select_option("anand")
        time.sleep(1.5)
        page.locator("#origin-hub-select").select_option("nashik")
        time.sleep(1.0)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 2: Crate Photo Grader, Rupee Breakdown, 1-Tap Profit Boosters & WhatsApp/SMS ---
        s2 = shots_meta[1]
        set_chapter(page, s2["chapter"])
        t_end = t_cursor + s2["duration"]
        smooth_scroll(page, 260)
        move_and_click(page, page.locator("button:has-text('Half-Ripe')").first, 1.2)
        move_cursor_to(page, page.locator("section[aria-label='Where every rupee goes']").first, 1.8)
        smooth_scroll(page, 460)
        move_and_click(page, page.locator("button:has-text('Pre-Cooled Transit')").first, 2.0)
        smooth_scroll(page, 700)
        move_cursor_to(page, page.locator("a[href^='https://wa.me/']").first, 1.6)
        # Turn pre-cool back off for clean comparison in Shot 3
        smooth_scroll(page, 460)
        move_and_click(page, page.locator("button:has-text('Pre-Cooled Transit')").first, 0.4)
        smooth_scroll(page, 0)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 3: Kolar (Karnataka) + Okra (भिंडी) + 100% Native Hindi Compare Mandis ---
        s3 = shots_meta[2]
        set_chapter(page, s3["chapter"])
        t_end = t_cursor + s3["duration"]
        page.locator("#origin-hub-select").select_option("kolar")
        time.sleep(0.5)
        move_and_click(page, page.locator("button:has-text('Okra')").first, 0.6)
        move_and_click(page, page.get_by_role("button", name="हिंदी", exact=True), 0.8)
        move_and_click(page, page.locator("nav button").nth(1), 1.6)
        # Highlight Crop Transport & Spoilage Environment Guide (9C, 90-95% RH)
        move_cursor_to(page, page.locator("text=इस फसल के लिए सही ढुलाई").first, 2.2)
        # Toggle Pre-Cooling (9C) ON!
        move_and_click(page, page.locator("button:has-text('ठंडी गाड़ी से सफर')").first, 1.8)
        smooth_scroll(page, 460)
        time.sleep(2.4)
        smooth_scroll(page, 820)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 4: 100% Native Hindi Shared Farmer Group Trucks + Chilling-Safe Cold Storage ---
        s4 = shots_meta[3]
        set_chapter(page, s4["chapter"])
        t_end = t_cursor + s4["duration"]
        smooth_scroll(page, 0)
        move_and_click(page, page.locator("nav button").nth(2), 1.4)
        move_and_click(page, page.locator("button:has-text('साझा ट्रक में जुड़ें')").first, 2.2)
        close_btn = page.locator("div[role='dialog'] button").first
        if close_btn.is_visible():
            move_and_click(page, close_btn, 0.6)
        smooth_scroll(page, 540)
        time.sleep(1.5)
        move_cursor_to(page, page.locator("text=अत्यधिक ठंड से फसल खराब").first, 2.4)
        move_cursor_to(page, page.locator("text=तुरंत बैंक लोन पात्रता").first, 2.2)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 5: Farmer Passbook + Completed Adaption Labs (+52.9% AutoScientist / +30% Adaptive Data) ---
        s5 = shots_meta[4]
        set_chapter(page, s5["chapter"])
        t_end = t_cursor + s5["duration"]
        smooth_scroll(page, 0)
        move_and_click(page, page.get_by_role("button", name="EN", exact=True), 0.5)
        move_and_click(page, page.locator("nav button").nth(3), 1.4)
        smooth_scroll(page, 280)
        move_and_click(page, page.locator("button:has-text('Save Sale Patti')").first, 1.4)
        smooth_scroll(page, 760)
        move_and_click(
            page,
            page.locator("button:has-text('For FPO Managers & Technical Reviewers')").first,
            1.6,
        )
        smooth_scroll(page, 1200)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 6: Multilingual Floating ElevenLabs Kisan Helper & Night Mandi Dark Mode ---
        s6 = shots_meta[5]
        set_chapter(page, s6["chapter"])
        t_end = t_cursor + s6["duration"]
        smooth_scroll(page, 0)
        move_and_click(page, page.locator("nav button").nth(0), 0.9)
        move_and_click(page, page.get_by_role("button", name="मराठी", exact=True), 1.6)
        move_and_click(page, page.get_by_role("button", name="हिंदी", exact=True), 1.6)
        move_and_click(page, page.get_by_role("button", name="EN", exact=True), 0.9)
        move_and_click(page, page.locator("button:has-text('Night Mandi')").first, 1.8)
        page.evaluate(
            "() => { const c = document.getElementById('mp-demo-cursor'); if(c){c.style.left='1750px'; c.style.top='990px';} }"
        )
        wait_until(t_end + 0.65)

        video_path = Path(page.video.path()) if page.video else None
        context.close()
        browser.close()

    if not video_path or not video_path.exists():
        raise RuntimeError("Playwright failed to produce recorded video")
    print(f"Raw Playwright video recorded: {video_path}", flush=True)
    return video_path


def mux_final_mp4(raw_video: Path, master_audio: Path, audio_dur: float) -> None:
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(raw_video), "-i", str(master_audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-pix_fmt", "yuv420p", "-r", "30",
            "-vf", f"fade=t=in:st=0:d=0.4,fade=t=out:st={max(1.0, audio_dur - 0.6):.2f}:d=0.6",
            "-c:a", "aac", "-b:a", "192k",
            "-movflags", "+faststart", "-shortest", str(FINAL_MP4),
        ],
        capture_output=True, check=True,
    )
    final_dur = ffprobe_duration(FINAL_MP4)
    size_mb = FINAL_MP4.stat().st_size / (1024 * 1024)
    print(f"FINAL_MP4: {FINAL_MP4} ({final_dur:.2f}s, {size_mb:.2f} MB)", flush=True)

    for label, frac in [("shot1", 0.08), ("shot3", 0.44), ("shot4", 0.64), ("shot6", 0.94)]:
        ts = max(0.5, final_dur * frac)
        subprocess.run(
            [
                "ffmpeg", "-y", "-ss", f"{ts:.2f}", "-i", str(FINAL_MP4),
                "-frames:v", "1", str(WORK_DIR / f"qa_final_{label}.png"),
            ],
            capture_output=True, check=True,
        )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force-tts", action="store_true")
    args = parser.parse_args()

    shots_meta = asyncio.run(generate_narration_clips(force_tts=args.force_tts))
    master_audio, audio_dur = build_master_audio(shots_meta)

    port = find_free_port()
    server = subprocess.Popen(
        ["npx", "vite", "preview", "--host", "127.0.0.1", "--port", str(port), "--strictPort"],
        cwd=str(APP_DIR), stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    try:
        for _ in range(40):
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                    break
            except OSError:
                time.sleep(0.25)
        time.sleep(0.5)
        raw_video = record_walkthrough(shots_meta, f"http://127.0.0.1:{port}/")
        mux_final_mp4(raw_video, master_audio, audio_dur)
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    main()
