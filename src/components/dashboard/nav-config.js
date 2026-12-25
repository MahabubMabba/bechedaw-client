import {
  Bell,
  ClipboardCheck,
  FolderTree,
  Heart,
  LayoutDashboard,
  ListPlus,
  MessageSquareText,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

const ACCOUNT_LINKS = [
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile & settings", icon: UserRound },
];

function buyerSection() {
  return {
    title: "Buying",
    items: [
      { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/user/orders", label: "My orders", icon: ShoppingBag },
      { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart },
      { href: "/dashboard/user/reviews", label: "My reviews", icon: Star },
      { href: "/dashboard/user/payments", label: "Payments", icon: Wallet },
    ],
  };
}

/** Role-aware navigation. Mirrors the path rules enforced in isPathAllowed(). */
export function getNavSections(user) {
  if (!user) return [];

  if (user.role === "admin") {
    return [
      {
        title: "Administration",
        items: [
          { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
          { href: "/dashboard/admin/users", label: "Users", icon: Users },
          { href: "/dashboard/admin/sellers", label: "Seller applications", icon: ClipboardCheck },
          { href: "/dashboard/admin/listings", label: "Listings", icon: Store },
          { href: "/dashboard/admin/categories", label: "Categories", icon: FolderTree },
          { href: "/dashboard/admin/orders", label: "Orders", icon: Package },
          { href: "/dashboard/admin/transactions", label: "Transactions", icon: Receipt },
          { href: "/dashboard/admin/reviews", label: "Reviews", icon: MessageSquareText },
        ],
      },
      { title: "Account", items: ACCOUNT_LINKS },
    ];
  }

  if (user.role === "seller" && user.sellerStatus === "approved") {
    return [
      {
        title: "Seller",
        items: [
          { href: "/dashboard/seller", label: "Dashboard", icon: LayoutDashboard },
          { href: "/dashboard/seller/listings", label: "My listings", icon: Store },
          { href: "/dashboard/seller/listings/create", label: "Create listing", icon: ListPlus },
          { href: "/dashboard/seller/sales", label: "Sales & orders", icon: Package },
          { href: "/dashboard/seller/payments", label: "Payments", icon: Wallet },
        ],
      },
      {
        title: "Buying",
        items: [{ href: "/dashboard/user/orders", label: "My orders", icon: ShoppingBag }],
      },
      { title: "Account", items: ACCOUNT_LINKS },
    ];
  }

  if (user.role === "seller") {
    // Pending or rejected seller accounts only have the application status page and buyer orders.
    return [
      {
        title: "Seller",
        items: [{ href: "/dashboard/seller", label: "Application status", icon: ShieldCheck }],
      },
      {
        title: "Buying",
        items: [{ href: "/dashboard/user/orders", label: "My orders", icon: ShoppingBag }],
      },
      { title: "Account", items: ACCOUNT_LINKS },
    ];
  }

  return [
    buyerSection(),
    {
      title: "Selling",
      items: [{ href: "/dashboard/user/become-seller", label: "Become a seller", icon: Store }],
    },
    { title: "Account", items: ACCOUNT_LINKS },
  ];
}

export function navMatches(pathname, href) {
  if (pathname === href) return true;
  return href !== "/dashboard" && pathname.startsWith(`${href}/`);
}

/** The single most specific nav item for the current URL (used for highlighting + header title). */
export function getActiveNavItem(pathname, user) {
  const items = getNavSections(user).flatMap((section) => section.items);
  const matches = items.filter((item) => navMatches(pathname, item.href));
  matches.sort((a, b) => b.href.length - a.href.length);
  return matches[0] || null;
}

export function isPathAllowed(pathname, user) {
  if (!user) return false;
  const path = pathname || "/dashboard";

  if (path === "/dashboard" || path === "/dashboard/") return true;
  if (path === "/dashboard/profile" || path.startsWith("/dashboard/profile/")) return true;
  if (path === "/dashboard/notifications" || path.startsWith("/dashboard/notifications/")) return true;

  if (user.role === "admin") {
    return path === "/dashboard/admin" || path.startsWith("/dashboard/admin/");
  }

  if (user.role === "seller") {
    const approved = user.sellerStatus === "approved";
    if (path === "/dashboard/seller") return true;
    if (path.startsWith("/dashboard/seller/")) return approved;
    // Sellers can also shop, so their buyer order history stays available.
    if (path === "/dashboard/user/orders" || path.startsWith("/dashboard/user/orders/")) return true;
    return false;
  }

  return path === "/dashboard/user" || path.startsWith("/dashboard/user/");
}

export function roleLabel(user) {
  if (!user) return "";
  if (user.role === "admin") return "Administrator";
  if (user.role === "seller") {
    if (user.sellerStatus === "approved") return "Approved seller";
    if (user.sellerStatus === "rejected") return "Seller application rejected";
    return "Seller application pending";
  }
  return "Buyer";
}
