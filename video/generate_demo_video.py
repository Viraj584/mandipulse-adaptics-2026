#!/usr/bin/env python3
"""Studio-quality 1920x1080 automated demo video generator for MandiPulse (Adaptics 2026 Finals).

1. Generates 6 crisp voiceover narration clips:
   - When ELEVENLABS_API_KEY (env or .env) is set: studio MP3s via the ElevenLabs REST API
     (POST /v1/text-to-speech/{voice_id}, model_id='eleven_multilingual_v2'), auto-resolving
     the Indian male voice 'Aman' via GET /v1/voices or ELEVENLABS_VOICE_ID.
   - Otherwise: Microsoft Neural Indian-English en-IN-PrabhatNeural via edge-tts.
2. Measures exact clip durations via ffprobe and stitches a loudness-normalized master track.
3. Launches the local Vite production preview server and records a smooth 1920x1080 Chromium
   walkthrough with animated cursor glide, click ripple highlights, and SW-146 chapter titles
   synchronized to every narration beat.
4. Muxes H.264 1080p video + AAC audio with faststart into video/MandiPulse_Grand_Finals_Demo_1080p.mp4
   and exports 4 keyframe PNGs for visual QA.

CLI:
  --force-tts   Regenerate all narration clips even if cached MP3s exist (use when switching
                TTS provider, e.g. edge-tts -> ElevenLabs).
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import requests
from playwright.sync_api import Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent
APP_DIR = ROOT / "app"
VIDEO_DIR = ROOT / "video"
WORK_DIR = VIDEO_DIR / "_build"
FINAL_MP4 = VIDEO_DIR / "MandiPulse_Grand_Finals_Demo_1080p.mp4"

ENV_FILE = ROOT / ".env"

# --- ElevenLabs TTS configuration ---
ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1"
ELEVENLABS_TTS_MODEL = "eleven_multilingual_v2"
ELEVENLABS_VOICE_NAME = "Aman"  # Indian male studio voice; auto-resolved via GET /v1/voices
# Free fallback neural voice when ELEVENLABS_API_KEY is absent
FALLBACK_VOICE_NAME = "en-IN-PrabhatNeural"
VOICE_RATE = "+12%"
PAUSE_BETWEEN_SHOTS_SEC = 0.45

SHOTS: list[dict[str, str]] = [
    {
        "id": "shot1",
        "chapter": "01 · The ₹1.52 Lakh Crore Problem — Rupees After Physics",
        "narration": (
            "India loses 1.52 lakh crore rupees every year to post-harvest wastage. "
            "Today, a Nashik farmer checking static mandi portals sees Vashi paying 33 rupees per kilo, "
            "hires a 4,200 rupee open tempo in 36 degree heat, and loses 34 percent of his crop to highway spoilage. "
            "Meet MandiPulse — the adaptive harvest assistant that calculates real net rupees in pocket after heat physics and freight, in under 60 seconds."
        ),
    },
    {
        "id": "shot2",
        "chapter": "02 · Zero-Literacy Marathi Voice, Crate Photo Grader & WhatsApp/SMS Share",
        "narration": (
            "MandiPulse needs zero farm hardware on Day 1. "
            "A farmer taps Marathi or Hindi, speaks their lot in crates or quintals, or snaps a crate photo for instant browser-based ripeness grading. "
            "A transparent Where Every Rupee Goes breakdown shows exactly where each rupee goes, one-tap plus-rupees Profit Booster toggles improve the lot, "
            "and the recommendation can be shared by WhatsApp or SMS deep-link — even on weak rural 2G networks."
        ),
    },
    {
        "id": "shot3",
        "chapter": "03 · Live Q10 Heat-Spoilage Clock & 48h Weather-Shock Simulator",
        "narration": (
            "Next, MandiPulse plugs live Open-Meteo weather straight into an Arrhenius Q10 spoilage clock. "
            "Compare the red 36 degree open truck curve against green 12 degree pre-cooled transit: "
            "12 hours in open heat destroys 34 percent of Nashik tomatoes, while pre-cooling slashes loss to just 7.6 percent, preserving over 5,200 rupees per lot. "
            "Toggle a 48-hour rain shock, and MandiPulse instantly recalculates whether holding in cold storage beats selling today."
        ),
    },
    {
        "id": "shot4",
        "chapter": "04 · FPO Shared Trucks (-62% Freight) & Chilling-Safe Cold Storage",
        "narration": (
            "Two blue-ocean features no competitor offers: first, Uber for farm freight. "
            "Smallholders join live neighborhood FPO shared trucks, slashing transport cost by 62 percent with an instant Gate OTP slip. "
            "Second, most Indian cold rooms are 2 degree potato chillers that ruin tomatoes, bananas, and mangoes. "
            "MandiPulse automatically blocks chilling-unsafe chambers and estimates 70 percent LTV WDRA e-NWR bank credit at 7 percent interest so farmers never distress-sell."
        ),
    },
    {
        "id": "shot5",
        "chapter": "05 · Farmer Sales Passbook & Live Adaption Labs AutoScientist Loop",
        "narration": (
            "After selling, farmers record their real mandi patti in a clean digital passbook showing season earnings and forecast accuracy. "
            "Behind the scenes, FPO managers and technical reviewers can inspect our live Adaption Labs closed-loop pipeline — "
            "combining a 50,000-row physics-verified dataset, 8-language expansion, and a live AutoScientist LoRA run on Qwen 3.5 4B owned 100 percent by partner FPOs."
        ),
    },
    {
        "id": "shot6",
        "chapter": "06 · Multilingual ElevenLabs Kisan Helper & Night Mandi Mode",
        "narration": (
            "And wherever a farmer is in the app, our floating ElevenLabs Kisan Helper switches live across English, Hindi, and Marathi "
            "to guide and navigate them naturally by voice — in Field Daylight or Night Mandi dark mode. "
            "MandiPulse: real rupees after physics, built for India's 86 percent smallholders."
        ),
    },
]


def ffprobe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def load_env_file() -> None:
    """Load KEY=VALUE from ROOT/.env into os.environ without clobbering existing vars.

    Dependency-free (no python-dotenv) so the ElevenLabs path works with just `requests`.
    Existing environment variables always win over .env values.
    """
    if not ENV_FILE.exists():
        return
    try:
        for raw in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value
    except OSError:
        pass


def resolve_elevenlabs_voice(api_key: str) -> str:
    """Resolve the Indian male 'Aman' voice id.

    Honors ELEVENLABS_VOICE_ID if set, otherwise queries GET /v1/voices and picks
    a voice named 'Aman' (exact match first, then substring match, then first available).
    """
    explicit = os.environ.get("ELEVENLABS_VOICE_ID", "").strip()
    if explicit:
        return explicit
    try:
        res = requests.get(
            f"{ELEVENLABS_API_BASE}/voices",
            headers={"xi-api-key": api_key, "Accept": "application/json"},
            timeout=20,
        )
        res.raise_for_status()
        voices = res.json().get("voices", [])
        for voice in voices:
            if (voice.get("name") or "").strip().lower() == ELEVENLABS_VOICE_NAME.lower():
                return str(voice["voice_id"])
        for voice in voices:
            if ELEVENLABS_VOICE_NAME.lower() in (voice.get("name") or "").lower():
                return str(voice["voice_id"])
        if voices:
            return str(voices[0]["voice_id"])
    except Exception as exc:  # network/auth failure — surface a clear warning
        print(f"[warn] Could not auto-resolve ElevenLabs voice '{ELEVENLABS_VOICE_NAME}': {exc}")
    raise RuntimeError(
        "Unable to resolve an ElevenLabs voice id; set ELEVENLABS_VOICE_ID or verify ELEVENLABS_API_KEY"
    )


def generate_elevenlabs_mp3(text: str, mp3_path: Path, voice_id: str, api_key: str) -> None:
    """Generate one studio voiceover MP3 via the ElevenLabs text-to-speech REST API."""
    res = requests.post(
        f"{ELEVENLABS_API_BASE}/text-to-speech/{voice_id}",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        json={
            "text": text,
            "model_id": ELEVENLABS_TTS_MODEL,
            "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
        },
        timeout=60,
    )
    res.raise_for_status()
    mp3_path.write_bytes(res.content)


def move_cursor_to(page: Page, locator: Any, pause_after: float = 0.5) -> None:
    """Glide the demo cursor onto an element to highlight it (no click)."""
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] / 2
        cy = box["y"] + box["height"] / 2
        page.evaluate(
            """([x, y]) => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = x + 'px'; cur.style.top = y + 'px'; }
            }""",
            [cx, cy],
        )
    if pause_after > 0:
        time.sleep(pause_after)


def generate_narration_clips(force_tts: bool = False) -> list[dict[str, Any]]:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    load_env_file()
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    use_elevenlabs = bool(api_key)
    voice_id: str | None = None
    if use_elevenlabs:
        voice_id = resolve_elevenlabs_voice(api_key)
        print(f"ElevenLabs TTS enabled (voice_id={voice_id}, model={ELEVENLABS_TTS_MODEL})")
    else:
        print("ELEVENLABS_API_KEY not set — falling back to edge-tts en-IN-PrabhatNeural")

    metadata: list[dict[str, Any]] = []

    for shot in SHOTS:
        mp3_path = WORK_DIR / f"{shot['id']}.mp3"
        if mp3_path.exists() and not force_tts:
            dur = ffprobe_duration(mp3_path)
            metadata.append({**shot, "audio": str(mp3_path), "duration": dur})
            print(f"Audio cached: {shot['id']}.mp3 ({dur:.2f}s)")
            continue

        if use_elevenlabs:
            assert voice_id is not None
            generate_elevenlabs_mp3(shot["narration"], mp3_path, voice_id, api_key)
        else:
            # Lazy import: edge-tts is only required for the free fallback path.
            import edge_tts  # type: ignore

            asyncio.run(
                edge_tts.Communicate(shot["narration"], FALLBACK_VOICE_NAME, rate=VOICE_RATE).save(
                    str(mp3_path)
                )
            )
        dur = ffprobe_duration(mp3_path)
        metadata.append({**shot, "audio": str(mp3_path), "duration": dur})
        print(f"Audio ready: {shot['id']}.mp3 ({dur:.2f}s)")

    return metadata


def build_master_audio(shots_meta: list[dict[str, Any]]) -> tuple[Path, float]:
    """Normalize every shot MP3 to uniform 48kHz mono WAV, concat with clean silence, and encode AAC."""
    lead_in = WORK_DIR / "lead_in.wav"
    pause = WORK_DIR / "pause.wav"
    for target, dur in ((lead_in, 0.60), (pause, PAUSE_BETWEEN_SHOTS_SEC)):
        subprocess.run(
            [
                "ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                "-t", f"{dur:.2f}", "-c:a", "pcm_s16le", str(target),
            ],
            capture_output=True,
            check=True,
        )

    concat_lines = [f"file '{lead_in.resolve()}'\n"]
    for i, item in enumerate(shots_meta):
        wav_path = WORK_DIR / f"{item['id']}.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-i", str(Path(item["audio"]).resolve()),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_path),
            ],
            capture_output=True,
            check=True,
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
        capture_output=True,
        check=True,
    )
    total_dur = ffprobe_duration(master_m4a)
    print(f"Master narration ready: {master_m4a} ({total_dur:.2f}s)", flush=True)
    return master_m4a, total_dur


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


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
              font-family: "Plus Jakarta Sans", Inter, system-ui, sans-serif;
              font-size: 14px;
              font-weight: 700;
              letter-spacing: -0.01em;
              box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
              pointer-events: none;
              transition: opacity 220ms ease;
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
          ch.textContent = 'MandiPulse · Adaptics 2026 Grand Finals Demo';
          document.body.appendChild(ch);
        }"""
    )


