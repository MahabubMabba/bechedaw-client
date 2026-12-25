import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, getInitials, resolveImage } from "@/lib/utils";

export function avatarSrc(user) {
  if (!user) return "";
  return resolveImage(user.profileImage || user.image || "", "");
}

export default function UserAvatar({ user, className, fallbackClassName }) {
  const src = avatarSrc(user);
  return (
    <Avatar className={cn("size-9 border border-border/70", className)}>
      {src ? <AvatarImage src={src} alt={user?.name ? `${user.name}'s avatar` : "User avatar"} referrerPolicy="no-referrer" /> : null}
      <AvatarFallback className={fallbackClassName}>{getInitials(user?.name || user?.email || "B")}</AvatarFallback>
    </Avatar>
  );
}
