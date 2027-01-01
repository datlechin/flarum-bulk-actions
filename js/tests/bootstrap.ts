import fs from 'fs';
import path from 'path';
import jsYaml from 'js-yaml';
import flatten from 'flat';

import app from 'flarum/forum/app';
import ForumApplication from 'flarum/forum/ForumApplication';
import '../src/forum';

let booted = false;

export default function bootstrapForum(): void {
  if (booted) return;

  (ForumApplication.prototype as any).mount = () => {};

  app.load({
    apiDocument: null,
    locale: 'en',
    locales: {},
    resources: [
      {
        type: 'forums',
        id: '1',
        attributes: { apiUrl: 'https://example.com/api', baseUrl: 'https://example.com', basePath: '', title: 'Example', canUseBulkActions: true },
      },
      { type: 'users', id: '1', attributes: { username: 'moderator', displayName: 'moderator' } },
    ],
    session: { userId: 1, csrfToken: 'test' },
  } as any);

  app.boot();

  app.translator.setLocale('en');
  app.translator.addTranslations(readTranslations('../vendor/flarum/core/locale/core.yml'));
  app.translator.addTranslations(readTranslations('../locale/en.yml'));

  // mount() is what clears Mithril's default `#!` prefix, and the test app never mounts.
  m.route.prefix = '';

  booted = true;
}

function readTranslations(relative: string): Record<string, string> {
  return flatten(jsYaml.load(fs.readFileSync(path.resolve(process.cwd(), relative), 'utf8')) as object) as Record<string, string>;
}
