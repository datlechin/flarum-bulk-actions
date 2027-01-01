import type Discussion from 'flarum/common/models/Discussion';
import type { BulkAction } from './actions';
export default function chooseTags(action: BulkAction<Discussion>, discussions: Discussion[]): void;
