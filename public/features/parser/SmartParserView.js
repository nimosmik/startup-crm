import { el, formatMoney } from '../../design-system/dom.js';
import { Badge, Button, Card, EmptyState } from '../../design-system/components/index.js';

const SAMPLE_NOTE =
  'Had a great partner pitch with Alex at Summit Ventures (alex@summit.vc) about our $500k seed check. They asked for data room access and cohort retention metrics. Follow up tomorrow with the deck.';

export function SmartParserView({ parsedNote, onParse, onCreateDealFromParsed }) {
  const textarea = el('textarea', {
    className: 'ui-textarea',
    style: { minHeight: '220px' },
    value: parsedNote?.rawText || SAMPLE_NOTE,
    placeholder: 'Paste rough notes from a customer call or investor pitch...',
  });

  const leftCard = Card({
    title: 'Raw Meeting / Call Note',
    subtitle: 'Works 100% offline with zero latency.',
    children: [
      textarea,
      el('div', { style: { marginTop: '14px', display: 'flex', gap: '8px' } }, [
        Button({
          label: '✨ Extract Deal & Next Step',
          variant: 'primary',
          onClick: () => onParse(textarea.value),
        }),
      ]),
    ],
  });

  const rightBody = parsedNote
    ? el('div', {}, [
        el('div', { className: 'meta-grid' }, [
          metaBox('Pipeline', Badge({ label: parsedNote.pipeline, tone: parsedNote.pipeline === 'fundraising' ? 'purple' : 'brand' })),
          metaBox('Suggested Stage', Badge({ label: parsedNote.stage, tone: 'green' })),
          metaBox('Detected Value', el('strong', {}, formatMoney(parsedNote.value, parsedNote.currency))),
          metaBox('Follow-up Date', el('strong', {}, parsedNote.nextActionDate || 'Not detected')),
          metaBox('Emails', el('strong', {}, parsedNote.emails.join(', ') || 'None'), true),
          metaBox('Next Action', el('strong', {}, parsedNote.nextAction || 'None'), true),
        ]),
        el('div', { style: { marginTop: '18px' } }, [
          Button({
            label: 'Create Deal from Extracted Note',
            variant: 'primary',
            onClick: () => onCreateDealFromParsed(parsedNote),
          }),
        ]),
      ])
    : EmptyState({
        icon: '✨',
        title: 'Ready to extract',
        description: 'Run the parser to detect Sales vs. Investor IR, stage, deal size, emails, and follow-up dates.',
      });

  const rightCard = Card({
    title: 'Extracted CRM Fields',
    subtitle: 'Review and convert into a pipeline card in 1 click.',
    children: [rightBody],
  });

  return el('div', { className: 'split-grid' }, [leftCard, rightCard]);
}

function metaBox(label, contentNode, span2 = false) {
  return el('div', { className: span2 ? 'span-2' : '' }, [
    el('span', { className: 'meta-item__label' }, label),
    contentNode,
  ]);
}
