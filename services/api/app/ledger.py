"""Append-only hash-chain over registry events (SHA-256).

Tamper-evidence for credit issuance/retirement. Pure functions here so the
security-critical hashing is unit-testable without a DB. `canonical(record)`
must be byte-identical at append time and verify time — same key order, same
separators — or the chain will appear broken.
"""

from __future__ import annotations

import hashlib
import json


def canonical(record: dict) -> str:
    return json.dumps(record, sort_keys=True, separators=(",", ":"), default=str)


def event_hash(prev_hash: str | None, record: dict) -> str:
    return hashlib.sha256(((prev_hash or "") + canonical(record)).encode()).hexdigest()


def record(entity_type: str, entity_id, action: str, payload: dict) -> dict:
    """The hashed shape — keep stable; changing it invalidates the whole chain."""
    return {"entity_type": entity_type, "entity_id": str(entity_id), "action": action,
            "payload": payload}


def verify_chain(events: list[dict]) -> dict:
    """events ordered by seq asc; each has entity_type, entity_id, action, payload
    (dict), hash, prev_hash, seq. Recomputes every link."""
    prev = None
    for e in events:
        rec = record(e["entity_type"], e["entity_id"], e["action"], e["payload"])
        if e["hash"] != event_hash(prev, rec) or (e["prev_hash"] or None) != prev:
            return {"intact": False, "events": len(events), "broken_at": e.get("seq"), "head": prev}
        prev = e["hash"]
    return {"intact": True, "events": len(events), "broken_at": None, "head": prev}


def demo() -> None:
    chain, prev = [], None
    for i, p in enumerate([{"a": 1}, {"b": 2.5}, {"c": "x"}]):
        rec = record("credit", f"id{i}", "issue", p)
        h = event_hash(prev, rec)
        chain.append({**rec, "hash": h, "prev_hash": prev, "seq": i})
        prev = h
    assert verify_chain(chain)["intact"], "fresh chain must verify"

    tampered = [dict(e) for e in chain]
    tampered[1] = {**tampered[1], "payload": {"b": 999}}
    r = verify_chain(tampered)
    assert not r["intact"] and r["broken_at"] == 1, r

    relinked = [dict(e) for e in chain]
    relinked[2] = {**relinked[2], "prev_hash": "deadbeef"}
    assert not verify_chain(relinked)["intact"], "broken prev_hash must fail"
    print("ledger.demo OK — issue+verify+tamper-detect")


if __name__ == "__main__":
    demo()
