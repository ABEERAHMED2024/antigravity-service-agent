import { Redirect } from 'expo-router';

// Redirect the old explore tab to index
export default function ExploreRedirect() {
  return <Redirect href="/" />;
}