def set_chapter(page: Page, text: str) -> None:
    page.evaluate(
        """(t) => {
          const el = document.getElementById('mp-demo-chapter');
          if (el) el.textContent = t;
        }""",
        text,
    )


def move_and_click(page: Page, locator: Any, pause_after: float = 0.5) -> None:
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] / 2
        cy = box["y"] + box["height"] / 2
        page.evaluate(
            """([x, y]) => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = x + 'px'; cur.style.top = y + 'px'; }
            }""",
            [cx, cy],
        )
        time.sleep(0.45)
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) cur.classList.add('clicking');
            }"""
        )
        locator.click()
        time.sleep(0.18)
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) cur.classList.remove('clicking');
            }"""
        )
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


def find_cached_chromium() -> str | None:
    cache = Path.home() / ".cache" / "ms-playwright"
    if not cache.exists():
        return None
    for pattern in (
        "chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell",
        "chromium-*/chrome-linux/chrome",
        "chromium-*/chrome-linux64/chrome",
    ):
        matches = sorted(cache.glob(pattern), reverse=True)
        for m in matches:
            if m.is_file() and os.access(m, os.X_OK):
                return str(m)
    return None


def record_walkthrough(shots_meta: list[dict[str, Any]], url: str) -> Path:
    raw_video_dir = WORK_DIR / "pw_video"
    if raw_video_dir.exists():
        shutil.rmtree(raw_video_dir)
    raw_video_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        cached_exe = find_cached_chromium()
        launch_kwargs: dict[str, Any] = {"headless": True}
        if cached_exe:
            print(f"Using cached Chromium binary: {cached_exe}")
            launch_kwargs["executable_path"] = cached_exe
        browser = p.chromium.launch(**launch_kwargs)
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            device_scale_factor=1,
            record_video_dir=str(raw_video_dir),
            record_video_size={"width": 1920, "height": 1080},
        )
        page = context.new_page()
        page.goto(url, wait_until="networkidle")
        time.sleep(0.8)
        inject_demo_hud(page)

        t_cursor = time.monotonic() + 0.60  # matches 0.60s audio lead-in
        wait_until(t_cursor)

        # --- SHOT 1: Hook on Farmer Home ---
        s1 = shots_meta[0]
        set_chapter(page, s1["chapter"])
        t_end = t_cursor + s1["duration"]
        time.sleep(2.0)
        # Sweep cursor over Net in Pocket & Heat Loss cards
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = '1360px'; cur.style.top = '340px'; }
            }"""
        )
        time.sleep(2.5)
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = '1260px'; cur.style.top = '480px'; }
            }"""
        )
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 2: Refined Farmer Home — Marathi/English, crate photo grade,
        #             +Rs Profit Booster toggle, Rupee Breakdown, WhatsApp/SMS share ---
        # NOTE: These locators target the refined Farmer Home (W1 i18n + W2 FarmerHomeTab).
        # Keep them in sync with the accessible names once those are implemented;
        # voice presets (नाशिक ५० क्रेट) and the Copy 2G SMS button are deleted.
        s2 = shots_meta[1]
        set_chapter(page, s2["chapter"])
        t_end = t_cursor + s2["duration"]
        # 1. Switch UI to Marathi (vernacular intake + floating Kisan Helper)
        move_and_click(page, page.get_by_role("button", name="मराठी", exact=True), 1.4)
        # 2. Crate photo ripeness grade — tap Half-Ripe reference tile
        smooth_scroll(page, 260)
        time.sleep(0.5)
        move_and_click(page, page.locator("button:has-text('Half-Ripe')").first, 1.2)
        # 3. Switch back to English so Rupee Breakdown, Profit Boosters & WhatsApp/SMS shine
        smooth_scroll(page, 0)
        move_and_click(page, page.get_by_role("button", name="EN", exact=True), 0.7)
        smooth_scroll(page, 420)
        time.sleep(0.6)
        # 4. Highlight transparent "Where every rupee goes" breakdown
        move_cursor_to(
            page,
            page.locator("section[aria-label='Where every rupee goes']").first,
            1.4,
        )
        # 5. Click 1-tap +Rs Profit Booster toggle right on Home (Pre-Cooling 12C)
        move_and_click(page, page.locator("button:has-text('Pre-Cooled Transit')").first, 1.8)
        # 6. Highlight real 1-tap WhatsApp & SMS share links
        smooth_scroll(page, 680)
        time.sleep(0.4)
        move_cursor_to(
            page,
            page.locator("a[href^='https://wa.me/']").first,
            1.2,
        )
        # Reset Pre-Cooling OFF so Shot 3 toggles it ON live on the Q10 curve
        smooth_scroll(page, 420)
        move_and_click(page, page.locator("button:has-text('Pre-Cooled Transit')").first, 0.5)
        smooth_scroll(page, 0)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 3: Compare Mandis + Q10 curve + Pre-Cooling + Rain Shock ---
        s3 = shots_meta[2]
        set_chapter(page, s3["chapter"])
        t_end = t_cursor + s3["duration"]
        move_and_click(page, page.locator("nav button:has-text('Compare Mandis')").first, 1.4)
        # Pause so viewers clearly see 34% vs 7.6% curve
        time.sleep(2.5)
        move_and_click(page, page.locator("button:has-text('Pre-Cooled Transit')").first, 1.8)
        smooth_scroll(page, 380)
        time.sleep(2.4)
        smooth_scroll(page, 0)
        time.sleep(0.6)
        move_and_click(page, page.locator("button:has-text('Rain / Supply Shock')").first, 1.5)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 4: Shared FPO Trucks (-62% freight + OTP) + Chilling-Safe Cold Storage ---
        s4 = shots_meta[3]
        set_chapter(page, s4["chapter"])
        t_end = t_cursor + s4["duration"]
        move_and_click(page, page.locator("nav button:has-text('Pool & Cold Store')").first, 1.2)
        move_and_click(page, page.locator("button:has-text('Join Shared Truck')").first, 2.2)
        # Close OTP modal cleanly
        close_btn = page.locator("div[role='dialog'] button").first
        if close_btn.is_visible():
            move_and_click(page, close_btn, 0.7)
        # Scroll to Chilling-Safe Cold Storage cards (red 2C block + green WDRA e-NWR)
        smooth_scroll(page, 560)
        time.sleep(1.5)
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = '660px'; cur.style.top = '480px'; }
            }"""
        )
        time.sleep(2.5)
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = '1320px'; cur.style.top = '540px'; }
            }"""
        )
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 5: Farmer Passbook + Live Adaption Labs Technical Drawer ---
        s5 = shots_meta[4]
        set_chapter(page, s5["chapter"])
        t_end = t_cursor + s5["duration"]
        smooth_scroll(page, 0)
        move_and_click(page, page.locator("nav button:has-text('My Sales & Patti')").first, 1.5)
        smooth_scroll(page, 280)
        time.sleep(1.2)
        move_and_click(page, page.locator("button:has-text('Save Sale Patti')").first, 1.4)
        smooth_scroll(page, 760)
        time.sleep(0.6)
        move_and_click(
            page,
            page.locator("button:has-text('For FPO Managers & Technical Reviewers')").first,
            1.4,
        )
        smooth_scroll(page, 1180)
        wait_until(t_end)
        t_cursor = t_end + PAUSE_BETWEEN_SHOTS_SEC
        wait_until(t_cursor)

        # --- SHOT 6: Multilingual Floating Kisan Helper + Night Mandi Finale ---
        s6 = shots_meta[5]
        set_chapter(page, s6["chapter"])
        t_end = t_cursor + s6["duration"]
        smooth_scroll(page, 0)
        move_and_click(page, page.locator("nav button:has-text('My Harvest')").first, 1.0)
        move_and_click(page, page.get_by_role("button", name="हिंदी", exact=True), 1.6)
        move_and_click(page, page.get_by_role("button", name="मराठी", exact=True), 1.6)
        move_and_click(page, page.get_by_role("button", name="EN", exact=True), 1.0)
        # Toggle Night Mandi Dark Mode
        move_and_click(page, page.locator("button:has-text('Night Mandi')").first, 2.0)
        # Move cursor down toward floating ElevenLabs Kisan Helper bubble
        page.evaluate(
            """() => {
              const cur = document.getElementById('mp-demo-cursor');
              if (cur) { cur.style.left = '1750px'; cur.style.top = '990px'; }
            }"""
        )
        wait_until(t_end + 0.65)

        video_path = Path(page.video.path()) if page.video else None
        context.close()
        browser.close()

    if not video_path or not video_path.exists():
        raise RuntimeError("Playwright failed to produce a recorded video file")
    print(f"Raw Playwright video recorded: {video_path}")
    return video_path


