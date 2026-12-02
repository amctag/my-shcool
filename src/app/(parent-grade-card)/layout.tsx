export default function ParentGradeCardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grade-card-route h-screen overflow-auto bg-white">{children}</div>
  );
}
