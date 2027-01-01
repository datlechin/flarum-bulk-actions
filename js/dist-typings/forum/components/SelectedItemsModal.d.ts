import Modal from 'flarum/common/components/Modal';
import type { BulkModel } from '../states/BulkActionsState';
export default class SelectedItemsModal extends Modal {
    className(): string;
    title(): any[];
    content(): JSX.Element;
    item(model: BulkModel): JSX.Element;
    remove(model: BulkModel): void;
}
