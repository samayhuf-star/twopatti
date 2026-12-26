// Android is 100% free with ads: there is no Pro offer. Any navigation to this route goes back to the lobby.
import { Redirect } from 'expo-router';

export default function PaywallView(_props: { onClose?: () => void }) {
  return <Redirect href="/" />;
}
