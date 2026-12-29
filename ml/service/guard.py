"""Single-worker limits for the demo. Secrets never appear in request URLs."""
import os
import secrets
import time
from collections import OrderedDict
from contextvars import ContextVar
from fastapi import HTTPException
from fastapi.responses import JSONResponse

owner = ContextVar("owner", default="")
origins = [o.strip() for o in os.getenv("AERIS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]
buckets = OrderedDict()
MAX_BODY = 32768


def admitted(peer, now):
    tokens, last = buckets.pop(peer, (120, now))
    tokens = min(120, tokens + (now - last) * 2)
    buckets[peer] = (tokens - 1 if tokens >= 1 else tokens, now)
    if len(buckets) > 4096:
        buckets.popitem(last=False)
    return tokens >= 1


async def protect(request, call_next):
    def reject(code, detail):
        return JSONResponse({"detail":detail}, status_code=code)
    if request.headers.get("origin") not in [None, *origins]:
        return reject(403, "Origin denied")
    if request.url.path.startswith("/v2/"):
        if not admitted(request.client.host if request.client else "local", time.monotonic()):
            return reject(429, "Too many requests. Retry later.")
        if request.method == "POST":
            length = request.headers.get("content-length","")
            if not length.isascii() or not length.isdigit() or len(length)>6 or int(length)>MAX_BODY:
                return reject(413, "Send a bounded JSON request")
            if request.headers.get("content-type","").split(";")[0].strip().lower() != "application/json":
                return reject(415, "JSON required")
            # A server may accept a different body length than advertised.
            received = 0
            chunks = []
            async for chunk in request.stream():
                received += len(chunk)
                if received > MAX_BODY:
                    return reject(413, "Request too large")
                chunks.append(chunk)
            if received != int(length):
                return reject(400, "Request size mismatch")
            request._body = b"".join(chunks)
        owner.set(request.headers.get("authorization",""))
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


def authorize(token):
    if not secrets.compare_digest(owner.get().encode(), ("Bearer " + token).encode()):
        raise HTTPException(403, "Room access denied")
