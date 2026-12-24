#!/usr/bin/env python3
"""일당계산소 정적 사이트 검증: 계산식, 내부 링크, 메타데이터, 접근성 기본값."""
import json
import math
import posixpath
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://beomhub.github.io/ildang-calc"

PAGES = [
    "index.html",
    "tax-compare.html",
    "overtime.html",
    "severance.html",
    "guides/daily-worker-tax-guide.html",
    "guides/gongsu-salary-guide.html",
    "guides/four-major-insurance.html",
    "guides/severance-pay-guide.html",
    "about.html",
    "privacy.html",
    "contact.html",
]
ALL_HTML = PAGES + ["404.html"]

# 애드센스 소유 확인·광고 로더 (수익화 목적, 계산기 기능과 무관)
ADSENSE_CLIENT = 'ca-pub-1551182153216994'
ADSENSE_HOST = "https://pagead2.googlesyndication.com/"

errors = []
checks = 0


def ok(cond, msg):
    global checks
    checks += 1
    if not cond:
        errors.append(msg)


# ---------------------------------------------------------------- JS core
try:
    import quickjs
except ImportError:
    quickjs = None


def js(expr):
    return ctx.eval("JSON.stringify(" + expr + ")")


def load_core():
    if quickjs is None:
        errors.append("quickjs가 설치되어 있지 않아 계산식 테스트를 건너뜁니다: pip install quickjs")
        return None
    c = quickjs.Context()
    c.eval((ROOT / "assets/js/core.js").read_text(encoding="utf-8"))
    return c


ctx = load_core()


