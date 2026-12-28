export type CoffeeChatMemberCategory = "executive" | "director" | "member";

export type CoffeeChatMember = {
  id: string;
  name: string;
  role: string;
  category: CoffeeChatMemberCategory;
  major: string;
  /** Graduation year, or null when unknown / not shared. */
  graduationYear: number | null;
  bio: string;
  interests: string[];
  photo: string;
  photoPosition?: "top" | "center";
};

/** Static ICG member directory for the applicant coffee chat scheduler. */
export const COFFEE_CHAT_MEMBERS: CoffeeChatMember[] = [
  {
    id: "khang-nguyen",
    name: "Khang Nguyen",
    role: "Advisor",
    category: "member",
    major: "Business Administration",
    graduationYear: 2028,
    bio: "Former president and founder of ICG. Happy to talk startups, podcasts, or a good hiking trail.",
    interests: ["Startups", "Podcasts", "Hiking"],
    photo: "/images/headshots/Khang Nguyen.png",
  },
  {
    id: "krish-marwah",
    name: "Krish Marwah",
    role: "Director of Sourcing",
    category: "director",
    major: "Business Administration",
    graduationYear: 2027,
    bio: "Director of Sourcing. Talk to him about acting, film & TV, soccer, or anime.",
    interests: ["Acting", "Film & TV", "Soccer", "Anime"],
    photo: "/images/headshots/Krish Marwah.png",
  },
  {
    id: "lucia-morales",
    name: "Lucia Morales",
    role: "Member",
    category: "member",
    major: "Business Administration",
    graduationYear: 2029,
    bio: "Into baking cookies, writing poetry, and café hopping.",
    interests: ["Baking", "Poetry", "Café Hopping"],
    photo: "/images/headshots/Lucia Morales.png",
  },
  {
    id: "maxwell-huang",
    name: "Maxwell Huang",
    role: "Member",
    category: "member",
    major: "—",
    graduationYear: null,
    bio: "Ask Maxwell about his experience as an ICG member.",
    interests: [],
    photo: "/images/headshots/Maxwell.webp",
    photoPosition: "center",
  },
  {
    id: "megan-sinaga",
    name: "Megan Sinaga",
    role: "Executive Board",
    category: "executive",
    major: "Business Economics",
    graduationYear: 2029,
    bio: "Into running, exploring new places, and making her own clothes.",
    interests: ["Running", "Exploring", "Sewing"],
    photo: "/images/headshots/Megan Sinaga.png",
  },
];
