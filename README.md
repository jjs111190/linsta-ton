# 「마지막 체온」 — @linsta_toon 웹툰 사이트

인스타툰 `@linsta_toon`의 8부작 「마지막 체온」을 네이버 웹툰처럼 읽는 세로 스크롤 사이트입니다.
빌드 도구 없이 정적 파일만으로 동작하고, GitHub Pages에 그대로 올라갑니다.

- 사이트: https://jjs111190.github.io/linsta-toon/
- 연재: 매일 오후 2시 (KST) · 8부작
- 회차 데이터: `episodes.json` (여기만 고치면 사이트 전체가 바뀝니다)

## 구조

```
index.html           홈 (배너 · 시놉시스 · 등장인물 · 회차 목록)
viewer.html          세로 스크롤 뷰어 (?ep=1 … ?ep=8)
episodes.json        작품 정보 · 등장인물 · 회차(제목/공개시각/이미지 경로)
assets/css/style.css 디자인
assets/js/app.js     데이터 로드 · 공개 시간 계산
assets/js/home.js    홈 렌더링
assets/js/viewer.js  뷰어 렌더링
assets/img/          커버 · 캐릭터 · OG 이미지
episodes/epN/        회차별 컷 이미지 (001.jpg, 002.jpg …)
```

## 새 회차 올리기 (매일 1회)

1. 컷 이미지를 `episodes/ep9/001.jpg`, `002.jpg` … 순서대로 넣습니다. (폭 800~1080px 권장)
2. `episodes.json` 의 `episodes` 배열 끝에 항목을 추가합니다.

```json
{
  "ep": 9,
  "title": "회차 제목",
  "release": "2026-12-13T14:00:00+09:00",
  "quote": "대표 대사 한 줄",
  "summary": "두세 문장 줄거리",
  "images": [
    "episodes/ep9/001.jpg",
    "episodes/ep9/002.jpg"
  ]
}
```

3. 커밋 후 push 하면 1분 안에 반영됩니다. `release` 시각이 지나면 회차가 자동으로 열리고,
그 전까지는 예고 화면이 보입니다. (이미지가 없어도 같은 방식으로 예고가 유지됩니다.)

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000/
```

`episodes.json` 을 fetch 하므로 `file://` 로 열면 동작하지 않습니다.

## 참고

- 공개 판정은 브라우저에서 `release` 시각(KST)을 비교해 이루어집니다. 별도 서버가 없습니다.
- 커버·캐릭터 일러스트는 `assets/img/` 에 있으며 OG 공유 이미지는 `assets/img/og.jpg` 입니다.
