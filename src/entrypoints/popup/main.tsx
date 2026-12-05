import { mount } from '@/ui/mount';
import { usePopupPresence } from '@/ui/hooks';
import { CompactView } from '@/views/CompactView';

function Popup() {
  usePopupPresence();
  return <CompactView surface="popup" />;
}

mount(<Popup />);
