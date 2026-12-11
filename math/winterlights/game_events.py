"""WINTERLIGHTS book events.

Row indices follow the SDK convention used by `reveal` and `winInfo`: when padding is
enabled, row 0 is the padding symbol above the visible window, so visible rows are 1..4.
Amounts are integer cents of the base bet (x100), like every SDK win event.
"""

from src.events.events import reveal_event

WILDS_LANDED = "wildsLanded"
WILD_MOVE = "wildMove"
FROST_MARKS = "frostMarks"
ETERNAL_WILDS = "eternalWilds"
CURRENT_RESPIN = "currentRespin"
CURRENT_END = "currentEnd"
FEATURE_TRIGGER = "featureTrigger"
FEATURE_WILDS = "featureWilds"
FEATURE_END = "featureEnd"
SCATTER_CHECK = "scatterCheck"
MYSTERY_TRIGGER = "mysteryTrigger"
MYSTERY_REVEAL = "mysteryReveal"
BONUS_ENTER = "bonusEnter"
BONUS_RETRIGGER = "bonusRetrigger"
STAR_GUARANTEE = "starGuarantee"


def _row(gamestate, row):
    return row + 1 if gamestate.config.include_padding else row


def _pos(gamestate, reel, row):
    return {"reel": reel, "row": _row(gamestate, row)}


def _add(gamestate, event: dict):
    event = {"index": len(gamestate.book.events), **event}
    gamestate.book.add_event(event)


def reveal(gamestate):
    """SDK reveal event (board includes all overlaid Wilds, Frost Marks and Eternal reels)."""
    reveal_event(gamestate)


def wilds_landed_event(gamestate, wilds: list):
    """New Winter Wilds that landed on this reveal and the role the math assigned them."""
    _add(
        gamestate,
        {
            "type": WILDS_LANDED,
            "wilds": [
                {**_pos(gamestate, w["reel"], w["row"]), "kind": w["kind"], "mult": w["mult"]} for w in wilds
            ],
        },
    )


def wild_move_event(gamestate, moves: list):
    """Midnight Current step. `to` is null when the Wild leaves the grid; `mergedWith` /
    `absorbedBy` describe interactions with another Wild / an Eternal reel."""
    out = []
    for m in moves:
        entry = {
            "kind": m["kind"],
            "mult": m["mult"],
            "from": _pos(gamestate, *m["from"]),
            "to": None if m["to"] is None else _pos(gamestate, *m["to"]),
        }
        if m.get("mergedWith") is not None:
            entry["mergedWith"] = _pos(gamestate, *m["mergedWith"])
            entry["resultMult"] = m["resultMult"]
        if m.get("absorbedBy") is not None:
            entry["absorbedBy"] = m["absorbedBy"]  # reel index of the Eternal Wild
            entry["resultMult"] = m["resultMult"]
        out.append(entry)
    _add(gamestate, {"type": WILD_MOVE, "moves": out})


def frost_marks_event(gamestate, added: list, expired: list, active: list):
    _add(
        gamestate,
        {
            "type": FROST_MARKS,
            "added": [{**_pos(gamestate, f["reel"], f["row"]), "ttl": f["ttl"]} for f in added],
            "expired": [_pos(gamestate, f["reel"], f["row"]) for f in expired],
            "active": [{**_pos(gamestate, f["reel"], f["row"]), "ttl": f["ttl"]} for f in active],
        },
    )


def eternal_wilds_event(gamestate, added: list, expired: list, active: list):
    def fmt(e):
        return {"reel": e["reel"], "mult": e["mult"], "ttl": e["ttl"]}

    _add(
        gamestate,
        {
            "type": ETERNAL_WILDS,
            "added": [fmt(e) for e in added],
            "expired": [e["reel"] for e in expired],
            "active": [fmt(e) for e in active],
        },
    )


def current_respin_event(gamestate, respin: int):
    _add(gamestate, {"type": CURRENT_RESPIN, "respin": respin})


def current_end_event(gamestate, respins: int, reason: str):
    _add(gamestate, {"type": CURRENT_END, "respins": respins, "reason": reason})


def scatter_check_event(gamestate, positions: list, award: str):
    """Scatters are evaluated once, on the initial base-game reveal, before any Wild moves."""
    _add(
        gamestate,
        {
            "type": SCATTER_CHECK,
            "count": len(positions),
            "positions": [_pos(gamestate, r, c) for r, c in positions],
            "award": award,
        },
    )


def feature_trigger_event(gamestate, feature: str, source: str):
    _add(gamestate, {"type": FEATURE_TRIGGER, "feature": feature, "source": source})


def feature_wilds_event(gamestate, feature: str, wilds: list):
    _add(
        gamestate,
        {
            "type": FEATURE_WILDS,
            "feature": feature,
            "wilds": [{**_pos(gamestate, w["reel"], w["row"]), "mult": w["mult"]} for w in wilds],
        },
    )


def feature_end_event(gamestate, feature: str, amount: float):
    _add(
        gamestate,
        {
            "type": FEATURE_END,
            "feature": feature,
            "amount": int(round(min(amount, gamestate.config.wincap) * 100)),
        },
    )


def mystery_trigger_event(gamestate, reel: int, row: int):
    _add(gamestate, {"type": MYSTERY_TRIGGER, "position": _pos(gamestate, reel, row)})


def mystery_reveal_event(gamestate, outcome: str, awarded: str, doors: list, chosen_door: int):
    _add(
        gamestate,
        {
            "type": MYSTERY_REVEAL,
            "outcome": outcome,
            "awardedFeature": awarded,
            "doors": doors,
            "chosenDoor": chosen_door,
        },
    )


def bonus_enter_event(gamestate, bonus: str, spins: int, source: str):
    _add(gamestate, {"type": BONUS_ENTER, "bonus": bonus, "totalFs": spins, "source": source})


def bonus_retrigger_event(gamestate, bonus: str, added: int, total: int, positions: list):
    _add(
        gamestate,
        {
            "type": BONUS_RETRIGGER,
            "bonus": bonus,
            "addedFs": added,
            "totalFs": total,
            "positions": [_pos(gamestate, r, c) for r, c in positions],
        },
    )


def star_guarantee_event(gamestate, bonus_win: float, top_up: float, minimum: float):
    _add(
        gamestate,
        {
            "type": STAR_GUARANTEE,
            "bonusWin": int(round(bonus_win * 100)),
            "topUp": int(round(top_up * 100)),
            "guaranteed": int(round(minimum * 100)),
        },
    )
