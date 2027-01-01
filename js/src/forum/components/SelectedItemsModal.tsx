import app from 'flarum/forum/app';
import Button from 'flarum/common/components/Button';
import Link from 'flarum/common/components/Link';
import Modal from 'flarum/common/components/Modal';
import username from 'flarum/common/helpers/username';
import extractText from 'flarum/common/utils/extractText';
import { truncate } from 'flarum/common/utils/string';
import Discussion from 'flarum/common/models/Discussion';
import type { BulkModel } from '../states/BulkActionsState';

export default class SelectedItemsModal extends Modal {
  className() {
    return 'SelectedItemsModal Modal--small';
  }

  title() {
    return app.translator.trans('datlechin-bulk-actions.forum.bar.selected_button', { count: app.bulkActions.count() });
  }

  content() {
    return (
      <div className="Modal-body">
        <ul className="SelectedItemsModal-list">{app.bulkActions.models().map((model) => this.item(model))}</ul>
      </div>
    );
  }

  item(model: BulkModel) {
    const isDiscussion = model instanceof Discussion;
    const title = isDiscussion ? model.title() : truncate(model.contentPlain() ?? '', 100);
    const discussion = isDiscussion ? model : model.discussion();
    const error = app.bulkActions.errorFor(model);

    return (
      <li key={model.id()} className="SelectedItemsModal-item">
        <div className="SelectedItemsModal-main">
          <Link href={isDiscussion ? app.route.discussion(model) : app.route.post(model)}>{title}</Link>
          <div className="SelectedItemsModal-info">
            {username(model.user())}
            {!isDiscussion && !!discussion && [' · ', discussion.title()]}
          </div>
          {!!error && <div className="SelectedItemsModal-error">{error}</div>}
        </div>
        <Button
          className="Button Button--icon Button--link"
          icon="fas fa-times"
          aria-label={extractText(app.translator.trans('datlechin-bulk-actions.forum.selected_items.remove_label', { title }))}
          onclick={() => this.remove(model)}
        />
      </li>
    );
  }

  remove(model: BulkModel) {
    app.bulkActions.toggle(model, false);

    if (!app.bulkActions.count()) this.hide();
  }
}
