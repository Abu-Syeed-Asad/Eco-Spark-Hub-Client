

import { getDefaultDashboardRoute, userRole } from "../auth/authUtils";

export interface NavItems {
  title: string;
  href: string;
  icon: string;
}
 export interface NavSection {
  title?: string;
  items:NavItems[]  
}
export const getCommonNaveItems = (role: userRole): NavSection[] => {
  const defaultDashboard = getDefaultDashboardRoute(role);
  return [
    {
      items: [
        {
          title: "Home",
          href: "/",
          icon: "Home"
        },
        {
          title: "Dashboard",
          href: defaultDashboard,
          icon: "LayoutDashboard",
        },
    //     {
    //       title: "My Profile",
    //       href: "/auth/me",
    //       icon: "User"
    //     }
      ]
    },
    // {
    //   title: "Setting",
    //   items: [
    //     {
    //       title: "Change Password",
    //       href: "/auth/change-password",
    //       icon: "Settings"
    //     }
    //   ]
    // }
  ]
};

export const UserNavItems: NavSection[] = [{
  title: "Post Management",
  items: [
    {
      title: "All-Post",
      href: "/dashboard/user/my-post",
      icon:"SeeIcon"
    },
    {
      title:"Create Post",
      href:"/dashboard/user/create-post",
      icon:"PlusSquareIcon"
    },
    {
      title: "Post-Payment",
      href: "/dashboard/user/payment",
      icon: "CreditCardIcon"
    },
    {
      title: "Wallet",
      href: "/dashboard/user/wallet",
      icon: "Wallet",
    },

  ]
}];

export const AdminNavItems: NavSection[] = [
  {
    title: "User Management",
    items: [
      {
        title: "All-User",
        href: "/dashboard/admin/all-user",
        icon: "UsersIcon",
      },
      {
        title: "All-Post",
        href: "/dashboard/admin/all-post",
        icon: "SeeIcon",
      },
      {
        title: "All-Post-Payment",
        href: "/dashboard/admin/all-payment",
        icon: "CreditCardIcon",
      },
      {
        title: "Create-Category",
        href: "/dashboard/admin/create-category",
        icon: "FolderPlus",
      },
      {
        title: "All-Category",
        href: "/dashboard/admin/all-category",
        icon: "FolderTree",
      },
      {
        title: "Wallet & Cash-outs",
        href: "/dashboard/admin/wallet",
        icon: "WalletCards",
      },
    ],
  },
];

export const getNavItemsByRole = (role: userRole): NavSection[] => {
  const commonNavItems = getCommonNaveItems(role);
  switch (role) {
    case "USER":
      return [...commonNavItems, ...UserNavItems];
    case "ADMIN": return [...commonNavItems, ...AdminNavItems]
  }
};