def mux_final_mp4(raw_video: Path, master_audio: Path, audio_dur: float) -> None:
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_video),
            "-i",
            str(master_audio),
            "-map",
            "0:v:0",
            "-map",
            "1:a:0",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-r",
            "30",
            "-vf",
            f"fade=t=in:st=0:d=0.4,fade=t=out:st={max(1.0, audio_dur - 0.6):.2f}:d=0.6",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            "-shortest",
            str(FINAL_MP4),
        ],
        capture_output=True,
        check=True,
    )
    final_dur = ffprobe_duration(FINAL_MP4)
    size_mb = FINAL_MP4.stat().st_size / (1024 * 1024)
    print(f"FINAL_MP4: {FINAL_MP4} ({final_dur:.2f}s, {size_mb:.2f} MB)")

    # Extract 4 keyframe thumbnails for visual QA
    for label, frac in [("shot1", 0.06), ("shot3", 0.42), ("shot4", 0.64), ("shot5", 0.82)]:
        ts = max(0.5, final_dur * frac)
        thumb = WORK_DIR / f"qa_{label}.png"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                f"{ts:.2f}",
                "-i",
                str(FINAL_MP4),
                "-frames:v",
                "1",
                str(thumb),
            ],
            capture_output=True,
            check=True,
        )


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate MandiPulse 1080p demo video")
    parser.add_argument(
        "--force-tts",
        action="store_true",
        help="Regenerate all narration voiceover clips even if cached MP3s exist. "
        "Use this when switching TTS provider (e.g. edge-tts -> ElevenLabs) so stale "
        "clips are replaced cleanly.",
    )
    args = parser.parse_args()

    shots_meta = generate_narration_clips(force_tts=args.force_tts)
    master_audio, audio_dur = build_master_audio(shots_meta)

    port = find_free_port()
    server = subprocess.Popen(
        ["npx", "vite", "preview", "--host", "127.0.0.1", "--port", str(port), "--strictPort"],
        cwd=str(APP_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    try:
        url = f"http://127.0.0.1:{port}/"
        # Wait for vite preview server to open port
        for _ in range(40):
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=0.5):
                    break
            except OSError:
                time.sleep(0.25)
        time.sleep(0.6)
        raw_video = record_walkthrough(shots_meta, url)
        mux_final_mp4(raw_video, master_audio, audio_dur)
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    main()
