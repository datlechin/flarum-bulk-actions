import app from 'flarum/forum/app';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import type Mithril from 'mithril';
import type { BulkModel } from '../states/BulkActionsState';
import type { BulkAction } from '../utils/actions';

export interface IBulkActionButtonAttrs extends ComponentAttrs {
  action: BulkAction<any>;
  models: BulkModel[];
  icon: string;
  onclick?: (models: any[]) => void;
}

export default class BulkActionButton extends Component<IBulkActionButtonAttrs> {
  view(vnode: Mithril.Vnode<IBulkActionButtonAttrs, this>) {
    const { action, models, icon, onclick } = this.attrs;
    const applicable = models.filter(action.appliesTo);

    return (
      <Button
        className="Button Button--link BulkActionButton"
        icon={icon}
        onclick={() => (onclick ? onclick(applicable) : app.bulkActions.run(action, applicable))}
      >
        {applicable.length < models.length
          ? app.translator.trans('datlechin-bulk-actions.forum.bar.partial_action_text', {
              action: vnode.children,
              applicable: applicable.length,
              total: models.length,
            })
          : vnode.children}
      </Button>
    );
  }
}
