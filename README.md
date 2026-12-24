# 일당계산소 (beomhub.github.io/ildang-calc)

현장·일용직·프리랜서를 위한 급여·세금 계산기 허브. 순수 HTML/CSS/JS 정적 사이트로, 서버·외부 API 없이 동작합니다.

## 파일 구조

```
sites/gongsu-hub/
├── index.html          공수·일당 실수령액 계산기 (3.3%·2.2%·일용직)
├── tax-compare.html    3.3% vs 2.2% vs 일용직 비교 (표 + 막대 그래프)
├── overtime.html       연장·야간·휴일수당 + 주휴수당
├── severance.html      건설일용직 퇴직공제금 + 실업급여
├── guides/             정산 가이드 4편 (세금·공수·4대보험·퇴직금)
│   ├── daily-worker-tax-guide.html    일용직 세금·3.3% 완벽 정리
│   ├── gongsu-salary-guide.html       현장 공수·일당 정산 실전 가이드
│   ├── four-major-insurance.html      일용직 4대보험 가입 기준
│   └── severance-pay-guide.html       일용직·계약직 퇴직금 조건과 계산법
├── about.html          사이트 소개 (AdSense 필수)
├── privacy.html        개인정보처리방침 (AdSense 필수, 쿠키·광고 고지 포함)
├── contact.html        문의 안내 (AdSense 필수)
├── 404.html            GitHub Pages 404
├── sitemap.xml         검색엔진 제출용
├── robots.txt
└── assets/
    ├── css/style.css   전체 디자인 (모바일 우선)
    ├── js/core.js      계산 로직 (순수 함수, 테스트 가능)
    ├── js/common.js    메뉴·금액 입력·복사
    ├── js/index.js
    ├── js/tax-compare.js
    ├── js/overtime.js
    ├── js/severance.js
    └── img/
        ├── favicon.svg
        └── og.png      1200×630 Open Graph 이미지
```

## 로컬 미리보기

```bash
cd sites/gongsu-hub
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

## 배포

### GitHub Pages (현재 배포 중)

- 저장소: https://github.com/beomhub/ildang-calc (public)
- 사이트: https://beomhub.github.io/ildang-calc/
- 설정: Settings → Pages → Branch `main`, 폴더 `/ (root)`
- 이 폴더(`sites/gongsu-hub/`)의 내용이 저장소 루트에 그대로 올라가 있습니다. `.nojekyll`이 있으므로 Jekyll 처리를 거치지 않습니다.

수정 후 재배포:

```bash
cd work/ildang-calc-repo
git add -A && git commit -m "수정 내용" && git push
```

### Cloudflare Pages
1. Cloudflare Pages → Create project → 저장소 연결.
2. Build command 없음, Output directory: `sites/gongsu-hub` (저장소 구조에 맞게).
3. 배포 후 도메인 연결.

## 문의처

사이트에는 개인 이메일을 공개하지 않고, GitHub Issues를 문의 창구로 씁니다.

- https://github.com/beomhub/ildang-calc/issues
- `contact.html`, `privacy.html`, 모든 페이지 footer의 문의 링크가 이 주소를 가리킵니다.
- 이슈는 공개 게시되므로, 답변용 연락이 필요하면 이용자가 직접 안내하도록 `contact.html`에 적혀 있습니다.

## 커스텀 도메인을 붙일 때

지금 주소(`beomhub.github.io/ildang-calc`) 대신 도메인을 쓰려면:

1. 저장소 루트에 `CNAME` 파일을 추가하고 도메인을 적습니다.
2. DNS를 GitHub Pages로 연결합니다(Settings → Pages에 표시되는 레코드).
3. `https://beomhub.github.io/ildang-calc` 문자열을 `sitemap.xml`, `robots.txt`, 각 HTML의 canonical·`og:url`·`og:image`에서 새 도메인으로 바꿉니다.
4. `tests/test_calc.py`의 `BASE` 값도 함께 바꾸고 다시 테스트합니다.

## 배포 전에 바꿀 것

1. **도메인/문의처**: 배포 주소(`https://beomhub.github.io/ildang-calc`)와 GitHub Issues 문의 링크가 모든 페이지에 반영되어 있습니다. 주소가 바뀌면 `sitemap.xml`, `robots.txt`, 각 HTML의 `<link rel="canonical">`, `og:url`, `og:image`, `tests/test_calc.py`의 `BASE`를 함께 바꾸세요.
2. **브랜드명**: `일당계산소`로 통일되어 있습니다. 바꾸려면 모든 HTML의 `일당계산소`, `brand-name`, title, OG 태그를 함께 바꾸세요.

## AdSense 연결

현재 광고 코드는 없고, 레이아웃에 자리만 비워 두었습니다.

- 광고 자리: `<div class="ad-slot" ...><!-- AdSense Slot --></div>` (계산기 아래, 본문 중간)
- 승인 후:
  1. `<head>`에 AdSense 스크립트를 넣습니다.
  2. 각 `ad-slot` 안에 광고 단위 코드를 넣고, `ad-slot` 클래스를 제거하거나 스타일을 비웁니다. (`::before`의 "AD" 표시가 사라집니다.)
  3. 루트에 `ads.txt`를 추가합니다: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
  4. 개인정보처리방침의 쿠키·광고 조항은 이미 Google 정책 링크를 포함하고 있습니다. 광고 게재 시작 시 “현재 광고를 게재하지 않습니다” 문구가 있으면 실제 상태에 맞게 수정하세요.
- 광고를 넣기 전에도 사이트는 정상 동작합니다. `ad-slot`은 빈 자리 표시일 뿐 가짜 광고가 아닙니다.

## 검색엔진 등록

- Google Search Console: 도메인 또는 URL 접두어 등록 → `sitemap.xml` 제출
- 네이버 서치어드바이저: 사이트 등록 → `sitemap.xml` 제출, `robots.txt` 확인
- 색인 전에 도메인·canonical이 실제 주소와 일치하는지 확인하세요.

## 계산 기준 (2026-12-10)

- 사업소득 원천징수: 소득세 3% + 지방소득세 0.3% = 3.3%
- 2027.1.1 이후 지급분: 소득세 2% + 지방소득세 0.2% = 2.2% (2026.12.2 국회 통과)
- 일용근로소득: 일급 15만원 공제, 6% 세율, 55% 세액공제(실효 2.7%), 지방소득세 10%, 1,000원 미만 소액부징수
- 최저임금: 2026년 10,320원
- 연장·야간 50%, 휴일 8시간 이내 50%·초과 100% (5인 이상)
- 퇴직공제: 2026.4.1 이후 입찰공고 공사 1일 8,200원(근로자 몫), 이전 6,200원
- 구직급여: 2026년 이직자 1일 상한 68,100원, 하한 66,048원(8시간), 평균임금 60%

## 테스트

```bash
# 계산 로직 테스트 (quickjs 사용)
python3 tests/test_calc.py
```

`tests/test_calc.py`는 `assets/js/core.js`를 QuickJS로 실행해 주요 케이스를 검산하고, 모든 HTML의 내부 링크·앵커·이미지 경로를 검사합니다.

## 알려진 한계

- 통상임금 범위, 4대보험료, 소개비, 부가세는 계산하지 않습니다.
- 퇴직공제금은 이자·퇴직소득세·미상환 대부금을 반영하지 않은 원금입니다.
- 실업급여는 이직 사유·수급 자격을 판정하지 않는 모의 계산입니다.
- 모든 결과는 참고용이며 법적·세무적 효력이 없습니다.
