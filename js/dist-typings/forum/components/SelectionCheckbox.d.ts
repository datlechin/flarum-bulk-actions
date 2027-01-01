import Component, { type ComponentAttrs } from 'flarum/common/Component';
import type Mithril from 'mithril';
import type { BulkModel } from '../states/BulkActionsState';
export interface ISelectionCheckboxAttrs extends ComponentAttrs {
    model: BulkModel;
    label: Mithril.Children;
}
export default class SelectionCheckbox extends Component<ISelectionCheckboxAttrs> {
    protected shiftKey: boolean;
    view(): JSX.Element;
}
