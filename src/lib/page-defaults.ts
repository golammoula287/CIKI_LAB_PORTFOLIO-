type PageDefaults = {
  title: string;
  description: string;
  legacyTitle?: string;
};

export const pageDefaults: Record<string, PageDefaults> = {
  home: {
    title: "Curiosity drives us.\nDiscovery connects us.",
    description:
      "Exploring the possibilities of intelligent computing—from understanding data to building a more sustainable future.",
  },
  about: {
    title: "About the lab",
    legacyTitle: "A place for curious minds.",
    description: "Get to know the lab and the principles behind its research.",
  },
  policies: {
    title: "Lab policies",
    legacyTitle: "Research with responsibility.",
    description: "Research ethics and laboratory policies.",
  },
  members: {
    title: "People",
    legacyTitle: "The people behind the questions.",
    description: "Meet the lab’s research community.",
  },
  "advisory-panel": {
    title: "Advisory panel",
    legacyTitle: "Perspective that guides discovery.",
    description: "Meet the advisors supporting the lab’s research direction.",
  },
  recruitment: {
    title: "Recruitment",
    legacyTitle: "Bring your curiosity.",
    description:
      "Explore opportunities and find out how to join the research community.",
  },
  gallery: {
    title: "Photo gallery",
    legacyTitle: "Life around the lab.",
    description: "The lab’s events, activities, and shared moments.",
  },
  contact: {
    title: "Get in touch",
    legacyTitle: "Start a conversation.",
    description:
      "For questions, collaborations, or general enquiries, send the lab a message.",
  },
  research: {
    title: "Research",
    legacyTitle: "Different perspectives. Shared curiosity.",
    description: "Explore recent work and the research departments at the lab.",
  },
  achievements: {
    title: "Research achievements",
    legacyTitle: "Knowledge worth sharing.",
    description:
      "Explore conference papers, journal articles, book chapters, and patents.",
  },
};

export function pageTitle(defaults: PageDefaults, publishedTitle?: string) {
  return publishedTitle && publishedTitle !== defaults.legacyTitle
    ? publishedTitle
    : defaults.title;
}
