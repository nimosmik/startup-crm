/**
 * Korean Reservation Reminder & Customer Follow-up Message Generator.
 *
 * Works 100% offline with clean Korean templates by default.
 * Optionally uses Claude Messages API when ANTHROPIC_API_KEY is configured.
 */

const STATUS_INTRO = {
  pending: '예약 접수가 완료되어 안내드립니다.',
  confirmed: '예약이 확정되어 일정 안내드립니다.',
  completed: '오늘 방문해 주셔서 감사합니다.',
  cancelled: '요청하신 예약 취소가 정상 처리되었습니다.',
  noshow: '예약 시간에 방문이 확인되지 않아 안내드립니다.',
};

export function buildReservationMessageOffline(reservation) {
  const name = reservation.customer_name || '고객';
  const date = reservation.reservation_date || '';
  const time = reservation.reservation_time || '';
  const service = reservation.service_name || '예약 서비스';
  const status = reservation.status || 'confirmed';
  const intro = STATUS_INTRO[status] || STATUS_INTRO.confirmed;

  const lines = [
    `안녕하세요, ${name}님! ${intro}`,
    '',
    `• 예약 항목: ${service}`,
    `• 예약 일시: ${date} ${time}`,
  ];

  if (reservation.staff) {
    lines.push(`• 담당자: ${reservation.staff}`);
  }
  if (reservation.price > 0) {
    lines.push(`• 예상 금액: ${Number(reservation.price).toLocaleString('ko-KR')}원`);
  }

  lines.push('');
  if (status === 'pending') {
    lines.push('확인 후 최종 확정 안내를 드리겠습니다. 변경이 필요하시면 편하게 답장해 주세요!');
  } else if (status === 'confirmed') {
    lines.push('일정 변경이나 문의사항이 있으시면 언제든 연락 부탁드립니다. 곧 뵙겠습니다!');
  } else if (status === 'completed') {
    lines.push('이용 중 불편하신 점이나 다음 예약 문의가 있으시면 편하게 말씀해 주세요.');
  } else {
    lines.push('다시 예약을 원하실 때 언제든 편하게 연락 주세요.');
  }

  return {
    mode: 'offline',
    message: lines.join('\n'),
  };
}

export async function generateReservationMessage(reservation) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return buildReservationMessageOffline(reservation);
  }

  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514';
  const prompt = [
    '한국 소규모 스타트업/매장 운영자를 위해 고객에게 보낼 친절하고 깔끔한 카카오톡/문자 안내 문구를 작성해 주세요.',
    '불필요한 서론 없이 바로 복사해서 보낼 수 있는 한국어 메시지만 출력하세요.',
    '',
    `고객명: ${reservation.customer_name}`,
    `예약 항목: ${reservation.service_name}`,
    `예약 일시: ${reservation.reservation_date} ${reservation.reservation_time}`,
    `상태: ${reservation.status}`,
    `담당자: ${reservation.staff || '미지정'}`,
    `금액: ${reservation.price || 0}원`,
    `메모: ${reservation.memo || '없음'}`,
  ].join('\n');

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      return buildReservationMessageOffline(reservation);
    }

    const data = await res.json();
    const message = String(data?.content?.[0]?.text || '').trim();
    if (!message) return buildReservationMessageOffline(reservation);
    return { mode: 'claude', model, message };
  } catch {
    return buildReservationMessageOffline(reservation);
  }
}
