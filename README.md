# smhotkdg.github.io

https://smhotkdg.github.io/ 입구 페이지. 포트폴리오 본문은 [smhotkdg/portfolio](https://github.com/smhotkdg/portfolio) 저장소에서 `/portfolio/`로 배포됩니다.

이전 Vue 버전 사이트는 커밋 `70067ae` 기록에 남아 있습니다.

## 사이트 모음

메인 페이지의 기본 링크는 `index.html`의 `#sites`에 있습니다. 새 공개 사이트를 만들 때는 여기에 소개와 아이콘을 포함한 카드를 추가하면 GitHub API 연결 없이도 바로 표시됩니다.

`directory.js`는 방문 시 다음 두 곳에서 아직 등록되지 않은 사이트를 찾습니다.

- 이 저장소의 `master` 브랜치 바로 아래에 있는 `폴더명/index.html`
- smhotkdg 계정의 공개 GitHub Pages 프로젝트 중 `https://smhotkdg.github.io/저장소명/`에서 열리는 사이트

새 사이트의 `<title>`과 `<meta name="description">`이 카드에 표시됩니다. 아래 항목은 선택 사항입니다.

```html
<meta name="directory-title" content="실습 도구">
<meta name="directory-category" content="도구">
```

분류는 도구, 강의, 게임, 기타 중 하나입니다. 자동 등록을 원하지 않는 페이지는 `<meta name="directory" content="hidden">`을 지정하세요. 자동 등록은 robots noindex 페이지와 공통 리소스 폴더를 건너뜁니다. 고정 카드는 별도로 관리합니다. 목록에서 제외해도 공개 주소의 접근 권한은 달라지지 않습니다.

API 요청에 실패하면 기본 링크와 해당 브라우저에서 이전에 확인한 카드 정보를 사용합니다. 다른 도메인과 더 깊은 하위 경로는 고정 카드로 연결합니다.
