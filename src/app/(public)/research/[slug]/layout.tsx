export default function DepartmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container page-section research-page department-page">
      {children}
    </div>
  );
}
