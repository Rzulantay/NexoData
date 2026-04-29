import UserMenu from './UserMenu';
import type { Profile } from '@/types';

interface Props {
  profile: Profile;
}

export default function TopBar({ profile }: Props) {
  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-end px-6 flex-shrink-0">
      <UserMenu profile={profile} />
    </header>
  );
}
