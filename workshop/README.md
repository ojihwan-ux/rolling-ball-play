# 여수발명교육센터 온라인 발명공방

[체험 사이트](https://yeosu-invention-lab.ochrebug64.chatgpt.site/)

Google 로그인 후 롤링볼 페스타와 나무탑 연구소를 선택합니다. 체험 기간에는 로그인한 모든 사용자가 대회를 개설하고 자신이 만든 방을 관리할 수 있습니다.

## 빌드

이 폴더에서 Node.js 22 이상으로 `npm ci` 후 `npm run build`를 실행합니다. 서버 진입점은 `dist/server/index.js`입니다. 운영 환경에는 D1 바인딩 `DB`, drizzle 폴더의 SQL 마이그레이션, 환경 변수 `GOOGLE_CLIENT_ID`가 필요합니다. Google의 승인된 JavaScript 원본에 서비스 주소를 등록합니다. 호스팅 프로젝트 ID는 배포 대상에 맞게 지정합니다.

## 카프라

통합 앱에서 제공하는 파일은 client/wood에 있습니다. 편집용 원본은 kapla 폴더에 있습니다. 해당 폴더에서 `npm ci`, `node build.cjs`를 실행한 뒤 dist/app.js를 client/wood/app.js로 복사합니다. 통합 화면의 전용 스타일과 돌아가기 링크는 client/wood/index.html에 유지합니다.
