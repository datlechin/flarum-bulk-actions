import app from 'flarum/admin/app';
import Extend from 'flarum/common/extenders';

export default [
  new Extend.Admin().permission(
    () => ({
      permission: 'bulkActions.use',
      icon: 'fas fa-list-check',
      label: app.translator.trans('datlechin-bulk-actions.admin.permissions.use_label'),
    }),
    'moderate'
  ),
];
