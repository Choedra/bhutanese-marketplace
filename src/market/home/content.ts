import {
  BadgeCheck,
  CircleCheck,
  ClipboardList,
  Flag,
  Mail,
  MessageCircle,
  Search,
  ShieldAlert,
  Star,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

// Wording carried over from the previous landing page. Keep the answers in step with how the product works.

export const TRUST_POINTS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: BadgeCheck,
    title: "Vouched-for listers",
    text: "Every lister needs two vouches from members who know them before they can post.",
  },
  {
    icon: Star,
    title: "Reviews from real customers",
    text: "Ratings come from community members who used the service.",
  },
  {
    icon: ShieldAlert,
    title: "Scam reports are reviewed",
    text: "Members can report a listing, and our admins review every report.",
  },
];

export type Guide = "find" | "vouch" | "offer";
/** `link` turns the words in `text` that match its label into a link. */
type Step = { icon: LucideIcon; title: string; text: string; link?: { label: string; href: string } };

/** Guides in tab order. `heading` and `intro` show above the steps when the guide has its own title. */
export const GUIDES: Record<
  Guide,
  { label: string; heading?: string; intro?: string; steps: Step[]; cta: { label: string; href: string } }
> = {
  find: {
    label: "I need a service",
    steps: [
      { icon: Search, title: "Search your state", text: "Filter by category and state to find listers near you." },
      { icon: MessageCircle, title: "Contact the lister", text: "Sign in and message them on WhatsApp, straight from the listing." },
      { icon: Star, title: "Leave a review", text: "Once you've used the service, rate it to help the next person." },
    ],
    cta: { label: "Browse services", href: "/search" },
  },
  vouch: {
    label: "I want to vouch",
    heading: "How do I vouch for someone?",
    intro: "Vouching tells the community you know and trust a lister.",
    steps: [
      {
        icon: UserPlus,
        title: "Create your account",
        text: "Tap \u201cSign up to browse/vouch\u201d and create a free user account.",
        link: { label: "Sign up to browse/vouch", href: "/sign-up?role=BUYER" },
      },
      {
        icon: Mail,
        title: "Get a vouch request",
        text: "The lister will search for you and send a vouch request. You\u2019ll get it by email and in your user dashboard.",
      },
      {
        icon: CircleCheck,
        title: "Accept the request",
        text: "Accept it from your email or your dashboard, and you officially become a voucher for that lister.",
      },
      {
        icon: Flag,
        title: "Report a problem",
        text: "If the lister scams anyone, report it to the admin and withdraw your vouch. The lister\u2019s account is suspended until the issue is resolved.",
      },
    ],
    cta: { label: "Sign up to browse/vouch", href: "/sign-up?role=BUYER" },
  },
  offer: {
    label: "I offer a service",
    steps: [
      { icon: UserPlus, title: "Create your account", text: "Sign up as a lister and verify your email." },
      {
        icon: BadgeCheck,
        title: "Get two vouches",
        text: "Ask two members who know you to vouch for you. It keeps the marketplace trustworthy.",
      },
      {
        icon: ClipboardList,
        title: "Post your listing",
        text: "Add photos, your price and availability. People contact you directly.",
      },
    ],
    cta: { label: "Sign up to List", href: "/sign-up?role=LISTER" },
  },
};

export type FaqItem = {
  q: string;
  /** One entry per paragraph. */
  a: string[];
  /** Optional numbered list shown after the paragraphs. */
  steps?: string[];
  /** Optional link shown at the end. */
  link?: { label: string; href: string };
};

export const FAQS: FaqItem[] = [
  {
    q: "What is Bhutanese Marketplace for?",
    a: [
      "Bhutanese Marketplace helps members of the Bhutanese community find and offer services. It aims to reduce online scams and build trust by letting members share their experiences through ratings and reviews.",
    ],
  },
  {
    q: "Do I need an account to browse the listed services?",
    a: [
      "No. Anyone can browse service listings. You’ll need an account to contact a lister or leave a rating and review after using a service.",
    ],
  },
  {
    q: "What information do I need to create an account?",
    a: ["Use your personal email address to sign up and verify your account."],
  },
  {
    q: "What are the steps involved in listing a service?",
    a: [],
    steps: [
      "When you create an account, provide two vouchers. A voucher is someone who knows you personally and is familiar with your business or the service you offer.",
      "Both vouchers must confirm that your business or service is genuine.",
      "Once both vouchers have verified your business or service, you can become a lister and create your service listing.",
    ],
  },
  {
    q: "Why are vouchers important on Bhutanese Marketplace?",
    a: [
      "Vouchers help build trust and reduce scams. Choose people who know you personally, are familiar with your business or service, and are willing to confirm that it is genuine.",
      "A voucher can withdraw their support if they believe your business or service is misleading or fraudulent. You need at least two active vouchers to use your lister account. If a withdrawal leaves you with fewer than two, you’ll need a replacement voucher before you can use your lister account again.",
    ],
  },
  {
    q: "Does it cost anything to use Bhutanese Marketplace?",
    a: [
      "No. Joining Bhutanese Marketplace is free, and there are no listing fees. If you choose to use a service, you agree on the price and payment arrangements directly with the lister.",
    ],
  },
  {
    q: "How do I contact a lister?",
    a: [
      "Open the service listing you’re interested in and click Message on WhatsApp. If you’re new to Bhutanese Marketplace, you’ll be prompted to create an account. If you already have an account, sign in to message the lister directly on WhatsApp.",
      "You can also sign in and browse services using your User Account.",
    ],
  },
  {
    q: "Can I use Bhutanese Marketplace like an app on my phone?",
    a: [
      "Yes. Add it to your phone’s home screen and it opens like an app, with its own icon and without the browser’s address bar. It’s free and there’s nothing to download from an app store.",
    ],
    steps: [
      "iPhone: open the site in Safari, tap Share, then Add to Home Screen.",
      "Android: open the site in Chrome, tap the ⋮ menu, then Add to Home screen or Install app.",
    ],
    link: { label: "See the full steps", href: "/app" },
  },
  {
    q: "What if something goes wrong?",
    a: [
      "If you suspect a scam or notice suspicious activity, sign in, open the listing, and select “Report scam or suspicious activity”. Our admins review every report.",
    ],
  },
];
