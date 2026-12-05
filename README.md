# LINSTA TOON — @linsta_toon 웹툰 플랫폼

`@linsta_toon`의 웹툰을 장르별로 둘러보고 읽는 정적 사이트입니다.
컨셉 컬러는 **가을 웜톤(Autumn Warm)** — 딥 에스프레소 브라운(`#16120F`·`#1F1915`·`#2A221C`) + 테라코타/번트 시에나(`#C85A32`·`#D96B40`) + 웜 카멜·골든 샌드(`#D6B28A`·`#B88B5E`) + 웜 크림 아이보리(`#F5EDE2`) 입니다.
빌드 도구 없이 HTML/CSS/JS만으로 동작하고, GitHub Pages에 그대로 올라갑니다.

- 사이트: https://jjs111190.github.io/linsta-ton/
- 연재: 매일 오후 2시 (KST)
- 작품 데이터: `data/catalog.json` · 회차 데이터: `data/episodes.json`

## 구조

```
index.html              홈 — 추천 배너 · 장르 탭(전체/스릴러/로맨스/판타지/일상·코미디/공포·미스터리) · 검색 · 작품 그리드
series.html?id=…        작품 상세 — 표지 · 장르 · 시놉시스 · 등장인물 · 회차 목록 · 첫화/이어보기
viewer.html             세로 스크롤 뷰어
                        ?series=last-warmth&ep=1  (작품 지정)
                        ?ep=1                     (기존 공유 링크 · 대표 작품 1화)
data/catalog.json       장르 목록 + 작품 정보(표지·장르·상태·시놉시스·등장인물)
data/episodes.json      작품별 회차(제목/공개시각/대사/줄거리/이미지 경로)
assets/css/platform.css 홈·작품 상세 디자인 (에스프레소 · 테라코타)
assets/css/style.css    뷰어 디자인 (에스프레소 · 테라코타)
assets/css/protect.css  불펌·복사 방지 공통 레이어 (선택/드래그/인쇄 차단 · 워터마크)
assets/js/app.js        데이터 로드 · 공개 시각 계산 · 공통 유틸
assets/js/home.js       홈 (장르 필터 · 검색 · 그리드)
assets/js/series.js     작품 상세
assets/js/viewer.js     뷰어
assets/js/protect.js    불펌·복사 방지 (우클릭·복사·단축키·캡처 시도 차단)
assets/img/             표지 · 배너 · 캐릭터 · OG 이미지
episodes/epN/           회차별 컷 이미지 (001.jpg, 002.jpg …)
```

## 새 작품 추가하기

1. 표지 이미지를 `assets/img/`에 넣습니다. (세로 4:5 권장, 600×750 이상)
2. `data/catalog.json`의 `series` 배열에 항목을 추가합니다.

```json
{
  "id": "new-series",
  "title": "새 작품",
  "titleEn": "NEW SERIES",
  "genres": ["fantasy"],
  "genreLabel": "판타지",
  "status": "upcoming",
  "statusLabel": "연재 예정",
  "releaseNote": "연재 예정",
  "schedule": "매일 오후 2시",
  "totalEpisodes": 20,
  "author": "linsta_toon",
  "cover": "assets/img/poster-new-series.jpg",
  "banner": "assets/img/cover-new-series.jpg",
  "tagline": "한 줄 캐치프레이즈",
  "logline": "카드에 보이는 한 줄 소개",
  "summary": ["시놉시스 문단 1", "시놉시스 문단 2"],
  "stats": [{ "label": "Episodes", "value": "20부작" }],
  "characters": []
}
```

- `genres`에는 `catalog.json`의 `genres` id(`thriller`, `romance`, `fantasy`, `slice`, `horror`)를 넣습니다.
- 첫 공개 전에는 `status: "upcoming"`, `statusLabel: "연재 예정"`으로 두면 카드에 `연재 예정` 배지가 붙고,
  뷰어는 가짜 컷 없이 “연재 준비 중” 안내를 보여 줍니다.
- 등록된 작품이 없는 장르 탭은 “아직 등록된 작품이 없습니다” 빈 상태로 표시됩니다.

## 새 회차 올리기 (매일 1회)

1. 컷 이미지를 `episodes/ep21/001.jpg`, `002.jpg` … 순서대로 넣습니다. (폭 800~1080px 권장)
2. `data/episodes.json`의 `series["작품 id"].episodes` 배열 끝에 항목을 추가합니다.

```json
{
  "ep": 21,
  "title": "회차 제목",
  "release": "2026-12-24T14:00:00+09:00",
  "quote": "대표 대사 한 줄",
  "summary": "두세 문장 줄거리",
  "images": ["episodes/ep21/001.jpg", "episodes/ep21/002.jpg"]
}
```

3. 커밋 후 push 하면 1분 안에 반영됩니다. `release` 시각이 지나면 회차가 자동으로 열리고,
그 전까지는 예고 화면이 보입니다. (이미지가 없어도 같은 방식으로 예고가 유지됩니다.)

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000/
```

JSON을 fetch 하므로 `file://` 로 열면 동작하지 않습니다.

## 참고

- 공개 판정은 브라우저에서 `release` 시각(KST)을 비교해 이루어집니다. 별도 서버가 없습니다.
- 작품 상세·뷰어의 이어보기는 브라우저 `localStorage`에 작품별로 기록됩니다.
- 표지·캐릭터 일러스트는 `assets/img/` 에 있으며 OG 공유 이미지는 `assets/img/og.jpg` 입니다.
- 불펌 방지: 텍스트 선택·이미지 드래그·우클릭 저장·길게 눌러 저장·복사·인쇄(백지화)·주요 단축키(F12, Ctrl/Cmd+C·S·U·P, Ctrl+Shift+I/J/C)를 막고, 뷰어 컷에는 은은한 `@linsta_toon` 워터마크 오버레이를 둡니다. 창을 벗어나거나 캡처 키를 누르면 뷰어가 잠깐 가려집니다. 정적 사이트라 브라우저 밖(화면 녹화·기기 캡처)까지 막을 수는 없습니다.
