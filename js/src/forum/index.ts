import app from 'flarum/forum/app';
import addBulkActionBar from './addBulkActionBar';
import addDiscussionSelection from './addDiscussionSelection';
import addPostSelection from './addPostSelection';
import BulkActionsState from './states/BulkActionsState';

export { default as BulkActionControls } from './utils/BulkActionControls';

app.initializers.add('datlechin-bulk-actions', () => {
  app.bulkActions = new BulkActionsState();

  addBulkActionBar();
  addDiscussionSelection();
  addPostSelection();
});
