# Pavy.ai 첫 화면 시안

마케팅 저장소 루트에서 `pnpm install --frozen-lockfile` 후 `pnpm --filter @pavy/site exec vite --host 127.0.0.1 --port 4395`로 실행합니다. 비교 페이지에는 두 편의 녹화와 각 시안의 데스크톱·모바일 화면이 있습니다.

- [시안 비교 및 녹화](http://localhost:4395/concepts/review/)
- [A · 질문의 형태](http://localhost:4395/concepts/?view=buyer)
- [B · 리뷰의 패턴](http://localhost:4395/concepts/?view=operator)

## 샘플의 출처

오후 스튜디오는 가상의 의류 스토어입니다. 상품, 리뷰 문장, 옵션, 주제별 리뷰 수는 제품 저장소의 `spec-linen-shirt.ts`로 생성한 상품 `kb-101`의 데이터입니다. 리뷰 수는 각 주제를 언급한 샘플 리뷰의 수입니다.

공식 위젯의 `ChatWindow`와 `preview.ask`를 사용합니다. 답변은 로컬 샘플 문구이며 입력은 서버로 전송하지 않습니다. 운영용 SDK 주소와 공개 키는 해당 스토어의 관리자 설치 가이드에서 발급받습니다. 리뷰 지도와 개선 기록 화면은 같은 제품 버전의 `ReviewMap`, `ReviewCrmPanel`을 로컬로 빌드한 결과입니다. 개선 기록에는 운영 이력이 없는 읽기 전용 샘플을 사용합니다.

샘플 UI의 기준 버전은 `pavy_frontend@104ab19e`입니다. 위젯과 리뷰 지도 재생성 방법은 각각 `scripts/sample-widget/build.mjs`와 `scripts/review-sample/build.mjs`에 있습니다. 마케팅 사이트의 일반 빌드는 이 제품 저장소를 요구하지 않습니다.

## 추상 그래픽

A의 물음표는 여덟 개 샘플 리뷰의 문장과 원문 번호를 곡선을 따라 조판한 그래픽입니다. 마우스를 올리거나 키보드로 초점을 맞추면 선택한 질문의 근거가 드러납니다. 누르면 해당 원문으로 이동합니다.

B의 선은 리뷰 한 건이 한 주제를 언급한 것을 나타냅니다. 한 리뷰가 여러 주제에 포함될 수 있습니다. 주제를 선택하면 해당 원문과 구매 전 상담으로 이어집니다. 같은 화면에서 제품의 리뷰 지도로 전환할 수 있습니다.
