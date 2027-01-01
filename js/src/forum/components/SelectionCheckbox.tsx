import app from 'flarum/forum/app';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import Checkbox from 'flarum/common/components/Checkbox';
import Icon from 'flarum/common/components/Icon';
import extractText from 'flarum/common/utils/extractText';
import type Mithril from 'mithril';
import type { BulkModel } from '../states/BulkActionsState';

export interface ISelectionCheckboxAttrs extends ComponentAttrs {
  model: BulkModel;
  label: Mithril.Children;
}

// Core's display is a cross while off, which reads as "no" and not as "not selected".
class SquareCheckbox extends Checkbox {
  protected getDisplay(): Mithril.Children {
    return <Icon name={this.attrs.state ? 'fas fa-square-check' : 'far fa-square'} />;
  }
}

export default class SelectionCheckbox extends Component<ISelectionCheckboxAttrs> {
  protected shiftKey = false;

  view() {
    const { model, label } = this.attrs;

    return (
      <SquareCheckbox
        className="SelectionCheckbox"
        state={app.bulkActions.isSelected(model)}
        disabled={!!app.bulkActions.progress}
        onchange={(checked: boolean) => app.bulkActions.toggle(model, checked, this.shiftKey)}
        inputAttrs={{
          'aria-label': extractText(label),
          // `change` comes right after, without the modifier keys.
          onclick: (e: MouseEvent) => {
            this.shiftKey = e.shiftKey;
          },
        }}
      />
    );
  }
}
