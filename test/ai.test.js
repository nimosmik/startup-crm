import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildFollowupDraftOffline, parseMeetingNoteOffline } from '../src/ai.js';

describe('Smart Note Parser & Follow-up Drafter', () => {
  it('detects fundraising pipeline, check size, email, and next action', () => {
    const parsed = parseMeetingNoteOffline(
      'Great partner pitch with Alex (alex@summit.vc) for a $500k seed check. Need to share data room access by 2026-12-20.'
    );
    assert.equal(parsed.pipeline, 'fundraising');
    assert.equal(parsed.stage, 'diligence');
    assert.equal(parsed.value, 500000);
    assert.deepEqual(parsed.emails, ['alex@summit.vc']);
    assert.equal(parsed.nextActionDate, '2026-12-20');
    assert.match(parsed.nextAction, /data room/i);
  });

  it('detects sales pipeline and builds an offline follow-up email', () => {
    const parsed = parseMeetingNoteOffline(
      'Demo call with Acme (cto@acme.io) went well. They requested a $24k annual proposal. Follow up tomorrow.'
    );
    assert.equal(parsed.pipeline, 'sales');
    assert.equal(parsed.stage, 'proposal');
    assert.equal(parsed.value, 24000);
    assert.ok(parsed.nextActionDate.length === 10);

    const draft = buildFollowupDraftOffline({
      title: 'Acme Annual Plan',
      pipeline: 'sales',
      company: 'Acme',
      contact_name: 'Jane',
      next_action: 'Send revised quote',
      owner: 'Somin',
    });
    assert.equal(draft.mode, 'offline');
    assert.match(draft.subject, /Acme Annual Plan/);
    assert.match(draft.body, /Hi Jane/);
  });
});
