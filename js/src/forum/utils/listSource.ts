import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import type { BulkModel, BulkType } from '../states/BulkActionsState';

const unregister = new WeakMap<object, () => void>();

// Lets the selection know which items are on screen, and in what order.
export default function listSource(component: any, type: BulkType, items: (component: any) => BulkModel[], onScreen?: () => boolean) {
  extend(component, 'oninit', function (this: any) {
    unregister.set(
      this,
      app.bulkActions.addSource(type, () => items(this), onScreen)
    );
  });

  extend(component, 'onremove', function (this: any) {
    unregister.get(this)?.();
  });
}
