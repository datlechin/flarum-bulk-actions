import { jest } from '@jest/globals';
import app from 'flarum/forum/app';
import bootstrapForum from '../../bootstrap';
import { makeDiscussions, makePost } from '../../factory';
import BulkActionsState from '../../../src/forum/states/BulkActionsState';
import { discussionActions, postActions } from '../../../src/forum/utils/actions';

let state: BulkActionsState;
let request: any;
let alert: any;

const ok = (id: string) => ({ id, document: null });

beforeAll(() => bootstrapForum());

beforeEach(() => {
  state = app.bulkActions = new BulkActionsState();
  request = (app as any).request = jest.fn(async ({ body }: any) => ({ results: body.ids.map(ok) }));
  alert = (app.alerts as any).show = jest.fn(() => 1);
  (app.alerts as any).dismiss = jest.fn();
  (app.modal as any).show = jest.fn();
});

describe('selecting', () => {
  it('selects a range in the order of the list', () => {
    const [a, b, c, d] = makeDiscussions(4);
    state.addSource('discussions', () => [d, c, b, a]);
    state.start('discussions', c);
    state.toggle(a, true, true);

    expect(state.models().map((model) => model.id())).toEqual([c, b, a].map((model) => model.id()));
  });

  it('selects one item when the last one picked is in another list', () => {
    const [a, b, c] = makeDiscussions(3);
    state.addSource('discussions', () => [b, c]);
    state.start('discussions', a);
    state.toggle(c, true, true);

    expect(state.count()).toBe(2);
  });

  it('selects only what is on screen', () => {
    const [shown, inPane] = [makeDiscussions(2), makeDiscussions(3)];
    state.addSource('discussions', () => shown);
    state.addSource(
      'discussions',
      () => inPane,
      () => false
    );
    state.start('discussions', inPane[0]);
    state.selectAll();

    expect(state.count()).toBe(3);
    expect(state.countElsewhere()).toBe(1);
  });

  it('asks before discussions are replaced by posts', async () => {
    state.start('discussions', makeDiscussions(1)[0]);

    (app as any).confirm = jest.fn(async () => false);
    await state.start('posts', makePost());
    expect(state.selecting('discussions')).toBe(true);

    (app as any).confirm = jest.fn(async () => true);
    await state.start('posts', makePost());
    expect(state.selecting('posts')).toBe(true);
    expect(state.count()).toBe(1);
  });
});

describe('running', () => {
  it('sends chunks one after the other', async () => {
    const discussions = makeDiscussions(45);
    state.start('discussions');
    discussions.forEach((discussion) => state.toggle(discussion, true));

    await state.run(discussionActions.hide, discussions);

    expect(request.mock.calls.map(([options]) => options.body.ids.length)).toEqual([20, 20, 5]);
    expect(request.mock.calls[0][0].url).toBe('https://example.com/api/bulk-actions/discussions/hide');
    expect(state.count()).toBe(0);
    expect(state.progress).toBeNull();
  });

  it('keeps what failed selected, with the reason', async () => {
    const [a, b, c] = makeDiscussions(3);
    state.start('discussions');
    [a, b, c].forEach((discussion) => state.toggle(discussion, true));
    request.mockResolvedValueOnce({
      results: [ok(a.id()!), { id: b.id(), errors: [{ status: '422', detail: 'Too many tags.' }] }, { id: c.id(), errors: [{ status: '403' }] }],
    });

    await state.run(discussionActions.addTags, [a, b, c], { tags: ['1'] });

    expect(state.models()).toEqual([b, c]);
    expect(state.errorFor(b)).toBe('Too many tags.');
    expect(state.errorFor(c)).toBe('You do not have permission to do that.');

    const [attrs] = alert.mock.calls[0];
    expect(attrs.type).toBe('error');

    attrs.controls[1].attrs.onclick();
    expect(request.mock.calls[1][0].body).toEqual({ ids: [b.id(), c.id()], params: { tags: ['1'] } });
  });

  it('undoes what worked, once', async () => {
    const discussions = makeDiscussions(2);

    await state.run(discussionActions.lock, discussions);
    alert.mock.calls[0][0].controls[0].attrs.onclick();
    await new Promise((resolve) => setTimeout(resolve));

    expect(request.mock.calls[1][0].url).toContain('/discussions/unlock');
    expect(alert.mock.calls[1][0].controls).toHaveLength(0);
  });

  it('leaves the rest selected when the connection drops', async () => {
    const discussions = makeDiscussions(30);
    state.start('discussions');
    discussions.forEach((discussion) => state.toggle(discussion, true));
    request.mockImplementationOnce(async ({ body }: any) => ({ results: body.ids.map(ok) })).mockRejectedValueOnce(new Error('offline'));

    await state.run(discussionActions.hide, discussions);

    expect(state.count()).toBe(10);
    expect(state.progress).toBeNull();
  });

  it('finishes the current chunk when stopped', async () => {
    const discussions = makeDiscussions(45);
    request.mockImplementationOnce(async ({ body }: any) => {
      state.requestStop();
      return { results: body.ids.map(ok) };
    });

    await state.run(discussionActions.hide, discussions);

    expect(request).toHaveBeenCalledTimes(1);
  });

  it('clears the hidden date of a restored post, which the API leaves out', async () => {
    const post = makePost({ hiddenAt: '2026-12-01T00:00:00+00:00' });

    await state.run(postActions.restore, [post]);

    expect(post.isHidden()).toBe(false);
  });
});
