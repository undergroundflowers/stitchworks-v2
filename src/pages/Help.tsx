import { SW_COLORS } from '../design/tokens';
import { PageTitleBar, QueueingReference } from '../components';

/**
 * Help — the one place the queueing-theory reference lives.
 *
 * The sheet used to be appended to the bottom of both the Queue Lab and the
 * station detail page: the same two-screen table twice, under whatever the
 * user had actually come to look at. It is reference, not result, so it gets
 * its own tab and the working surfaces end where their own content ends.
 */
export function HelpPage() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: SW_COLORS.paperDeep }}>
      <PageTitleBar title="Queueing-theory reference" />
      <div style={{ flex: 1, overflow: 'auto', padding: '6px 20px 60px' }}>
        <QueueingReference />
      </div>
    </div>
  );
}
