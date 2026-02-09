import type { SessionUser } from "../../../core/http/authStore";
import { MoreIcon } from "../../icons";
import { Avatar } from "../../ui";

interface MainHeaderProps {
  user?: SessionUser | null;
}

export const MainHeader = (props: MainHeaderProps) => {
  const { user } = props;
  return (
    <div className="p-4 bg-gray-700 border-b border-b-gray-700 flex justify-between items-center">
      <div className="flex items-center space-x-3">
        {user && <Avatar userId={user.id} name={user.name} />}
        <div>
          <h3 className="font-semibold text-white">{user?.name}</h3>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <MoreIcon />
      </div>
    </div>
  );
};
