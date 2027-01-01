import mq from 'mithril-query';
import app from 'flarum/forum/app';
import bootstrapForum from '../../bootstrap';
import { makeDiscussion, makePost } from '../../factory';
import BulkActionsState from '../../../src/forum/states/BulkActionsState';
import BulkActionBar from '../../../src/forum/components/BulkActionBar';
import SelectionCheckbox from '../../../src/forum/components/SelectionCheckbox';
import BulkActionControls from '../../../src/forum/utils/BulkActionControls';

beforeAll(() => {
  bootstrapForum();
  (global as any).ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
});

beforeEach(() => {
  app.bulkActions = new BulkActionsState();
  (flarum as any).extensions = {};
});

const names = (type: 'discussions' | 'posts', models: any[]) => Object.keys(BulkActionControls.controls(type, models).toObject());

describe('actions', () => {
  it('offers only what the selected items allow', () => {
    expect(names('discussions', [makeDiscussion()])).toEqual(['hide']);
    expect(names('discussions', [makeDiscussion({ canHide: false })])).toEqual([]);
    expect(names('discussions', [makeDiscussion(), makeDiscussion({ hiddenAt: '2026-12-01', canDelete: true })])).toEqual([
      'hide',
      'restore',
      'delete',
    ]);
    expect(names('posts', [makePost()])).toEqual(['hide']);
  });

  it('follows the enabled extensions', () => {
    const discussion = makeDiscussion({ canLock: true, isLocked: false, canSticky: true, isSticky: true, canHide: false });
    (discussion as any).canLock = () => true;
    (discussion as any).isLocked = () => false;

    expect(names('discussions', [discussion])).toEqual([]);

    (flarum as any).extensions = { 'flarum-lock': {} };
    expect(names('discussions', [discussion])).toEqual(['lock']);
  });
});

describe('BulkActionBar', () => {
  it('is hidden until something can be selected', () => {
    expect(mq(BulkActionBar).rootEl?.querySelector?.('.BulkActionBar')).toBeFalsy();
  });

  it('says how many items an action applies to', () => {
    app.bulkActions.start('discussions', makeDiscussion());
    app.bulkActions.toggle(makeDiscussion({ canHide: false }), true);

    const bar = mq(BulkActionBar).rootEl;

    expect(bar.querySelector('.BulkActionBar-count')!.textContent).toBe('2 selected');
    expect(bar.querySelector('.item-hide')!.textContent).toContain('(1/2)');
  });
});

describe('SelectionCheckbox', () => {
  it('is labelled and selects its item', () => {
    const model = makeDiscussion();
    app.bulkActions.start('discussions');

    const out = mq(SelectionCheckbox, { model, label: 'Select discussion: A' });

    expect(out.first('input').getAttribute('aria-label')).toBe('Select discussion: A');
    out.first('input').checked = true;
    out.trigger('input', 'change');
    expect(app.bulkActions.isSelected(model)).toBe(true);
  });
});
