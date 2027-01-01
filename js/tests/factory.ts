import app from 'flarum/forum/app';
import type Discussion from 'flarum/common/models/Discussion';
import type Post from 'flarum/common/models/Post';

let nextId = 100;

const make = (type: string, attributes: Record<string, unknown>, relationships = {}) =>
  app.store.pushPayload({ data: { type, id: String(nextId++), attributes, relationships } } as any) as any;

export const makeDiscussion = (attributes: Record<string, unknown> = {}): Discussion =>
  make('discussions', { title: 'A discussion', canHide: true, lastPostNumber: 1, lastReadPostNumber: 1, ...attributes });

export const makeDiscussions = (count: number, attributes: Record<string, unknown> = {}): Discussion[] =>
  Array.from({ length: count }, () => makeDiscussion(attributes));

export function makePost(attributes: Record<string, unknown> = {}, discussion = makeDiscussion()): Post {
  return make(
    'posts',
    { contentType: 'comment', contentPlain: 'A post', number: 1, canHide: true, ...attributes },
    { discussion: { data: { type: 'discussions', id: discussion.id() } } }
  );
}
