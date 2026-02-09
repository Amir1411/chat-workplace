export type AvatarProps = {
  userId: string;
  name: string;
  profile_img?: string;
};

export const Avatar = (props: AvatarProps) => {
  const { userId, name, profile_img } = props;
  const colors = [
    "bg-teal-200",
    "bg-red-200",
    "bg-green-200",
    "bg-purple-200",
    "bg-blue-200",
    "bg-yellow-200",
    "bg-orange-200",
    "bg-pink-200",
    "bg-fuchsia-200",
    "bg-rose-200",
  ];
  const userIdBase10 = parseInt(userId.substring(10), 16);
  const colorIndex = userIdBase10 % colors.length;
  const color = colors[colorIndex];

  return (
    <div
      className={`w-10 h-10 relative rounded-full flex items-center overflow-hidden ${color}`}
    >
      {profile_img === "" || profile_img === undefined ? (
        <div className="text-center w-full text-gray-900">{name[0]}</div>
      ) : (
        <img src={profile_img} />
      )}
    </div>
  );
};