def check_math():
    if ctx is None:
        return

    t33 = json.loads(js("CalcCore.tax33(3800000)"))
    ok(t33["income"] == 114000 and t33["local"] == 11400, f"3.3% 소득세: {t33}")
    ok(t33["total"] == 125400 and t33["net"] == 3674600, f"3.3% 실수령: {t33}")

    t22 = json.loads(js("CalcCore.tax22(3800000)"))
    ok(t22["income"] == 76000 and t22["local"] == 7600 and t22["net"] == 3716400, f"2.2%: {t22}")

    lump = json.loads(js("CalcCore.dailyTax(190000,20,'lump')"))
    ok(lump["income"] == 21600 and lump["local"] == 2160 and lump["net"] == 3776240, f"일용 lump: {lump}")

    daily = json.loads(js("CalcCore.dailyTax(190000,20,'daily')"))
    ok(daily["income"] == 21600 and daily["local"] == 2000 and daily["net"] == 3776400, f"일용 daily: {daily}")

    small = json.loads(js("CalcCore.dailyTax(180000,5,'lump')"))
    ok(small["income"] == 4050 and small["local"] == 400, f"180,000 lump: {small}")

    small_daily = json.loads(js("CalcCore.dailyTax(180000,5,'daily')"))
    ok(small_daily["income"] == 0 and small_daily["local"] == 0, f"180,000 daily: {small_daily}")

    ok(json.loads(js("CalcCore.dailyTax(150000,20,'lump')"))["total"] == 0, "15만원 이하 세금 0")
    ok(json.loads(js("CalcCore.dailyTax(187000,1,'lump')"))["total"] == 0, "187,000 소액부징수")
    edge = json.loads(js("CalcCore.dailyTax(188000,1,'lump')"))
    ok(edge["income"] == 1020 and edge["local"] == 100, f"188,000 경계: {edge}")

    half = json.loads(js("CalcCore.modeSet(190000,0.5,20,'lump')"))
    ok(half["f33"]["net"] == 1837300, f"0.5공수 3.3%: {half['f33']}")
    ok(half["daily"]["total"] == 0, f"0.5공수 일용: {half['daily']}")

    ot = json.loads(
        js(
            "CalcCore.overtimePay({hourly:10320,ot:10,night:4,holiday8:8,holidayOver:0,fivePlus:true,weeklyHours:40})"
        )
    )
    ok(ot["otPay"] == 154800 and ot["nightPay"] == 20640 and ot["holidayPay"] == 123840, f"가산: {ot}")
    ok(ot["total"] == 299280, f"가산 합계: {ot}")
    ok(ot["weeklyHoliday"] == 82560 and round(ot["monthlyHoliday"]) == 358723, f"주휴: {ot}")

    ot5 = json.loads(
        js(
            "CalcCore.overtimePay({hourly:10320,ot:10,night:4,holiday8:8,holidayOver:0,fivePlus:false,weeklyHours:40})"
        )
    )
    ok(ot5["nightPay"] == 0 and ot5["total"] == 185760, f"5인 미만: {ot5}")

    hol = json.loads(js("CalcCore.overtimePay({hourly:10320,ot:0,night:0,holiday8:8,holidayOver:2,fivePlus:true,weeklyHours:40})"))
    ok(hol["holidayPay"] == 165120, f"휴일 8+2: {hol}")

    sev = json.loads(js("CalcCore.severanceFund(252,8200)"))
    ok(sev["amount"] == 2066400 and sev["eligibleNow"], f"퇴직공제: {sev}")
    ok(json.loads(js("CalcCore.severanceFund(100,6200)"))["amount"] == 620000, "퇴직공제 100일")

    u = json.loads(js("CalcCore.unemployment({monthlyWage:3000000,age:40,tenure:'3to5',hours:8})"))
    ok(u["daily"] == 66048 and u["days"] == 180 and u["total"] == 11888640, f"실업급여 하한: {u}")

    u2 = json.loads(js("CalcCore.unemployment({monthlyWage:4000000,age:55,tenure:'over10',hours:8})"))
    ok(u2["daily"] == 68100 and u2["days"] == 270 and u2["total"] == 18387000, f"실업급여 상한: {u2}")

    u3 = json.loads(js("CalcCore.unemployment({monthlyWage:2000000,age:30,tenure:'1to3',hours:6})"))
    ok(u3["daily"] == 49536 and u3["days"] == 150, f"실업급여 6시간: {u3}")

    u0 = json.loads(js("CalcCore.unemployment({monthlyWage:0,age:40,tenure:'1to3',hours:8})"))
    ok(u0["daily"] == 0, f"실업급여 0원: {u0}")

    # Python 독립 구현과 무작위 교차검증
    def f10(n):
        return math.floor((n + 1e-9) / 10) * 10

    def ref33(gross):
        inc = f10(gross * 0.03)
        loc = f10(inc * 0.1)
        return inc, loc

    def ref_daily(unit, n, payment):
        taxable = max(0, unit - 150000)
        raw = taxable * 0.027
        if payment == "daily":
            if raw >= 1000:
                inc = f10(raw) * n
                loc = f10(f10(raw) * 0.1) * n
            else:
                inc = loc = 0
        else:
            if raw * n >= 1000:
                inc = f10(raw * n)
                loc = f10(inc * 0.1)
            else:
                inc = loc = 0
        return int(inc), int(loc)

    for gross in [0, 100000, 190000, 1000000, 3333333, 3800000, 12345678]:
        inc, loc = ref33(gross)
        got = json.loads(js(f"CalcCore.tax33({gross})"))
        ok(got["income"] == inc and got["local"] == loc, f"교차검증 3.3% {gross}: {got} vs {inc},{loc}")

    for unit in [0, 95000, 150000, 187000, 188000, 190000, 285000, 500000]:
        for n in [1, 5, 20]:
            for pay in ["lump", "daily"]:
                inc, loc = ref_daily(unit, n, pay)
                got = json.loads(js(f"CalcCore.dailyTax({unit},{n},'{pay}')"))
                ok(
                    got["income"] == inc and got["local"] == loc,
                    f"교차검증 일용 {unit}x{n} {pay}: {got['income']},{got['local']} vs {inc},{loc}",
                )


