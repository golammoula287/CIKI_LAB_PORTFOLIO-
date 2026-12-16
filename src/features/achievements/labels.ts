const typeLabels: Record<string, string> = {
  CONFERENCE: "Conference paper",
  JOURNAL: "Journal article",
  BOOK_CHAPTER: "Book chapter",
  PATENT: "Patent",
};

const statusLabels: Record<string, string> = {
  UNDER_REVIEW: "Under review",
  ACCEPTED: "Accepted",
  ONLINE: "Published online",
  FILED: "Filed",
  PUBLISHED: "Published",
  GRANTED: "Granted",
};

export function achievementTypeLabel(type: string) {
  return typeLabels[type] ?? type;
}

export function achievementStatusLabel(status: string) {
  return statusLabels[status] ?? status;
}
