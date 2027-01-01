import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import ForumApplication from 'flarum/forum/ForumApplication';
import BulkActionBar from './components/BulkActionBar';

export default function addBulkActionBar() {
  extend(ForumApplication.prototype, 'mount', () => {
    const composer = document.getElementById('composer');

    if (!composer || !app.bulkActions.allowed()) return;

    const container = document.createElement('div');

    composer.before(container);
    m.mount(container, BulkActionBar);
  });
}
