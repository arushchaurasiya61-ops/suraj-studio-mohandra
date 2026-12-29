export default function Loading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page content"
      style={{
        minHeight: "75vh",
        padding: "104px 16px 64px",
        maxWidth: 1120,
        margin: "0 auto",
      }}
    >
      <div
        className="studio-skeleton"
        style={{ width: 140, height: 14, borderRadius: 999, marginBottom: 14 }}
      />
      <div
        className="studio-skeleton"
        style={{ width: "min(420px, 82%)", height: 34, borderRadius: 10, marginBottom: 12 }}
      />
      <div
        className="studio-skeleton"
        style={{ width: "min(560px, 95%)", height: 16, borderRadius: 8, marginBottom: 32 }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 16,
        }}
      >
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            style={{
              padding: 16,
              borderRadius: "var(--radius-md, 14px)",
              border: "1px solid var(--border-subtle, rgba(212, 175, 55, 0.16))",
              background: "var(--bg-surface, #14110c)",
            }}
          >
            <div
              className="studio-skeleton"
              style={{
                width: "100%",
                aspectRatio: "16 / 10",
                borderRadius: "var(--radius-sm, 8px)",
                marginBottom: 14,
              }}
            />
            <div
              className="studio-skeleton"
              style={{ width: "68%", height: 18, borderRadius: 6, marginBottom: 8 }}
            />
            <div
              className="studio-skeleton"
              style={{ width: "92%", height: 13, borderRadius: 6 }}
            />
          </div>
        ))}
      </div>
    </main>
  );
}