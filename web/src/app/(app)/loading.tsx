export default function Loading() {
  return (
    <div className="skel" aria-busy="true" aria-label="Loading">
      <i style={{ height: 44, width: "46%", borderRadius: 14 }} />
      <i style={{ height: 18, width: "64%", borderRadius: 10, marginBottom: 12 }} />
      <i style={{ height: 120 }} />
      <i style={{ height: 76 }} />
      <i style={{ height: 76 }} />
    </div>
  );
}
