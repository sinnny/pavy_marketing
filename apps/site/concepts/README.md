# Pavy.ai 첫 화면 시안

마케팅 저장소 루트에서 `pnpm install --frozen-lockfile` 후 `pnpm --filter @pavy/site exec vite --host 127.0.0.1 --port 4395`로 실행합니다. 기본 진입점은 승인된 7장 콘텐츠 구성안입니다.

- [시안 보관함](http://localhost:4395/concepts/review/)
- [A · 질문의 형태](http://localhost:4395/concepts/?view=buyer)

- [전체 7장 콘텐츠 구성안](http://localhost:4395/concepts/content/)

## 샘플의 출처

오후 스튜디오는 가상의 의류 스토어입니다. 상품, 리뷰 문장, 옵션, 주제별 리뷰 수는 제품 저장소의 `spec-linen-shirt.ts`로 생성한 상품 `kb-101`의 데이터입니다. 리뷰 수는 각 주제를 언급한 샘플 리뷰의 수입니다.

공식 위젯의 `ChatWindow`와 `preview.ask`를 사용합니다. 답변은 로컬 샘플 문구이며 입력은 서버로 전송하지 않습니다. 운영용 SDK 주소와 공개 키는 해당 스토어의 관리자 설치 가이드에서 발급받습니다. 리뷰 지도와 개선 기록 화면은 같은 제품 버전의 `ReviewMap`, `ReviewCrmPanel`을 로컬로 빌드한 결과입니다. 개선 기록에는 운영 이력이 없는 읽기 전용 샘플을 사용합니다.

샘플 UI의 기준 버전은 `pavy_frontend@104ab19e`입니다. 위젯과 리뷰 지도 재생성 방법은 각각 `scripts/sample-widget/build.mjs`와 `scripts/review-sample/build.mjs`에 있습니다. 마케팅 사이트의 일반 빌드는 이 제품 저장소를 요구하지 않습니다.

## 첫 화면 체험

A의 물음표는 여덟 개 샘플 리뷰의 문장과 원문 번호를 곡선을 따라 조판한 그래픽입니다. 마우스를 올리거나 키보드로 초점을 맞추면 선택한 질문의 근거가 드러납니다. 누르면 해당 원문으로 이동합니다.

B안 「후기에서 답변까지」의 히어로는 폐기했습니다. 7장 콘텐츠 구성은 승인된 상태입니다.
