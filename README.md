# startup-crm

**초기 스타트업·1인 사업자를 위한 가볍고 빠른 한국어 오픈소스 고객·예약 관리 CRM**  
*(Lightweight, zero-dependency, Korean-first self-hosted Customer & Reservation CRM powered by Seed UI and built-in SQLite)*

복잡하고 무거운 상용 CRM이나 엑셀·노션 시트 사이에서 고민하는 초기 팀과 스튜디오·컨설팅·1인 사업자를 위해 만들었습니다. **외부 npm 패키지 의존성 0개**, Node.js 내장 SQLite(`node:sqlite`)와 자체 **Seed UI** 디자인 시스템으로 10초 만에 실행됩니다.

---

## 주요 기능

- **예약 관리 (Reservations)**
  - `오늘` · `이번 주` · `예정 전체` · `전체 내역` 기간 필터 및 상태·날짜별 조회
  - 원클릭 상태 변경 (`예약 대기` → `예약 확정` → `방문 완료` / `예약 취소` / `노쇼`)
  - 신규 고객이 바로 예약해도 고객 DB에 자동 등록
  - **예약 안내·리마인드 문자 자동 생성 & 1클릭 복사** (기본 오프라인 템플릿 + `ANTHROPIC_API_KEY` 설정 시 Claude AI 문구 생성)
- **고객 관리 (Customers)**
  - 등급별 필터 (`VIP`, `단골`, `신규`, `휴면`), 총 예약 횟수·누적 매출(`원`)·최근 예약일 자동 집계
  - 고객 상세 드로어에서 **전체 예약 이력 + 상담/방문 메모 타임라인** 관리 및 원클릭 재예약
- **Seed UI 디자인 시스템 (`public/design-system/`)**
  - 웜 코랄 오렌지(`#EA580C`) & 웜 스톤 팔레트, 라이트/다크 모드 지원
  - 재사용 UI 프리미티브 (`Button`, `Badge`, `Card`, `StatCard`, `ListRow`, `SegmentedControl`, `EmptyState`, `Toast`)
  - 사이드바 **`🌱 Seed UI 키트`** 메뉴에서 모든 컴포넌트 실시간 테스트 가능
- **데이터 소유권 & 한국 엑셀 완벽 호환**
  - 로컬 SQLite 저장, 한글 깨짐 없는 **UTF-8 BOM CSV 내보내기**(예약/고객 각각), 전체 **JSON 백업**

---

## 빠른 시작 (10초 실행)

**Node.js 22.5 이상**이 필요합니다. (`npm install` 없이 바로 실행됩니다.)

```bash
git clone https://github.com/nimosmik/startup-crm.git
cd startup-crm
npm start
```

브라우저에서 **http://127.0.0.1:3456** 으로 접속하면 한국어 샘플 고객·예약 데이터와 함께 바로 사용해 보실 수 있습니다.

### 환경 변수 설정 (선택)

```bash
cp .env.example .env
```

| 변수명 | 기본값 | 설명 |
| --- | --- | --- |
| `PORT` | `3456` | 서버 포트 |
| `HOST` | `127.0.0.1` | 바인드 호스트 (컨테이너/내부망은 `0.0.0.0`) |
| `CRM_DB_PATH` | `./data/startup-crm.db` | SQLite DB 파일 경로 |
| `CRM_SEED_DEMO` | `true` | 빈 DB일 때 샘플 데이터 자동 생성 여부 |
| `ANTHROPIC_API_KEY` | *(비어 있음)* | 선택: Claude API로 예약 안내 문자 맞춤 작성 |

---

## Docker로 셀프호스팅

```bash
docker compose up -d
```

---

## REST API 요약

| Method | Endpoint | 설명 |
| --- | --- | --- |
| `GET` | `/api/health` | 서버 상태 및 Claude 연동 여부 |
| `GET` | `/api/dashboard` | 오늘 예약, 이번 주 예정, 예상 매출, 고객 수 KPI |
| `GET / POST` | `/api/reservations` | 예약 목록 조회(`?range=today\|week\|upcoming&status=...`) 및 생성 |
| `GET / PATCH / DELETE` | `/api/reservations/:id` | 예약 상세 조회, 상태/정보 수정, 삭제 |
| `POST` | `/api/reservations/:id/message` | 예약 안내·리마인드 문자 생성 |
| `GET / POST` | `/api/customers` | 고객 목록 조회(`?grade=vip\|regular\|new\|inactive&q=...`) 및 등록 |
| `GET / PATCH / DELETE` | `/api/customers/:id` | 고객 상세(예약 이력+메모 포함), 수정, 삭제 |
| `POST` | `/api/customers/:id/notes` | 고객 상담·방문 메모 추가 |
| `GET` | `/api/export/reservations.csv` | 예약 목록 CSV 다운로드 (UTF-8 BOM) |
| `GET` | `/api/export/customers.csv` | 고객 목록 CSV 다운로드 (UTF-8 BOM) |
| `GET` | `/api/export/json` | 전체 데이터 JSON 백업 |

---

## 프로젝트 구조

```text
startup-crm/
├── public/
│   ├── index.html                    # 한국어 앱 셸 및 예약/고객 모달
│   ├── app.js                        # 메인 오케스트레이터
│   ├── design-system/                # Seed UI — 제로 의존성 디자인 시스템 (ui-*)
│   │   ├── tokens.css                # 웜 코랄 오렌지 & 웜 스톤 토큰 (라이트/다크)
│   │   ├── primitives.css            # 프리미티브 컴포넌트 스타일
│   │   ├── layout.css                # 앱 셸 & 반응형 레이아웃
│   │   ├── dom.js                    # 선언형 DOM & 한국어 날짜/원화 포매터
│   │   └── components/               # Button, Badge, Card, ListRow, Segmented, EmptyState, Toast
│   └── features/
│       ├── reservations/             # 예약 목록(날짜별 그룹) & 예약 상세 드로어
│       ├── customers/                # 고객 목록 & 고객 상세(이력+메모) 드로어
│       └── showcase/                 # Seed UI 컴포넌트 키트 갤러리
├── src/
│   ├── db.js                         # SQLite 스키마, 시드, CRUD, KPI, BOM CSV
│   ├── ai.js                         # 한국어 예약 안내 문자 생성기 (오프라인 + Claude API)
│   ├── router.js                     # REST API & 정적 파일 서버
│   └── server.js                     # 서버 진입점
└── test/
    ├── db.test.js
    ├── ai.test.js
    └── api.test.js
```

## 테스트 실행

```bash
npm test
```

## 라이선스

[MIT License](LICENSE)
