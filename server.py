#!/usr/bin/env python3
"""Craftly local/production-compatible static server and image generation proxy."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json, os, time

PORT = int(os.environ.get("PORT", "4173"))
MODEL = os.environ.get("OPENAI_IMAGE_MODEL", "gpt-image-2")
MAX_BODY = 16_384
RATE_WINDOW = 60
RATE_LIMIT = 6
requests_by_ip = {}


class CraftlyHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/generate-elements":
            self.send_error(404)
            return
        self.generate_elements()

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def generate_elements(self):
        key = os.environ.get("OPENAI_API_KEY")
        if not key:
            self.send_json(503, {"error": "Image generation is not configured on this server."})
            return
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_BODY:
            self.send_json(413, {"error": "Invalid request size."})
            return
        now = time.time()
        ip = self.client_address[0]
        recent = [t for t in requests_by_ip.get(ip, []) if now - t < RATE_WINDOW]
        if len(recent) >= RATE_LIMIT:
            self.send_json(429, {"error": "Generation limit reached. Try again in a minute."})
            return
        recent.append(now)
        requests_by_ip[ip] = recent
        try:
            data = json.loads(self.rfile.read(length))
            prompt = " ".join(str(data.get("prompt", "")).split())
        except (ValueError, UnicodeDecodeError):
            self.send_json(400, {"error": "Invalid JSON request."})
            return
        if len(prompt) < 3 or len(prompt) > 600:
            self.send_json(400, {"error": "Describe the element in 3–600 characters."})
            return
        generation_prompt = (
            "Create a professional 2 by 2 sprite sheet containing exactly four distinct but "
            "closely related standalone design elements based on: " + prompt + ". "
            "Use one consistent art direction, lighting, line weight, palette and camera angle. "
            "Center one complete object in each quadrant with generous empty margin. Do not let "
            "objects cross quadrant boundaries. No text, labels, borders, dividers, watermarks, "
            "background scenery, shadows crossing cells, or cropped objects. Use a transparent background."
        )
        payload = json.dumps({
            "model": MODEL,
            "prompt": generation_prompt,
            "size": "1024x1024",
            "quality": "medium",
            "background": "transparent",
            "output_format": "png"
        }).encode("utf-8")
        request = Request(
            "https://api.openai.com/v1/images/generations",
            data=payload,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urlopen(request, timeout=120) as response:
                result = json.loads(response.read())
            image = result.get("data", [{}])[0].get("b64_json")
            if not image:
                raise ValueError("Provider returned no image data")
            self.send_json(200, {"sheet": "data:image/png;base64," + image, "model": MODEL})
        except HTTPError as error:
            try:
                detail = json.loads(error.read()).get("error", {}).get("message")
            except Exception:
                detail = None
            self.send_json(502, {"error": detail or "The image provider rejected the request."})
        except Exception:
            self.send_json(502, {"error": "Image generation failed. Please try again."})


if __name__ == "__main__":
    print(f"Craftly running at http://localhost:{PORT}")
    ThreadingHTTPServer(("", PORT), CraftlyHandler).serve_forever()