# ---------------------------------------------------------------- HTML
class Doc(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.dup = []
        self.links = []
        self.srcs = []
        self.styles = []
        self.scripts = []
        self.h1 = 0
        self.title = ""
        self.meta = {}
        self.canonical = None
        self.jsonld = []
        self.aria_controls = []
        self.ad_slots = 0
        self.text = []
        self._in_title = False
        self._script_type = None
        self._script_buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            if a["id"] in self.ids:
                self.dup.append(a["id"])
            self.ids.append(a["id"])
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag in ("img", "script") and "src" in a:
            self.srcs.append(a["src"])
        if tag == "link" and "href" in a:
            self.styles.append((a.get("rel", ""), a["href"]))
            if a.get("rel") == "canonical":
                self.canonical = a["href"]
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            if "name" in a:
                self.meta[a["name"]] = a.get("content", "")
            if "property" in a:
                self.meta[a["property"]] = a.get("content", "")
        if tag == "div" and "ad-slot" in a.get("class", ""):
            self.ad_slots += 1
        if "aria-controls" in a:
            self.aria_controls.append(a["aria-controls"])
        if tag == "script":
            self._script_type = a.get("type")
            self._script_buf = []

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script":
            if self._script_type == "application/ld+json":
                self.jsonld.append("".join(self._script_buf))
            self._script_type = None

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._script_type == "application/ld+json":
            self._script_buf.append(data)
        if data.strip():
            self.text.append(data.strip())


docs = {}
for name in ALL_HTML:
    p = ROOT / name
    ok(p.exists(), f"파일 없음: {name}")
    if not p.exists():
        continue
    d = Doc()
    d.feed(p.read_text(encoding="utf-8"))
    docs[name] = d

for name in PAGES:
    d = docs[name]
    html = (ROOT / name).read_text(encoding="utf-8")
    ok(ADSENSE_CLIENT in html, f"{name}: 애드센스 확인 메타 없음")
    ok(ADSENSE_HOST in html, f"{name}: 애드센스 로더 없음")
    ok('lang="ko"' in html, f"{name}: lang=ko 없음")
    ok("viewport" in html, f"{name}: viewport 없음")
    ok(d.title.strip() != "", f"{name}: title 없음")
    ok(d.meta.get("description", "").strip() != "", f"{name}: meta description 없음")
    ok(d.canonical is not None, f"{name}: canonical 없음")
    ok(d.h1 == 1, f"{name}: h1 {d.h1}개")
    ok(not d.dup, f"{name}: 중복 id {d.dup}")
    ok(len(" ".join(d.text)) > 1000, f"{name}: 본문 텍스트 부족 ({len(' '.join(d.text))}자)")

# 내부 링크와 앵커
for name, d in docs.items():
    ids_by_page = {n: set(dd.ids) for n, dd in docs.items()}
    for href in d.links:
        if href.startswith(("http://", "https://", "mailto:", "tel:", "javascript:")):
            continue
        parts = urlparse(href)
        base_dir = posixpath.dirname(name)
        if parts.path:
            target = posixpath.normpath(posixpath.join(base_dir, parts.path))
        else:
            target = name
        if target not in ids_by_page:
            errors.append(f"{name}: 링크 대상 없음 {href}")
            continue
        if parts.fragment and parts.fragment not in ids_by_page[target]:
            errors.append(f"{name}: 앵커 없음 {href}")
    for src in d.srcs:
        # 계산기 기능은 외부 스크립트에 의존하지 않는다. 예외는 수익화용 애드센스 로더뿐.
        if src.startswith(ADSENSE_HOST):
            continue
        if src.startswith(("http://", "https://", "//")):
            errors.append(f"{name}: 외부 스크립트 의존 {src}")
        elif src and not (ROOT / posixpath.normpath(posixpath.join(posixpath.dirname(name), src))).exists():
            errors.append(f"{name}: src 파일 없음 {src}")
    for rel, href in d.styles:
        if rel == "canonical":
            continue
        if href.startswith(("http://", "https://", "//")):
            errors.append(f"{name}: 외부 스타일 의존 {href}")
        elif not (ROOT / posixpath.normpath(posixpath.join(posixpath.dirname(name), href))).exists():
            errors.append(f"{name}: 스타일 파일 없음 {href}")
    for ctl in d.aria_controls:
        if ctl not in ids_by_page[name]:
            errors.append(f"{name}: aria-controls 대상 없음 {ctl}")
    for block in d.jsonld:
        try:
            json.loads(block)
        except json.JSONDecodeError as e:
            errors.append(f"{name}: JSON-LD 파싱 실패 {e}")

# JS가 참조하는 id가 페이지에 있는지
script_map = {
    "index.html": ["common.js", "index.js"],
    "tax-compare.html": ["common.js", "tax-compare.js"],
    "overtime.html": ["common.js", "overtime.js"],
    "severance.html": ["common.js", "severance.js"],
    "about.html": ["common.js"],
    "privacy.html": ["common.js"],
    "contact.html": ["common.js"],
    "404.html": [],
}
for page, scripts in script_map.items():
    if page not in docs:
        continue
    ids = set(docs[page].ids)
    refs = set()
    for s in scripts:
        code = (ROOT / "assets/js" / s).read_text(encoding="utf-8")
        refs.update(re.findall(r'getElementById\(["\']([^"\']+)["\']\)', code))
        refs.update(re.findall(r'\$\("([^"]+)"\)', code))
    missing = sorted(r for r in refs if r not in ids)
    if missing:
        errors.append(f"{page}: JS가 찾는 id 없음 {missing}")

# sitemap
sm = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
locs = re.findall(r"<loc>([^<]+)</loc>", sm)
ok(len(locs) == len(PAGES), f"sitemap URL {len(locs)}개 (페이지 {len(PAGES)}개)")
for loc in locs:
    path = loc.replace(BASE + "/", "")
    path = path or "index.html"
    ok(path in PAGES and (ROOT / path).exists(), f"sitemap 대상 없음 {loc}")
for name in PAGES:
    ok(name in [l.replace(BASE + "/", "") or "index.html" for l in locs], f"sitemap 누락 {name}")

ok("Sitemap:" in (ROOT / "robots.txt").read_text(encoding="utf-8"), "robots.txt에 Sitemap 없음")

# 광고 자리
for name in ["index.html", "tax-compare.html", "overtime.html", "severance.html"]:
    ok(docs[name].ad_slots >= 2, f"{name}: 광고 자리 {docs[name].ad_slots}개")

# OG 이미지
try:
    from PIL import Image

    im = Image.open(ROOT / "assets/img/og.png")
    ok(im.size == (1200, 630), f"og.png 크기 {im.size}")
except Exception as e:
    errors.append(f"og.png 확인 실패 {e}")

check_math()

# 배포 환경: 임시 도메인·가짜 이메일·개인 메일주소가 남아 있지 않은지
DEPLOY_FILES = ALL_HTML + ["sitemap.xml", "robots.txt", "README.md"] + [
    f"assets/js/{n}" for n in ("core.js", "common.js", "index.js", "tax-compare.js", "overtime.js", "severance.js")
]
for rel in DEPLOY_FILES:
    fp = ROOT / rel
    if not fp.exists():
        continue
    body = fp.read_text(encoding="utf-8")
    ok("ildangcalc.com" not in body, f"{rel}: 임시 도메인 ildangcalc.com 잔존")
    ok("wjswoqja0@naver.com" not in body, f"{rel}: 개인 메일주소 노출")
    ok("@ildangcalc" not in body, f"{rel}: 가짜 문의 이메일 잔존")

for name in PAGES:
    body = (ROOT / name).read_text(encoding="utf-8")
    ok(BASE + "/" in body, f"{name}: canonical/OG에 배포 URL 없음")
    ok("mailto:" not in body, f"{name}: mailto 링크 잔존")

ok(
    "https://github.com/beomhub/ildang-calc/issues"
    in (ROOT / "contact.html").read_text(encoding="utf-8"),
    "contact.html: GitHub Issues 문의처 없음",
)
ok(
    "https://github.com/beomhub/ildang-calc/issues"
    in (ROOT / "privacy.html").read_text(encoding="utf-8"),
    "privacy.html: GitHub Issues 문의처 없음",
)
ok((ROOT / ".nojekyll").exists(), "GitHub Pages .nojekyll 없음")

if errors:
    print(f"FAILED — {checks} checks, {len(errors)} errors")
    for e in errors:
        print(" -", e)
    sys.exit(1)

print(f"OK — {checks} checks passed")
