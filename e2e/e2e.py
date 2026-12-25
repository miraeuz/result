import json, os, sys, tempfile
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://127.0.0.1:4173/ci/")
fails = []
def check(name, ok):
    print(("PASS " if ok else "FAIL ") + name)
    if not ok: fails.append(name)

def payload(section_title, exam_id, qids, pids, name, perfect=True):
    items_q = [{"n": i + 1, "id": q, "verdict": "correct" if (perfect or i % 2) else "wrong", "answer": {"kind": "choice", "value": "A"}} for i, q in enumerate(qids)]
    items_p = [{"n": i + 1, "id": p, "verdict": "correct", "code": "print(1)", "tests": "5/5"} for i, p in enumerate(pids)]
    pts = len(items_q) + 2 * len(items_p)
    return {
        "exam": section_title, "examId": exam_id,
        "student": {"firstName": name, "lastName": "Test"},
        "attemptId": "att-" + name, "startedAt": "2026-01-01T10:00:00.000Z", "finishedAt": "2026-01-01T11:00:00.000Z",
        "score": {"points": pts, "maxPoints": pts, "percent": 100, "passed": True},
        "parts": [
            {"title": "1-qism", "correct": len(items_q), "wrong": 0, "unanswered": 0, "points": len(items_q), "maxPoints": len(items_q), "timeSpentMinutes": 30, "carriedOverMinutes": 0, "items": items_q},
            {"title": "2-qism", "correct": len(items_p), "wrong": 0, "unanswered": 0, "points": 2 * len(items_p), "maxPoints": 2 * len(items_p), "timeSpentMinutes": 20, "carriedOverMinutes": 0, "items": items_p},
        ],
        "topics": [{"topic": "Shartlar", "number": "4.1", "correct": 3, "total": 3, "percent": 100}],
    }

d = tempfile.mkdtemp()
def write(name, obj, raw=None):
    p = os.path.join(d, name)
    open(p, "w").write(raw if raw is not None else json.dumps(obj))
    return p

f1 = write("a.json", payload("Python Academy – 4-boʻlim: Boshqaruv oqimi", "exam", [1, 2, 3], [1, 2], "Ali"))
f2 = write("b.json", payload("Python Academy – 2-boʻlim: Python asoslari", "exam", [1, 2, 3], [1], "Vali", perfect=False))
bad = write("bad.json", None, raw="{not json")
nores = write("nores.json", {"hello": 1})
miss = write("miss.json", payload("Python Academy – 4-boʻlim", "exam", [999999], [999999], "Gum"))

with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={"width": 1200, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("text=Natija faylini yuklang")
    check("upload screen", True)
    pg.set_input_files("[data-testid=file-input]", [bad])
    pg.wait_for_selector("[role=alert]")
    check("bad json error", "JSON" in pg.inner_text("[role=alert]"))
    pg.set_input_files("[data-testid=file-input]", [nores])
    pg.wait_for_selector("[role=alert]")
    check("wrong shape error", "natija" in pg.inner_text("[role=alert]").lower())
    pg.set_input_files("[data-testid=file-input]", [f1])
    pg.wait_for_selector("text=Ali Test", timeout=15000)
    body = pg.inner_text("body")
    check("single file opens detail", "100" in body and "Ali Test" in body)
    check("review lists questions", pg.locator("text=Savol").count() > 0 or "qism" in body.lower())
    pg.screenshot(path="detail.png", full_page=True)
    pg.get_by_role("button", name="Boshqa fayl").click()
    pg.wait_for_selector("text=Natija faylini yuklang")
    pg.set_input_files("[data-testid=file-input]", [f1, f2, miss])
    pg.wait_for_selector("[data-testid=row]", timeout=15000)
    check("table has 3 rows", pg.locator("[data-testid=row]").count() == 3)
    pg.fill("[aria-label=Qidirish]", "vali")
    check("search filters", pg.locator("[data-testid=row]").count() == 1)
    pg.fill("[aria-label=Qidirish]", "")
    with pg.expect_download() as dl:
        pg.get_by_role("button", name="CSV").click()
    path = dl.value.path()
    csv = open(path, encoding="utf-8-sig").read()
    check("csv has students", "Ali" in csv and "Vali" in csv)
    pg.locator("[data-testid=row]").nth(0).click()
    pg.wait_for_selector("text=Jadvalga qaytish", timeout=10000)
    check("detail from table", True)
    pg.get_by_role("button", name="Jadvalga qaytish").click()
    pg.get_by_role("button", name="Tozalash").click()
    pg.wait_for_selector("text=Natija faylini yuklang")
    check("clear returns to upload", True)
    pg.get_by_role("button", name="Matn qoʻyish").click()
    pg.fill("[aria-label='JSON matni']", open(f1).read())
    pg.get_by_role("button", name="Natijani koʻrish").click()
    pg.wait_for_selector("text=Ali Test", timeout=15000)
    check("paste works", True)
    check("no page errors", not errs)
    if errs: print(errs)
    b.close()
sys.exit(1 if fails else 0)
